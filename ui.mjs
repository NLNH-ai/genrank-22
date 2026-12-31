import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import weeks from './weeks.json' with {type:'json'}
import {count} from './logic.mjs'
const meta=count(weeks,3)
const browser=await chromium.launch(existsSync(chromium.executablePath())?{}:{channel:'chrome'})
try{
 await mkdir('evidence',{recursive:true})
 for (const width of [390,1280,320,768,640,1024]) {
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.goto(new URL('index.html',import.meta.url).href)
 await page.evaluate(()=>document.fonts.ready)
 const node=id=>page.locator('#'+id)
 const text=id=>node(id).textContent()
 assert.equal(await text('clock'),'04:59:22')
 assert.equal(await text('matched'),meta.first+' / '+meta.first)
 await page.screenshot({path:'evidence/start'+width+'.png',fullPage:true})
 await node('drink').click()
 assert.equal(await text('clock'),'05:00:22')
 assert.equal(await text('seoul'),'22초 초과')
 assert.equal(await text('daegu'),'59분 38초 여유')
 await node('jump').click()
 assert.equal(await text('matched'),meta.seen+' / '+meta.first)
 assert.equal(await page.locator('.hit').count(),meta.seen)
 assert.match(await page.locator('.source a').textContent(), /출처 GenRank\.com/)
 await node('depth').getByText('4개',{exact:true}).click()
 assert.equal(await text('matched'),count(weeks,4).seen+' / '+meta.first)
 await node('reveal').click()
 assert.equal(await page.locator('.deep').count(),meta.hidden)
 assert.equal(await text('matched'),meta.both+' / '+meta.first)
 await page.evaluate(()=>window.scrollTo(0,0))
 await page.screenshot({path:'evidence/run'+width+'.png',fullPage:true})
 await node('week').selectOption({index:1})
 assert.equal(await page.locator('.weekrow').count(),1)
 await node('save').click();await node('save').click();assert.equal(await text('logN'),'1')
 await page.reload()
 await node('log').click()
 await page.getByText('불러오기',{exact:true}).click()
 assert.equal(await text('clock'),'05:00:22')
 await node('log').click()
 page.once('dialog',d=>d.accept())
 await page.getByText('삭제',{exact:true}).click()
 assert.equal(await text('logN'),'0')
 await node('close').click()
 await node('pace').press('End')
 assert.match(await text('daegu'),/초과/)
 assert.equal(await text('matched'),'0 / '+meta.first)
 await node('reset').click()
 assert.equal(await text('clock'),'04:59:22')
 await page.locator('summary').click()
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 if(width===390){
 const result=page.waitForEvent('download')
 await node('bib').click()
 await (await result).saveAs('evidence/bib.png')
 }
 assert.deepEqual(errors,[])
 console.log(width,'OK')
 await page.close()
 }
}finally{await browser.close()}
