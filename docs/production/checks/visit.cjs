// Run with Node check.cjs /path/to/Visit.html [--webgl] in the Playwright environment.
const {chromium}=require(process.cwd()+'/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
const webgl=process.argv.includes('--webgl');
const b=await chromium.launch({args:[webgl?'--enable-unsafe-swiftshader':'--disable-webgl']});
try{
const c=await b.newContext({viewport:webgl?{width:640,height:480}:{width:390,height:800},hasTouch:!webgl,isMobile:!webgl,reducedMotion:webgl?'no-preference':'reduce',offline:true});
const p=await c.newPage();p.setDefaultTimeout(webgl?120000:4000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url())})
const button=name=>p.getByRole('button',{name,exact:true})
const tap=async name=>{console.log('Visiting',name);await button(name)[webgl?'click':'tap']()}
const snap=async()=>p.locator('body').ariaSnapshot()
const slider=p.getByRole('slider')
await p.goto(pathToFileURL(process.argv[2]).href)
const sound=await button('Sound').getAttribute('aria-pressed')
console.log('Initial sound pressed',sound)
if(webgl) {await tap('Enter the library');await tap('Go to the table')}
else await tap('Visit the table')
await tap('Measure the shadow')
assert(await button('Compare accounts').isDisabled())
const box=await slider.boundingBox()
const x=box.x+8+(box.width-16)*.527,y=box.y+box.height*.5
if(webgl) await p.mouse.click(x,y)
else await p.touchscreen.tap(x,y)
assert.match(await snap(),/31\.58/)
await tap('Compare accounts')
assert.match(await snap(),/5,000 stadia by 50/)
await tap('The gap')
const settings=await slider.evaluate(el=>[el.min,el.max,el.step].map(Number))
console.log('Model slider',settings)
await slider.focus()
await slider.press('ArrowRight')
const adjusted=await slider.inputValue()
assert(Number(adjusted)>5000)
await tap('Sources')
assert.match(await snap(),/Strabo · Geography/)
await tap('The gap')
console.log('Gap before and after tab switch',adjusted,await slider.inputValue())
await tap('Leave table')
await tap('✧ Explore the lost catalogue')
await tap('Lift the tag')
await slider.press('End')
assert.match(await snap(),/375 lines/)
await tap('Return')
await tap('✧ Explore the lost catalogue')
await slider.waitFor()
console.log('On reopening the catalogue',await snap())
await p.keyboard.press('Escape')
await tap(webgl?'Walk back':'Return to entrance')
await button(webgl?'Enter the library':'Visit the table').waitFor()
assert.equal(await button('Sound').getAttribute('aria-pressed'),sound)
assert.deepEqual(errors,[])
console.log('Round trip completed offline')
}finally{await b.close()}
})()
