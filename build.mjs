import {build} from 'esbuild'
import {readFileSync as read, writeFileSync as write} from 'node:fs'
const get=f=>read(f,'utf8')
const kr='node_modules/@fontsource-variable/noto-sans-kr/',anton='node_modules/@fontsource/anton/'
const script=(await build({entryPoints:['app.mjs'],bundle:true,write:false,charset:'utf8',minify:true})).outputFiles[0].text
const html=get('page.html').replace('<!--art-->',()=>get('track.svg')).replace('/*script*/',()=>script)
const chars=Array.from(new Set(html.match(/[가-힣]/g)),c=>c.codePointAt(0))
const font=p=>'data:font/woff2;base64,'+read(p).toString('base64')
const faces=get(kr+'index.css').match(/@font-face[^}]+}/g).filter(f=>
  [...f.matchAll(/U\+([A-F\d]+)(?:-([A-F\d]+))?/ig)].some(([,a,b])=>chars.some(c=>c>=parseInt(a,16)&&c<=parseInt(b||a,16)))
).join('\n').replace(/url\(\.\/(.+?)\)/g,(_,p)=>'url('+font(kr+p)+')')
const styles=faces+'@font-face{font-family:Anton;src:url('+font(anton+'files/anton-latin-400-normal.woff2')+')}'+get('style.css')
const licenses=(get(anton+'LICENSE')+'\n'+get(kr+'LICENSE')).replace(/[ \t]+$/gm,'')
const output=html.replace('/*style*/',()=>styles+'\n/* '+licenses+' */')
if (/grk_|GENRANK_API_KEY|response_text|model_id/.test(output)) throw Error('공개 범위 검사 실패')
write('index.html',output)
console.log('Built index.html',Math.round(Buffer.byteLength(output)/1024),'KiB')
