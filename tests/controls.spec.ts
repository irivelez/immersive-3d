import { expect, test, type Page } from '@playwright/test'
import { build } from 'vite'
import type { createControls } from '../apps/web/src/controls'

// Exercise the real bundled input layer in a small hall stand-in. This keeps
// pointer capture, focus, zoom keys and native controls under browser control.
type Findings = {
  dial:boolean; taps:number[][]; log:string[]; yaw:number; pitch:number; pixels:number; ids:number[]
}
declare global {
  interface Window {
    LibraryInput:{createControls:typeof createControls}
    findings:Findings
    inputs:ReturnType<typeof createControls>
  }
}
let script:string, css:string
test.beforeAll(async () => {
  const result = await build({
    configFile:false, logLevel:'error',
    build:{ write:false, lib:{ entry:'apps/web/src/controls.ts', name:'LibraryInput', formats:['iife'] } }
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!bundle || !('output' in bundle)) throw new Error('Missing input bundle')
  for (const file of bundle.output) {
    if (file.type === 'chunk' && file.isEntry) script = file.code
    else if (file.type === 'asset' && file.fileName.endsWith('.css')) css = file.source.toString()
  }
})
test.beforeEach(async ({ page }) => {
  await page.setContent(`
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      :root { --gold:#f2ce8d }
      * { box-sizing:border-box }
      body { margin:0 }
      #view { position:absolute; inset:0; width:100%; height:100% }
      aside { position:absolute; top:4px; right:8px }
    </style>
    <canvas id="view" tabindex="0"></canvas><div id="stick"><span></span></div>
    <aside>
      <button>Action</button><input id="words"><input type="range" value="50">
    </aside>
    <dialog><input autofocus></dialog>
  `)
  await page.addStyleTag({ content:css })
  await page.addScriptTag({ content:script })
  await page.evaluate(() => {
    const f = window.findings = {
      dial:false, taps:[] as number[][], log:[] as string[], yaw:0, pitch:0, pixels:0, ids:[] as number[]
    }
    const view = document.getElementById('view')!
    document.addEventListener('pointerdown', e => { if (e.isTrusted) f.ids.push(e.pointerId) })
    document.querySelector('button')!.onclick = () => f.log.push('button')
    window.inputs = window.LibraryInput.createControls(view, {
      canWalk:() => !f.dial,
      canScrub:() => f.dial,
      placeOnTap:(x,y) => () => { f.taps.push([x,y]) },
      engage:() => { f.log.push('engage') },
      look:(dx,dy) => { f.log.push('look'); f.yaw += dx; f.pitch += dy },
      tap:(x,y) => { f.taps.push([x,y]) },
      scrub:dx => { f.pixels += dx },
      action:() => { f.log.push('action') },
      level:() => { f.log.push('level') },
      escape:() => { f.log.push('escape') },
      stop:() => { f.log.push('stop') },
    })
  })
})
test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
})

const state = (page:Page) => page.evaluate(() => ({ ...window.findings, ...window.inputs.sample() }))
const idle = { forward:0, right:0, turn:0, tilt:0 }
const sample = (page:Page, dt:number) => page.evaluate(dt => ({
  ...window.inputs.sample(dt), tappedWalk:window.inputs.tappedWalk
}), dt)

test('walk and look axes are independent, normalized and released without interruption', async ({ page }) => {
  await expect(page.locator('#stick')).toBeHidden()
  const key = page.keyboard
  for (const code of ['w','ArrowUp','d','ArrowLeft','PageUp']) await key.down(code)
  const { forward, right, turn, tilt, log } = await state(page)
  expect(log[0]).toBe('engage')
  expect([forward,right]).toEqual([expect.closeTo(Math.SQRT1_2),expect.closeTo(Math.SQRT1_2)])
  expect([turn,tilt]).toEqual([-1,1])
  await key.up('w')
  for (const code of ['s','a','ArrowRight','PageDown']) await key.down(code)
  expect(await state(page)).toMatchObject(idle)
  for (const code of ['ArrowUp','d','ArrowLeft','PageUp']) await key.up(code)
  expect(await state(page)).toMatchObject({
    forward:expect.closeTo(-Math.SQRT1_2), right:expect.closeTo(-Math.SQRT1_2), turn:1, tilt:-1
  })
  for (const code of ['s','a','ArrowRight','PageDown']) await key.up(code)
  await key.press('Home')
  await key.down('e')
  await key.down('e')
  await key.up('e')
  await key.press('Enter')
  await key.press('Space')
  const final = await state(page)
  expect(final).toMatchObject(idle)
  expect(final.log.slice(-4)).toEqual(['level','action','action','action'])
  expect(final.log).not.toContain('stop')
})

