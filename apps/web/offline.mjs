// Package the locally built, single-entry Vite app as one file for offline review.
// Keep the font's OFL and Three.js licence with that file.
import { readFile,writeFile } from 'node:fs/promises'
import { build } from 'vite'
import { fileURLToPath } from 'node:url'

const asset=name=>readFile(new URL('./dist/'+name,import.meta.url),'utf8')
const html=await asset('index.html')
const script=html.match(/<script type="module" crossorigin src="(.+?)"><\/script>/)
const style=html.match(/<link rel="stylesheet" crossorigin href="(.+?)">/)
if (!script||!style) throw Error('Expected a single Vite entry and stylesheet')
// Compile only the standalone startup path in memory, leaving the Web bundle intact.
const root=fileURLToPath(new URL('.',import.meta.url))
const {output:bundle}=await build({root,base:'./',mode:'inline',build:{write:false}})
const chunks=bundle.filter(file=>file.type==='chunk')
if(chunks.length!==1||!chunks[0].isEntry) throw Error('Expected one standalone entry')
const js=chunks[0].code
const css=await asset(style[1])
const font=css.match(/url\((?:["']?)(\.\/Display-[\w-]+\.woff)/)
if(!font) throw Error('Missing the bundled display face')
const face=await readFile(new URL('./dist/assets/'+font[1],import.meta.url))
const licences=await Promise.all(['src/fonts/OFL.txt','../../node_modules/three/LICENSE'].map(
  file=>readFile(new URL(file,import.meta.url),'utf8')
))
let output=html.replace(style[0],()=>'<style>'+css.replace(font[1],'data:font/woff;base64,'+face.toString('base64'))+'</style>')
  .replace(script[0],()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('</body>',()=>'<script type="text/plain" id="licences">'+licences.join('\n')+'</script></body>')
for (const name of ['arrival-wide.webp','arrival-tall.webp','arrival-square.webp','arrival-panorama.webp']) {
  const bytes=await readFile(new URL('./dist/'+name,import.meta.url))
  const path=output.includes('./'+name)?'./'+name:name
  if (!output.includes('"'+path+'"')) throw Error('Missing arrival source '+path)
  output=output.replaceAll(path,()=> 'data:image/webp;base64,'+bytes.toString('base64'))
}
await writeFile(new URL('./dist/Alejandria.html',import.meta.url),output)
