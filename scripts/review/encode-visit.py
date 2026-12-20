"""Mux a continuous wall-clock Chromium screencast and its stereo Web Audio tap.
Preserve compositor timestamps. No camera reconstruction or inserted footsteps.
Run with the prepared numerical Python and FFmpeg. Entirely local.
"""
import sys, json, hashlib, wave, subprocess
from pathlib import Path
import numpy as np


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def load(path):
    return json.loads(path.read_text())


def timeline(trace, rate):
    # Reconcile two real clocks. Software audio callbacks can fall behind wall
    # time. Pair the two stamps observed at source starts, input, and rAF.
    pairs=[(q['ms'],q['audio']) for arr in ('frames','inputs','sounds')
           for q in trace[arr] if 'audio' in q]
    pairs.extend((trace[k]['ms'],trace[k]['t']) for k in ('audioStart','audioEnd','recordReady'))
    pairs.sort()
    a=[]
    for ms,t in pairs:
        if not a or (ms-a[-1][0] >= 180 and t>a[-1][1]):
            a.append((ms,t))
    end=trace['audioEnd']
    # Keep one anchor beyond the last on-screen frame for interpolation.
    if end['ms']>a[-1][0]+50 and end['t']>a[-1][1]:
        a.append((end['ms'],end['t']))
    ts,at=np.array(a).T
    offset=np.array([t-np.interp(ms,ts,at) for ms,t in pairs if ts[0]<=ms<=ts[-1]])
    return ts,at*rate,dict(anchors=len(ts),medianAbsoluteErrorMs=float(np.median(np.abs(offset))*1000),
        p95AbsoluteErrorMs=float(np.percentile(np.abs(offset),95)*1000),
        worstAbsoluteErrorMs=float(np.max(np.abs(offset))*1000))


def align(chunks,pcm):
    assert chunks and sum(b['frames'] for b in chunks)==len(pcm)
    repeated=None
    cursor=end=0
    ordered=[]
    for block in chunks:
        i,length=block['sample'],block['frames']
        assert i>=0 and length>0
        # Chromium can repeat a currentFrame stamp while still sending
        # different 128-frame quanta in callback order. Keep every sample.
        # Do not accept a repeated run until the next fresh stamp agrees
        # exactly with the cumulative length, including all those quanta.
        if repeated is not None and i!=repeated:
            assert i==end,'Audio clock failed to catch up after a repeated stamp'
            repeated=None
        if i<end:
            assert length==128 and cursor>=128 and i==(repeated if repeated is not None else end-128)
            assert not np.array_equal(pcm[cursor-128:cursor],pcm[cursor:cursor+128])
            repeated=i
            i=end
        ordered.append(dict(sample=i,frames=length,reported=block['sample']))
        end=i+length
        cursor+=length
    assert repeated is None,'Unpaired audio stamp at the end of the recording'
    return ordered


def order_images(received):
    # CDP may finish encoding one JPEG after the following one. Retain
    # every image and use presentation order. Check the independently
    # reported monotonic stamps and record any delivery inversions.
    shot=sorted(received,key=lambda f:f['timestamp'])
    if all('monotonicTimestamp' in f for f in shot):
        assert all(a['monotonicTimestamp']<b['monotonicTimestamp'] for a,b in zip(shot,shot[1:]))
    reordered=[dict(index=i,received=a['filename'],presented=b['filename'])
               for i,(a,b) in enumerate(zip(received,shot)) if a!=b]
    assert all(a['timestamp']<b['timestamp'] for a,b in zip(shot,shot[1:]))
    return shot,reordered