test('a key pressed and released between frames produces one bounded step', async ({ page }) => {
  const key = page.keyboard
  await key.press('ArrowRight')
  expect(await sample(page,0)).toMatchObject(idle)
  expect(await sample(page,.4)).toEqual({ ...idle, turn:expect.closeTo(1/12,8), tappedWalk:false })
  expect(await sample(page,.4)).toMatchObject(idle)
  await key.press('w')
  await key.press('d')
  const tap = await sample(page,.4)
  expect(tap.tappedWalk).toBe(true)
  expect(tap.right).toBeCloseTo(Math.SQRT1_2/12,8)
  expect(tap.forward).toBeCloseTo(tap.right,8)
  expect(await sample(page,1/60)).toEqual({ ...idle, tappedWalk:false })
  await key.press('PageUp')
  await key.press('Home')
  expect(await sample(page,.1)).toMatchObject(idle)
  await key.down('w')
  await key.press('s')
  await key.press('ArrowLeft')
  expect(await sample(page,.4)).toEqual({
    ...idle, forward:1, turn:expect.closeTo(-1/12,8), tappedWalk:false
  })
  await key.up('w')
  expect(await sample(page,.4)).toMatchObject(idle)
  await key.press('w')
  await page.evaluate(() => window.inputs.clear())
  expect(await sample(page,.4)).toMatchObject(idle)
  await key.press('w')
  await page.getByRole('button').focus()
  expect(await sample(page,.4)).toMatchObject(idle)
})

for(const id of ['discover','openRoll','go'])test('movement from #'+id+' returns to the walk', async ({ page }) => {
  const button=page.getByRole('button')
  await button.evaluate((el,id)=>{el.id=id},id)
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(button).toBeFocused()
  for(const key of ['d','ArrowLeft']){
    await button.focus()
    await page.keyboard.down(key)
    await expect(page.locator('#view')).toBeFocused()
    expect((await state(page)).log).toContain('engage')
    await page.keyboard.up(key)
  }
})

test('focus interrupts movement, preserving native keys, typing and one Escape per layer', async ({ page }) => {
  const key = page.keyboard
  await page.locator('#view').focus()
  await key.down('w')
  await key.press('Tab')
  await expect(page.getByRole('button')).toBeFocused()
  expect(await state(page)).toMatchObject(idle)
  await key.up('w')
  await key.press('Enter')
  await key.press('Space')
  await key.press('Tab')
  await key.type('aWSD e')
  await expect(page.locator('#words')).toHaveValue('aWSD e')
  await key.press('Tab')
  await key.press('ArrowRight')
  await expect(page.getByRole('slider')).toHaveValue('51')
  await key.press('Home')
  await expect(page.getByRole('slider')).toHaveValue('0')
  await page.evaluate(() => {
    const dialog = document.querySelector('dialog')!
    dialog.showModal()
    dialog.addEventListener('keydown', e => e.preventDefault(), { once:true })
  })
  await key.press('Escape')
  expect((await state(page)).log.filter(s => s !== 'stop')).toEqual(['engage','button','button'])
  await key.down('Escape')
  await key.down('Escape')
  await key.up('Escape')
  expect((await state(page)).log.filter(s => s === 'escape')).toHaveLength(1)
  // The app owns closing a layer. A native dialog dismissal would pop two.
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('browser shortcuts pass through and interrupts disarm a held key until a fresh press', async ({ page }) => {
  await page.locator('#view').focus()
  await page.evaluate(() => {
    window.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) window.findings.log.push(e.defaultPrevented?'blocked':'native')
    })
  })
  for (const key of ['Control+ArrowUp','Alt+PageDown','Control+=']) await page.keyboard.press(key)
  expect((await state(page)).log).not.toContain('blocked')
  expect((await state(page)).log).not.toContain('engage')
  await page.keyboard.down('d')
  await page.mouse.move(202,205)
  await page.mouse.down()
  // Supplement the real focus and orientation transitions with a simulated
  // session eviction. Headless Chromium keeps background pages focused.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')))
  await page.keyboard.down('d')
  await page.mouse.move(0,0)
  await page.mouse.up()
  expect(await state(page)).toMatchObject({ ...idle, yaw:0, pitch:0, taps:[] })
  await page.keyboard.up('d')
  await page.keyboard.down('d')
  expect((await state(page)).right).toBe(1)
  await page.evaluate(() => window.inputs.dispose())
  await page.keyboard.up('d')
  await page.keyboard.down('w')
  expect(await state(page)).toMatchObject(idle)
  await page.keyboard.up('w')
})

