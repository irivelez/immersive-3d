#!/usr/bin/env python3
"""Read-only checkout preflight. Run with Python 3.10+ from project root or pass it as argv[1]."""
import json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv)>1 else '.').resolve()
if not (root / 'tests/probe.ts').exists() or not (root / '.node-version').exists():
    sys.exit('Supply the prepared project root containing tests/probe.ts and .node-version.')
tools = root.parent / '.tools'
pinned = (root / '.node-version').read_text().strip()
env = {**os.environ, 'npm_config_offline':'true', 'PYTHONDONTWRITEBYTECODE':'1',
       'GIT_OPTIONAL_LOCKS':'0','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'}
candidate = tools / ('node-v'+pinned+'-linux-x64') / 'bin'
if (candidate / 'node').is_file():
    env['PATH'] = str(candidate) + os.pathsep + env.get('PATH','')
if (tools/'ms-playwright').is_dir():
    env.setdefault('PLAYWRIGHT_BROWSERS_PATH', str(tools/'ms-playwright'))

# Suppress arbitrary subprocess output including paths and diagnostic data.
failures = []
def run(key, args, json_tag=None):
    try:
        out = subprocess.run(args, cwd=root, env=env, timeout=60, capture_output=True,
                             check=True, text=True).stdout.strip()
        if json_tag:
            return json.loads(next(line[len(json_tag):] for line in out.splitlines() if line.startswith(json_tag)))
        return out
    except (OSError, subprocess.SubprocessError, StopIteration, ValueError):
        failures.append(key)
        return None

def cgroup(name):
    try: return (Path('/sys/fs/cgroup') / name).read_text().split()
    except OSError: return []

def quota():
    cpu, mem = cgroup('cpu.max'), cgroup('memory.max')
    return {'cpu_equivalents': float(cpu[0])/float(cpu[1]) if len(cpu)==2 and cpu[0].isdigit() else None,
            'memory_GiB': int(mem[0])/2**30 if mem and mem[0].isdigit() else None,
            'volume_free_GiB': round(shutil.disk_usage(root).free/2**30,1),
            'linux_gpu_nodes_present': bool(list(Path('/dev/dri').glob('renderD*')) or list(Path('/dev').glob('nvidia[0-9]*')))}

js = r"""
const {chromium} = require('@playwright/test')
;(async()=>{
 const {build}=await import('vite')
 const result=await build({configFile:false,publicDir:false,logLevel:'silent',build:{write:false,
  lib:{entry:'tests/probe.ts',name:'Probe',formats:['iife']}}})
 const script=(Array.isArray(result)?result[0]:result).output.find(f=>f.type==='chunk' && f.isEntry)
 const out={bundleInMemory:!!script,threeRevision:require('three').REVISION}
 await import('three/addons/loaders/GLTFLoader.js')
 await import('three/addons/loaders/KTX2Loader.js')
 const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js')
 await MeshoptDecoder.ready
 out.GLTFLoader_KTX2Loader_imported=true
 out.meshoptDecoderReady=!!MeshoptDecoder.supported
 const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--enable-unsafe-swiftshader']})
 try{
  out.chromium=browser.version()
  out.profiles=[]
  for(const phone of [false,true]){
   const p=await browser.newPage({offline:true,serviceWorkers:'block',hasTouch:phone,isMobile:phone,
    viewport:phone?{width:390,height:844}:{width:1280,height:800}})
   await p.addScriptTag({content:script.code})
   out.profiles.push(await p.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    const ext=gl?.getExtension('WEBGL_debug_renderer_info')
    const raw=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''
    const renderer=/SwiftShader/i.test(raw)?'SwiftShader':/llvmpipe|software/i.test(raw)?'software':'unclassified'
    return {profile: navigator.maxTouchPoints>0?'touch emulation':'desktop',webGL2:Probe.checkWebGL(),
      renderer, colorBufferFloat:!!gl?.getExtension('EXT_color_buffer_float'),maxTextureSize:gl?.getParameter(gl.MAX_TEXTURE_SIZE)}
   }))
   await p.close()
  }
 }finally{await browser.close()}
 console.log('AUDIT '+JSON.stringify(out))
})().catch(()=>process.exit(2))
"""
blend = r"""
import bpy,json
p=bpy.context.preferences.addons['cycles'].preferences
p.refresh_devices()
d=sorted(set(x.type for x in p.devices))
bpy.context.scene.render.engine='CYCLES'
print('AUDIT '+json.dumps({'version':bpy.app.version_string, 'cycles_devices':d,
 'cycles_bake_operator':bpy.ops.object.bake.get_rna_type().identifier=='OBJECT_OT_bake',
 'gltf_export_operator':bpy.ops.export_scene.gltf.get_rna_type().identifier=='EXPORT_SCENE_OT_gltf'}))
"""

