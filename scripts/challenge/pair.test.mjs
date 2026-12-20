import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareScripts } from './pair.mjs'

const entrance = '<script>arrive()</script>'
const web = 'begin();async function A$(){await draw()}requestAnimationFrame(()=>requestAnimationFrame(A$));'
const offline = '<script type="module">begin();requestAnimationFrame(async function(){await draw()});</script>'
  + entrance + '<script type="text/plain" id="licences">licences</script>'

test('accepts precisely the difference in startup scheduling', () => {
  compareScripts(entrance, web, offline)
})
test('checks the module before and inside the startup function, and the entrance script', () => {
  for (const call of ['begin()', 'draw()', 'arrive()']) {
    assert.throws(() => compareScripts(entrance, web, offline.replace(call, 'other()')))
  }
  assert.throws(() => compareScripts(entrance, web, offline + '<script></script>'))
})
test('rejects a different schedule, an ambiguous start, or extra code', () => {
  for (const changed of [
    web.replace('=>requestAnimationFrame(A$)', '=>A$()'),
    web.replace('Frame(A$)', 'Frame(B$)'),
    web.replace('begin();', 'async function A$(){};'),
    web.replace('await draw()', 'await drawMore()'),
    web + 'more()',
  ]) assert.throws(() => compareScripts(entrance, changed, offline))
})