test('pointer movement engages once, captures across buttons and never taps on drag release', async ({ page }) => {
  const mouse = page.mouse
  await page.getByRole('button').focus()
  await mouse.move(185,238)
  await mouse.down()
  await mouse.move(187,239)
  await mouse.up()
  await expect(page.locator('#view')).toBeFocused()
  expect(await state(page)).toMatchObject({ log:[], taps:[[187,239]] })
  await mouse.move(300,300)
  await mouse.down()
  await mouse.move(400,250)
  const side = Math.min(page.viewportSize()!.width, page.viewportSize()!.height)
  expect(await state(page)).toMatchObject({
    log:['engage','look'], yaw:expect.closeTo(240/side), pitch:expect.closeTo(90/side)
  })
  const button = (await page.getByRole('button').boundingBox())!
  await mouse.move(button.x+5,button.y+5)
  await mouse.up()
  expect(await state(page)).toMatchObject({ log:['engage','look','look'], taps:[[187,239]] })
})

test('lost capture cancels held keys, while deliberate clears and dial scrubs are silent', async ({ page }) => {
  const mouse = page.mouse
  await mouse.move(120,245)
  await mouse.down()
  await page.keyboard.down('s')
  await mouse.move(160,300)
  await page.evaluate(() => {
    document.getElementById('view')!.releasePointerCapture(window.findings.ids[0]!)
  })
  await mouse.move(180,310)
  await mouse.up()
  await page.keyboard.up('s')
  expect(await state(page)).toMatchObject({ ...idle, log:['engage','engage','look','stop'], taps:[] })
  await page.evaluate(() => { window.findings.dial = true })
  await mouse.down()
  await mouse.move(251,330)
  await page.evaluate(() => window.inputs.clear())
  await mouse.move(300,340)
  await mouse.up()
  expect(await state(page)).toMatchObject({
    ...idle, pixels:71, log:['engage','engage','look','stop'], taps:[]
  })
})

