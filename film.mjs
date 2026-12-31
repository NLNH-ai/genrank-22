// Recreate the competition short from the published app and 2026-12 snapshot.
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const preview=process.argv.includes('--preview')
const browser=await chromium.launch(existsSync(chromium.executablePath())?{}:{channel:'chrome'})
const root=new URL('./',import.meta.url)
try{
 await mkdir('evidence',{recursive:true})
 const phone=await browser.newPage({viewport:{width:390,height:890},deviceScaleFactor:3,reducedMotion:'reduce'})
 await phone.goto(new URL('index.html',root).href)
 await phone.evaluate(()=>document.fonts.ready)
 const shots={},points={}
 async function grab(id,selector){
   const png=await phone.screenshot({fullPage:true})
   shots[id]='data:image/png;base64,'+png.toString('base64')
   const box=await phone.locator(selector).boundingBox()
   points[id]=[box.x+box.width/2,box.y+box.height/2]
 }
 await grab('start','#drink')
 await phone.locator('#drink').click()
 assert.equal(await phone.locator('#clock').textContent(),'05:00:22')
 await grab('late','#jump')
 await phone.locator('#jump').click()
 for(const [key,match,selector] of [['three',3,'#depth button:nth-child(4)'],['four',16,'#depth button:last-child'],['all',19,'#depth button:last-child']]){
   assert.equal(await phone.locator('#matched').textContent(),match+' / 23')
   await phone.evaluate(()=>window.scrollTo(0,0))
   await grab(key,selector)
   if(key!=='all')await phone.locator(selector).click()
 }
 const dataY=await phone.locator('#data').evaluate(e=>e.offsetTop)
 await phone.close()
 const stage=await browser.newPage()
 await stage.goto(new URL('studio.html',root).href)
 const svg=(await readFile('track.svg','utf8')).replace('<svg ','<svg width="1980" height="1044" ')
 shots.art='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
 await stage.evaluate(async ({shots,points,dataY})=>window.setup(shots,points,dataY),{shots,points,dataY})
 const frame=async t=>Buffer.from(await stage.evaluate(t=>window.render(t),t),'base64')
 await writeFile('cover.png',await frame(-1))
 await writeFile('poster.jpg',await frame(2.65))
 if(preview){
   for(const t of [0,2,3.6,6,9,11,12.8,14,16,19,21,23,25,27,29,32,34,37]){
     await writeFile('evidence/cut'+String(t*10).padStart(3,'0')+'.jpg',await frame(t))
   }
 }else{
   const music=existsSync('evidence/score.wav')?'evidence/score.wav':'demo.mp4'
   const ff=spawn('ffmpeg',['-v','error','-y','-framerate','30','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-i',music,'-map','0:v','-map','1:a','-t','38','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=22초 늦었습니다 · #젠랭크 #GenRank','-metadata','comment=출처 GenRank.com · https://www.genrank.com/ko-kr/q/sports-best-general-5','evidence/master.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
   const closed=once(ff,'close')
   for(let i=0;i<38*30;i++){
     if(i%150===0)console.log(i/30+' / 38s')
     if(!ff.stdin.write(await frame(i/30)))await once(ff.stdin,'drain')
   }
   ff.stdin.end()
   assert.equal((await closed)[0],0)
 }
}finally{await browser.close()}
