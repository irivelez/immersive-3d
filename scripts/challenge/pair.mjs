import assert from 'node:assert/strict'

// With the pinned Vite version the two compiles have one precisely defined
// difference. The external plate gets an extra frame before the same function.
// Reconstruct the entire inline module from the Web one, including its body.
export function inlineModule(web) {
  const tail = /requestAnimationFrame\(\(\)=>requestAnimationFrame\(([A-Za-z_$][\w$]*)\)\);$/.exec(web)
  assert(tail && tail.index + tail[0].length === web.length, 'Missing Web startup frames')
  const declaration = 'async function ' + tail[1] + '(){'
  const prefix = web.slice(0, tail.index)
  const start = prefix.lastIndexOf(declaration)
  assert(start > 0 && prefix[start-1] === ';' && start === prefix.indexOf(declaration)
    && prefix.endsWith('}'), 'Unexpected Web startup function')
  return prefix.slice(0, start) + 'requestAnimationFrame(async function(){'
    + prefix.slice(start + declaration.length) + ');'
}

export function compareScripts(index, web, offline) {
  const expected = inlineModule(web).replace(/<\/script/gi, '<\\/script')
  const scripts = [...offline.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)].map(m=>m[0])
  assert(scripts.length === 3 && scripts[2].startsWith('<script type="text/plain" id="licences">'),
    'Unexpected standalone scripts')
  assert(scripts[0] === '<script type="module">' + expected + '</script>',
    'Offline module differs from Web beyond the startup frame')
  const boot = index.match(/<script>[\s\S]*?<\/script>/g)
  assert(boot?.length === 1 && scripts[1] === boot[0], 'Different entrance scripts')
}