test.describe('two hands on a phone', () => {
  test.use({ isMobile:true, hasTouch:true, viewport:{ width:390, height:844 }, deviceScaleFactor:2 })
  async function phone(page:Page) {
    const cdp = await page.context().newCDPSession(page)
    const pad = (await page.locator('#stick').boundingBox())!
    const stick = { id:7, x:Math.round(pad.x+pad.width/2), y:Math.round(pad.y+pad.height/2) }
    const scene = { id:4, x:200, y:420 }
    const send = async (
      type:'touchStart'|'touchMove'|'touchEnd'|'touchCancel', ...touchPoints:typeof scene[]
    ) => {
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
      // Chromium can coalesce consecutive touchmoves until frame dispatch.
      if (type === 'touchMove') await page.evaluate(() => new Promise(requestAnimationFrame))
    }
    return { stick, scene, send }
  }

  test('look while walking, lift either hand, and touch a target while moving', async ({ page }) => {
    const { stick, scene, send } = await phone(page)
    const ahead = { ...stick, x:stick.x+3, y:stick.y-55 }
    const glance = { ...scene, x:278, y:381 }
    await page.getByRole('button').focus()
    await send('touchStart',stick)
    await send('touchStart',stick,scene)
    await expect(page.locator('#view')).toBeFocused()
    expect(await state(page)).toMatchObject(idle)
    await send('touchMove',ahead,glance)
    const both = await state(page)
    expect(new Set(both.ids).size).toBe(2)
    expect(both).toMatchObject({
      forward:expect.closeTo(1), right:0, yaw:expect.closeTo(.42), pitch:expect.closeTo(.155), taps:[]
    })
    await page.keyboard.press('s')
    expect(await sample(page,.4)).toEqual({ ...idle, forward:1, tappedWalk:false })
    await send('touchEnd',glance)
    expect(await state(page)).toMatchObject({forward:expect.closeTo(1),right:0})
    await send('touchStart',ahead,scene)
    await send('touchEnd',scene)
    expect(await state(page)).toMatchObject({ forward:expect.closeTo(1), taps:[[scene.x,scene.y]] })
    await send('touchEnd')
    expect(await state(page)).toMatchObject(idle)
    // Start from the other side this time so movement is the non-primary pointer.
    await send('touchStart',scene,stick)
    await send('touchMove',glance,ahead)
    expect(await state(page)).toMatchObject({forward:expect.closeTo(1),right:0})
    await send('touchEnd',ahead)
    expect(await state(page)).toMatchObject(idle)
    await send('touchMove',scene)
    await send('touchEnd')
    expect(await state(page)).toMatchObject({ yaw:expect.closeTo(.42), pitch:expect.closeTo(.155) })
    expect((await state(page)).log).not.toContain('stop')
  })

  for(const mode of ['hall','dial'])test('pinch zoom does not steer or tap the '+mode,async({page})=>{
    const {send}=await phone(page)
    await page.evaluate(m=>{window.findings.dial=m==='dial'},mode)
    const fingers=(gap:number)=>[{id:1,x:195-gap,y:366},{id:2,x:195+gap,y:366}]
    await send('touchStart',...fingers(40))
    for(const width of [55,75,93,110,130])await send('touchMove',...fingers(width))
    await send('touchEnd')
    await expect.poll(()=>page.evaluate(()=>visualViewport!.scale)).toBeGreaterThan(1.1)
    expect(await state(page)).toMatchObject({...idle,taps:[],yaw:0,pitch:0,pixels:0})
  })

  test('lifting a stick that balanced a held key starts movement at release', async ({page}) => {
    const { stick, send } = await phone(page)
    await page.evaluate(()=>window.addEventListener('pointerup',event=>{
      if(event.isTrusted)document.body.dataset.released=String(event.timeStamp)
    }))
    await send('touchStart',stick)
    await send('touchMove',{...stick,y:stick.y-50})
    await page.keyboard.down('s')
    expect((await state(page)).forward).toBe(0)
    expect(await page.evaluate(()=>window.inputs.inUse)).toBe(true)
    await send('touchEnd')
    const result=await page.evaluate(()=>{
      const motion=window.inputs.sample(.4,Number(document.body.dataset.released)+50)
      return {lead:window.inputs.idleLead,forward:motion.forward}
    })
    expect(result.forward).toBe(-1)
    expect(result.lead).toBeCloseTo(.35,8)
    await page.keyboard.up('s')
    expect(await page.evaluate(()=>window.inputs.inUse)).toBe(false)
  })

  test('late stick motion accounts for its own time and the portico is one comfortable swipe away', async({page})=>{
    const { stick, scene, send } = await phone(page)
    await page.evaluate(()=>window.addEventListener('pointermove',event=>{
      if(event.isTrusted)document.body.dataset.began=String(event.timeStamp)
    }))
    await send('touchStart',stick)
    await send('touchMove',{...stick,y:stick.y-50})
    const frames=await page.evaluate(()=>{
      const t=Number(document.body.dataset.began)
      return [50,450].map(elapsed=>{
        const motion=window.inputs.sample(.4,t+elapsed)
        return {lead:window.inputs.idleLead,forward:motion.forward}
      })
    })
    expect(frames[0]!.lead).toBeCloseTo(.35,8)
    expect(frames[0]!.forward).toBe(1)
    expect(frames[1]).toEqual({lead:0,forward:1})
    await send('touchEnd')
    await send('touchStart',{...scene,x:331})
    await send('touchMove',{...scene,x:40})
    await send('touchEnd')
    const turned=await state(page)
    expect(turned.yaw*180/Math.PI).toBeCloseTo(-90,0)
    expect(turned.pitch).toBe(0)
  })

  test('stick dead zone, analog strength, diagonal limit, cancellation and rotation', async ({ page }) => {
    const { stick, scene, send } = await phone(page)
    await send('touchStart',stick)
    await send('touchMove',{ ...stick, x:stick.x+2, y:stick.y-2 })
    expect(await state(page)).toMatchObject(idle)
    await send('touchMove',{ ...stick, y:stick.y-18 })
    const gentle = (await state(page)).forward
    expect(gentle).toBeGreaterThan(0)
    expect(gentle).toBeLessThan(1)
    const diagonal = { ...stick, x:stick.x+45, y:stick.y-45 }
    await send('touchMove',diagonal)
    expect(await state(page)).toMatchObject({
      forward:expect.closeTo(Math.SQRT1_2), right:expect.closeTo(Math.SQRT1_2)
    })
    await send('touchStart',diagonal,scene)
    await send('touchCancel')
    expect(await state(page)).toMatchObject({ ...idle, taps:[] })
    await send('touchStart',stick)
    await send('touchMove',diagonal)
    expect((await state(page)).forward).toBeGreaterThan(0)
    await page.setViewportSize({ width:667, height:375 })
    await expect.poll(() => state(page)).toMatchObject(idle)
    await send('touchEnd')
    await expect(page.locator('#stick')).toBeInViewport({ ratio:1 })
    const rotated = await phone(page)
    await rotated.send('touchStart',rotated.stick)
    await rotated.send('touchMove',{ ...rotated.stick, x:rotated.stick.x-42 })
    expect(await state(page)).toMatchObject({ ...idle, right:-1 })
    await rotated.send('touchEnd')
  })
})

