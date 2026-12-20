import { expect, test } from '@playwright/test'
import { build } from 'vite'
import type { measure } from '../scripts/character/probe'

test('reader plants her sandals, consults both slips, yields and keeps studying',async ({page})=>{
  const built=await build({
    configFile:false, logLevel:'error',
    build:{write:false,lib:{entry:'scripts/character/probe.ts',formats:['iife'],name:'Body'}}
  })
  const bundle=Array.isArray(built)?built[0]:built
  if(!bundle||!('output' in bundle))throw Error('Reader probe did not build')
  const entry=bundle.output.find(file=>file.type==='chunk'&&file.isEntry)
  if(entry?.type!=='chunk')throw Error('Reader probe missing')
  await page.addScriptTag({content:entry.code})
  const result=await page.evaluate<ReturnType<typeof measure>>('Body.measure()')
  await test.info().attach('reader-mesh-study.json',{body:JSON.stringify(result,null,2),contentType:'application/json'})
  expect(result.seam.samples).toBeGreaterThan(1800)
  expect(result.seam).toMatchObject({trunk:null,reading:null,carrying:null})
  expect(result.impacts).toHaveLength(24)
  expect(result.maxImpactError).toBeLessThan(.001)
  expect(result.maxGap).toBeLessThan(.001)
  expect(result.maxDrift).toBeLessThan(.001)
  expect(result.toeDrift).toBeLessThan(.001)
  expect(result.belowFloor).toBeGreaterThan(-.0005)
  expect(result.flight).toBeLessThan(.001)
  expect(result.calfGap).toBeGreaterThan(.005)
  expect(result.carriedGap).toBeGreaterThan(.005)
  expect(result.reduced).toBeLessThan(.00001)
  for(const point of result.contacts){
    expect(point.gap).toBeGreaterThanOrEqual(-.0002)
    expect(point.gap).toBeLessThan(.001)
    expect(point.centre).toBeLessThan(.005)
  }
  expect(result.penetration).toBeLessThan(.0002)
  expect(result.fingerStep).toBeLessThan(.005)
  expect(result.between).toBeGreaterThan(.025)
  expect(result.released).toBeGreaterThan(.32)
  expect(result.scan).toBeGreaterThan(.01)
  expect(result.held).toBeLessThan(.0001)
  expect(result.yielding).toBeGreaterThan(.03)
  expect(result.hairLag).toBeGreaterThan(.01)
})
