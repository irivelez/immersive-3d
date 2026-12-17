// Package the locally built, single-entry Vite app as one file for offline review.
// Keep the font's OFL and Three.js licence with that file.
import { readFile,writeFile } from 'node:fs/promises'

const asset=name=>readFile(new URL('./dist/'+name,import.meta.url),'utf8')
const html=await asset('index.html')
const script=html.match(/<script type="module" crossorigin src="(.+?)"><\/script>/)
const style=html.match(/<link rel="stylesheet" crossorigin href="(.+?)">/)
if (!script||!style) throw Error('Expected a single Vite entry and stylesheet')
const js=await asset(script[1])
const css=await asset(style[1])
const font=css.match(/url\((?:["']?)(\.\/Display-[\w-]+\.woff)/)
if(!font) throw Error('Missing the bundled display face')
const face=await readFile(new URL('./dist/assets/'+font[1],import.meta.url))
const licences=await Promise.all(['src/fonts/OFL.txt','../../node_modules/three/LICENSE'].map(
  file=>readFile(new URL(file,import.meta.url),'utf8')
))
const output=html.replace(style[0],()=>'<style>'+css.replace(font[1],'data:font/woff;base64,'+face.toString('base64'))+'</style>')
  .replace(script[0],()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('</body>',()=>'<script type="text/plain" id="licences">'+licences.join('\n')+'</script></body>')
await writeFile(new URL('./dist/Alejandria.html',import.meta.url),output)
