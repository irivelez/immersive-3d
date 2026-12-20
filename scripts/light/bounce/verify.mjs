// Run with pinned Node and cwd at a checkout that already contains Three.js.
import { createRequire, registerHooks } from 'node:module'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const require=createRequire(join(process.cwd(),'package.json'))
const three=new URL('three.module.js',pathToFileURL(require.resolve('three'))).href
registerHooks({resolve(specifier,context,next){
  return next(specifier==='three'?three:specifier,context)
}})
const T=await import('three')
const digest=b=>createHash('sha256').update(b).digest('hex')
const expected=JSON.parse(readFileSync(new URL('limits.json',import.meta.url)))
const source=new URL('../../../apps/web/src/irradiance.ts',import.meta.url)
assert.equal(digest(readFileSync(source)),expected.ts_sha256)
const {createIrradiance}=await import(source)
const texture=createIrradiance()
assert(texture.isData3DTexture)
const {data,width,height,depth}=texture.image
assert.deepEqual([width,height,depth],expected.grid)
assert.equal(data.byteLength,expected.texture_bytes)
assert.equal(texture.minFilter,T.LinearFilter)
assert.equal(texture.magFilter,T.LinearFilter)
assert.equal(texture.colorSpace,T.NoColorSpace)
assert.equal(texture.generateMipmaps,false)
assert.equal(texture.flipY,false)
assert.equal(texture.wrapR,T.ClampToEdgeWrapping)
assert.equal(texture.wrapT,T.ClampToEdgeWrapping)
assert.equal(texture.wrapS,T.ClampToEdgeWrapping)
assert(data.every((v,i)=>i%4!==3 || v===255))
assert.equal(digest(data.filter((v,i)=>i%4!==3)),expected.rgb_sha256)
for(const z of [36,61]){
  const index=4*(10+width*(2+z*height))
  const target=expected['at_0.25_1.667_'+(-28+(z+.5)*.5)]
  for(const channel of [0,1,2])assert(Math.abs(2*data[index+channel]/255-target[channel])<1/255+.000001)
}
console.log('PASS. Three r'+T.REVISION+', all RGB bytes, world-space indices, linear filters and '+data.byteLength+' bytes of texture data.')
texture.dispose()