def check():
    data={'host':quota(), 'pinned_node':pinned, 'failures':failures}
    sha=run('git', ['git','rev-parse','HEAD'])
    data['revision']=sha if sha and re.fullmatch(r'[0-9a-f]{40,64}',sha) else None
    changed=run('git-status',['git','status','--porcelain'])
    data['checkout_clean']=None if changed is None else not bool(changed)
    assets=run('tracked-asset-check',['git','ls-files','--','apps/web'])
    if assets is not None:
        data['tracked_web_files_by_extension_group']={k:sum(Path(f).suffix.lower()[1:] in exts.split() for f in assets.splitlines())
             for k,exts in {'models':'gltf glb blend fbx obj usd usdz','hdr':'hdr exr','textures':'jpg jpeg png ktx ktx2 webp avif'}.items()}
    data['node']=run('node',['node','-p','process.versions.node'])
    data['typescript_cli']=run('tsc',['node','node_modules/typescript/bin/tsc','--version'])
    data['libraries']={}
    for name in ['vite','typescript','three','@playwright/test']:
        try: data['libraries'][name]=json.loads((root/'node_modules'/name/'package.json').read_text())['version']
        except (OSError,KeyError,ValueError): failures.append(name)
    data['web']=run('browser-and-bundle',['node','-e',js],'AUDIT ')
    data['blender']=run('cycles',['blender','-b','-t','1','--factory-startup','--disable-autoexec','--offline-mode',
                                 '--python-exit-code','1','--python-expr',blend],'AUDIT ')
    for name in ['ffmpeg','ffprobe']:
        value=run(name,[name,'-version'])
        if value: data[name]=value.split()[2]
    enc=run('encoders',['ffmpeg','-hide_banner','-encoders'])
    if enc: data['encoders']={k:bool(re.search(r'\b'+k+r'\b',enc)) for k in ['libx264','aac','libwebp']}
    data['optional_cli_on_path']={cmd:bool(shutil.which(cmd,path=env['PATH'])) for cmd in ['toktx','gltf-transform','gltfpack','taskset']}
    if data['node']!=pinned: failures.append('node-pin')
    web=data['web'] or {}
    if [p.get('webGL2') for p in web.get('profiles',[])] != [True,True]: failures.append('webGL2')
    if [p.get('profile') for p in web.get('profiles',[])] != ['desktop','touch emulation']: failures.append('touch-profile')
    b=data['blender'] or {}
    if not all(b.get(k) for k in ('gltf_export_operator','cycles_bake_operator','cycles_devices')): failures.append('blender-operations')
    return data

# Browser profiles and caches are process-only scratch. No project files are written.
base=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else root.parent/'scratch'
if not base.is_dir() or base==root or root in base.parents:
    sys.exit('Provide an existing writable scratch directory outside the checkout as the second argument.')
with tempfile.TemporaryDirectory(dir=base,prefix='capability-check-') as temp:
    env.update(TMPDIR=temp, XDG_CACHE_HOME=temp)
    data=check()
print(json.dumps(data, indent=2))
sys.exit(int(bool(failures)))