def soundtrack(trace,folder,first,seconds):
    rate=trace['audioStart']['rate']
    assert digest(folder/'direct.f32')==trace['sound']
    pcm=np.fromfile(folder/'direct.f32',dtype='<f4').reshape(-1,2)
    chunks=align(trace['record'],pcm)
    n=chunks[-1]['sample']+chunks[-1]['frames']
    # The recorder may attach after the opt-in gesture. Silent time before
    # attachment stays silent. Require continuous audio from entry onwards.
    audio=np.zeros((n+4,2),dtype=np.float32)
    cursor=end=0
    entry=next(e for e in trace['inputs'] if e['type']=='click' and e['target']=='go')
    gaps=[]
    stampCorrections=[]
    for index,block in enumerate(chunks):
        i,length=block['sample'],block['frames']
        if i!=block['reported']:
            stampCorrections.append(dict(index=index,reportedSample=block['reported'],usedSample=i,
                edgeStep=float(np.max(np.abs(pcm[cursor]-pcm[cursor-1])))))
        assert i>=end
        if i>end:
            gaps.append(dict(begin=end,count=i-end))
            assert i/rate<=entry['audio']+.003,'Missing sound during navigation'
        audio[i+2:i+length+2]=pcm[cursor:cursor+length]
        cursor+=length
        end=i+length
    assert cursor==len(pcm)
    ts,at,errors=timeline(trace,rate)
    assert ts[0]<entry['ms']<trace['end']
    assert at[-1]/rate>=entry['audio']
    assert max(abs(pcm.min()),pcm.max())<1
    output=folder/'live.wav'
    # Cubic rate conversion to a common wall-clock timeline at 48 kHz.
    # The direct interleaved float file is retained separately for audit.
    peak=0.
    samples=round(48000*seconds)
    with wave.open(str(output),'wb') as dst:
        dst.setparams((2,2,48000,0,'NONE','not compressed'))
        for i in range(0,samples,48000):
            ms=first+np.arange(i,min(i+48000,samples))/48.
            idx=np.interp(ms,ts,at,left=0,right=0)+2
            pos=idx.astype(np.int64)
            pos=np.minimum(pos,n)
            t=(idx-pos).clip(0,1).reshape(-1,1)
            a,b,c,d=(audio[pos+j] for j in (-1,0,1,2))
            result=b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))
            peak=max(peak,float(np.max(np.abs(result))))
            assert peak<1
            dst.writeframes(np.rint(result*32767).astype('<i2').tobytes())
    attacks=[]
    for s in trace['sounds']:
        if s['ms']>=trace['end'] or abs(s.get('duration',0)-.3)>.0001: continue
        # Both walkers and slips use 300 ms buffers. Preserve their stamps
        # without claiming to infer identity from the captured waveform.
        t=max(s['at'],s['audio'])
        scheduled=float(np.interp(t*rate,at,ts))
        attacks.append(dict(issued=(s['ms']-first)/1000,mapped=(scheduled-first)/1000,sourceTime=t))
    return dict(sha256=digest(output),sourceRate=rate,outputRate=48000,samples=samples,
        sourceBlocks=len(chunks),preEntrySilence=gaps,repeatedStampPairs=stampCorrections,
        unclampedPeak=peak,clock=errors,
        contacts=attacks,rateCorrection=float((at[-1]-at[0])/rate*1000/(ts[-1]-ts[0])))


