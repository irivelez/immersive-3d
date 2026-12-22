"""Filter linear HDR using the OIDN 2 C API shipped beside the pinned Linux Blender."""
import ctypes as c
from pathlib import Path

import numpy as np


def denoise(rgb, blender):
    library = c.CDLL(str(Path(blender).parent / "lib/libOpenImageDenoise.so.2"))
    pointer, size, string = c.c_void_p, c.c_size_t, c.c_char_p

    def api(name, result, *args):
        function = getattr(library, "oidn" + name)
        function.restype, function.argtypes = result, args
        return function

    device = api("NewDevice", pointer, c.c_int)(1)  # CPU supports shared host buffers
    error = api("GetDeviceError", c.c_int, pointer, c.POINTER(string))

    def check():
        reason = string()
        if error(device, c.byref(reason)):
            raise RuntimeError(f"OIDN: {reason.value}")

    check()
    filt = None
    try:
        api("SetDeviceInt", None, pointer, string, c.c_int)(device, b"numThreads", 6)
        api("CommitDevice", None, pointer)(device)
        check()
        # The pinned Blender build omits the RTLightmap weights. Its RT HDR
        # network is also used for the review frames. Keep the atlas linear.
        filt = api("NewFilter", pointer, pointer, string)(device, b"RT")
        check()
        api("SetFilterBool", None, pointer, string, c.c_bool)(filt, b"hdr", True)
        set_image = api("SetSharedFilterImage", None, pointer, string, pointer, c.c_int,
                        size, size, size, size, size)
        source = np.ascontiguousarray(rgb, dtype=np.float32)
        target = np.empty_like(source)
        height, width, channels = source.shape
        if channels != 3:
            raise ValueError("Expected RGB float image")
        for name, data in [(b"color", source), (b"output", target)]:
            set_image(filt, name, data.ctypes.data, 3, width, height, 0, 0, 0)  # FLOAT3
        check()
        api("CommitFilter", None, pointer)(filt)
        check()
        api("ExecuteFilter", None, pointer)(filt)
        check()
        if not np.isfinite(target).all() or target.max() <= 0:
            raise ValueError("Invalid OIDN result")
        return target
    finally:
        if filt:
            api("ReleaseFilter", None, pointer)(filt)
        api("ReleaseDevice", None, pointer)(device)