test('a held key begins in its own time slice of a slow frame', async({page})=>{
  await page.locator('#view').focus()
  await page.evaluate(()=>window.addEventListener('keydown',event=>{
    if(event.isTrusted)document.body.dataset.began=String(event.timeStamp)
  }))
  await page.keyboard.down('w')
  const frames=await page.evaluate(()=>{
    const t=Number(document.body.dataset.began)
    return [50,450].map(elapsed=>{
      const motion=window.inputs.sample(.4,t+elapsed)
      return {lead:window.inputs.idleLead,forward:motion.forward}
    })
  })
  expect(frames[0]!.lead).toBeCloseTo(.35,8)
  expect(frames[0]!.forward).toBe(1)
  expect(frames[1]).toEqual({lead:0,forward:1})
  await page.keyboard.up('w')
  await page.keyboard.down('ArrowRight')
  await page.evaluate(()=>window.inputs.clear())
  expect(await page.evaluate(()=>{
    const motion=window.inputs.sample(.4,performance.now())
    return {lead:window.inputs.idleLead,turn:motion.turn}
  })).toEqual({lead:0,turn:0})
  await page.keyboard.up('ArrowRight')
})

test('opposing keys resume a held command at the release time', async ({page}) => {
  await page.locator('#view').focus()
  await page.evaluate(()=>window.addEventListener('keyup',event=>{
    if(event.isTrusted)document.body.dataset.released=String(event.timeStamp)
  }))
  for(const [keep,letGo,axis] of [
    ['w','s','forward'],['d','a','right'],['ArrowUp','ArrowDown','forward'],
    ['ArrowRight','ArrowLeft','turn'],['PageUp','PageDown','tilt']
  ] as const){
    await page.keyboard.down(keep)
    await page.keyboard.down(letGo)
    expect((await state(page))[axis]).toBe(0)
    expect(await page.evaluate(()=>window.inputs.inUse)).toBe(true)
    await page.keyboard.up(letGo)
    const sample=await page.evaluate(axis=>{
      const t=Number(document.body.dataset.released)
      return [50,450].map(offset=>{
        const motion=window.inputs.sample(.4,t+offset)
        return {lead:window.inputs.idleLead,value:motion[axis]}
      })
    },axis)
    expect(sample[0]!.lead).toBeCloseTo(.35,8)
    expect(sample[0]!.value).toBe(1)
    expect(sample[1]).toEqual({lead:0,value:1})
    await page.keyboard.up(keep)
    expect(await page.evaluate(()=>window.inputs.inUse)).toBe(false)
  }
})