def mux(folder,out):
    trace=load(folder/'manual.json')
    assert not trace['errors'] and not trace['remote'] and not trace.get('failure')
    assert all(f['mode']=='free' for f in trace['frames'])
    assert all(e['trusted'] for e in trace['inputs'])
    assert trace['clip']==digest(folder/'capture.json')
    received=load(folder/'capture.json')
    shot,reordered=order_images(received)
    timestamps=np.array([f['timestamp']*1000-trace['origin'] for f in shot])
    assert (np.diff(timestamps)>0).all()
    first=timestamps[0]
    end=max(trace['end'],timestamps[-1]+1)
    seconds=(end-first)/1000
    lines=['ffconcat version 1.0']
    for f,dt in zip(shot,np.diff(np.append(timestamps,end))):
        file=Path('compositor')/f['filename']
        assert digest(folder/file)==f['sha256']
        lines.extend(['file '+str(file),'option framerate 1000','duration %.6f'%(dt/1000)])
    lines.extend(['file '+str(file),'option framerate 1000'])
    (folder/'frames.ffconcat').write_text('\n'.join(lines)+'\n')
    report=dict(edition=trace['sha256'],screencastIndex=trace['clip'],manualTrace=digest(folder/'manual.json'),
        width=trace['width'],height=trace['height'],seconds=seconds,firstStampMs=first,
        method='All received compositor frames in chronological order. Stereo PCM tapped after sound opt-in, corrected for measured Web Audio clock drift. Original simulation speed.',
        deliveryReordering=reordered,captured=len(shot),views=sum(f['ms']<=end for f in trace['frames']),inputs=len(trace['inputs']),
        medianIntervalMs=float(np.median(np.diff(timestamps))),slowestIntervalMs=float(np.diff(timestamps).max()))
    report['sound']=soundtrack(trace,folder,first,seconds)
    # Reuse the same PCM / decoded AAC correlation check as the guided film.
    # For VFR, the reference stamp is the GL callback which issued each
    # sound, not a claim about physical speaker or display presentation.
    sound=report['sound']
    # A separate check can identify the original mono buffers by hash.
    # Keep that result distinct from correlation on the final stereo mix.
    labels=folder/'contacts.json'
    known=load(labels) if labels.exists() else None
    if known:
        assert known['manualSha256']==report['manualTrace'] and known['edition']==trace['sha256']
        assert known['rate']==sound['sourceRate'] and len(known['events'])==len(sound['contacts'])
        report['contactSources']=digest(labels)
    events=[]
    for i,hit in enumerate(sound['contacts']):
        at=hit['issued']*1000+first
        frame=min(trace['frames'],key=lambda f:abs(f['ms']-at))
        events.append(dict(sample=round(hit['mapped']*48000),displayed=(frame['ms']-first)/1000,
            reason='Live 300 ms contact buffer'))
        if known:
            source=known['events'][i]
            assert abs(source['issuedMs']-at)<1e-6 and source['contextTime']==hit['sourceTime']
            events[-1].update({k:source[k] for k in ('owner','foot','reason','ordinal','finalPlant','sourceSha256')})
    (folder/'live.events.json').write_text(json.dumps(dict(rate=48000,wavSha256=sound['sha256'],
        length=sound['samples'],displayStamps='Nearest WebGL submission to the Web Audio start request',
        events=events),indent=2)+'\n')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-f','concat','-safe','0','-i','frames.ffconcat','-i','live.wav',
        '-vf','scale=iw:ih:in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-fps_mode:v','passthrough','-enc_time_base:v','1:1000','-video_track_timescale','60000',
        '-c:v','libx264','-bf','0','-threads','3','-preset','slow','-crf','15','-color_primaries','bt709',
        '-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',str(out)],
        cwd=folder,check=True)
    def probe(*args):
        return json.loads(subprocess.check_output(['ffprobe','-v','error',*args,'-of','json',str(out)]))
    stamps=sorted(float(p['pts_time']) for p in probe('-select_streams','v:0','-show_entries','packet=pts_time')['packets'])
    assert len(stamps)==len(shot)+1, (len(stamps),len(shot))
    error=max(abs(a-b) for a,b in zip(stamps,(timestamps-first)/1000))
    assert error<.002
    report['streams']=probe('-show_entries','stream=codec_name,duration,channels,sample_rate,width,height,avg_frame_rate,start_time,nb_frames')['streams']
    assert all(abs(float(s['duration'])-seconds)<.1 for s in report['streams'])
    report.update(muxedFrames=len(stamps),worstFrameTimestampErrorMs=error*1000,filmSha256=digest(out))
    (folder/'visit-sync.json').write_text(json.dumps(report,indent=2)+'\n')
    print(round(seconds,3),'seconds,',len(shot),'composited images,',report['views'],'WebGL submissions,',
          len(report['sound']['contacts']),'contact buffers,',round(error*1000,4),'ms max video drift')


if __name__=='__main__':
    mux(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve())
