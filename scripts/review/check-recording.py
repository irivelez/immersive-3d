"""Regression checks on raw CDP and Web Audio callback timestamps."""
from pathlib import Path
import runpy
import numpy as np

encoder=runpy.run_path(str(Path(__file__).with_name('encode-visit.py')))
align=encoder['align']
order=encoder['order_images']


def reject(fn,*args):
    try:
        fn(*args)
    except AssertionError:
        return
    raise AssertionError('Corrupt clock trace accepted')


def block(at,n=128):
    return dict(sample=at,frames=n)


# The AudioWorklet carries fresh samples with a repeated currentFrame
# until the host clock catches up. Never duplicate or omit a quantum.
for repeats in [0,1,4]:
    chunks=[block(128,384)]+[block(384) for _ in range(repeats)]
    last=512+128*repeats
    chunks.append(block(last,256))
    samples=np.arange(last+128,dtype=np.float32)
    pair=np.stack([samples,samples*.5],axis=1)
    result=align(chunks,pair)
    assert [a['sample'] for a in result]==[128,*range(512,last+1,128)]
    assert [a['reported'] for a in result]==[a['sample'] for a in chunks]
    reject(align,chunks,pair[:-1])
    if repeats:
        reject(align,chunks,np.zeros_like(pair))
        reject(align,chunks[:-1],pair[:-256])
        reject(align,[*chunks[:-1],block(last+128,256)],pair)
        reject(align,[*chunks[:-1],block(last-127,256)],pair)
        reject(align,[block(128,384),block(260),*chunks[2:]],pair)

# JPEG delivery may finish out of order. Both clocks must support the
# resulting chronology with one distinct presentation for every file.
def picture(i,m):
    return dict(filename='frame%d.jpg'%i,timestamp=i,monotonicTimestamp=m)


frames=[picture(1,10),picture(3,12),picture(2,11)]
ordered,changes=order(frames)
assert [f['timestamp'] for f in ordered]==[1,2,3] and len(changes)==2
reject(order,frames+[picture(3,13)])
reject(order,frames+[picture(4,11)])
print('Recorded order preserved. Paired stamps recovered. Truncated, duplicate and conflicting clocks rejected.')
