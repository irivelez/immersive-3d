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
        new_filter = api("NewFilter", pointer, pointer, string)
        filt = new_filter(device, b"RTLightmap")
        if not filt:
            # Blender can be compiled with just the beauty-pass network.
            check_error = string()
            error(device, c.byref(check_error))
            print("[bay] RTLightmap unavailable, using RT HDR:", check_error.value)
            filt = new_filter(device, b"RT")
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
