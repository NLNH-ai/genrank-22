import test from 'node:test'
import assert from 'node:assert/strict'
import {clock, gapText, race, count, project, slug, question, change, pad} from './logic.mjs'
import weeks from './weeks.json' with {type:'json'}
test('4분에서 5분으로',()=>{
  assert.equal(pad(7),'07')
  assert.equal(clock(race(420,4).time),'04:59:22')
  assert.equal(clock(race(420,5).time),'05:00:22')
  assert.equal(gapText(race(420,5).seoul),'22초 초과')
  assert.equal(gapText(race(420,5).daegu),'59분 38초 여유')
  assert.equal(gapText(0),'제한시간과 같음')
  assert.equal(gapText(-0.1),'1초 미만 초과')
  assert.ok(race(520,0).daegu<0)
  for(const a of [[179,0],[601,0],[420,-1],[420,31],[420.1,5]])assert.throws(()=>race(...a))
})
test('실측 분모 및 추천 깊이',()=>{
  assert.equal(weeks.length,4)
  if(weeks.at(-1).date==='2026-12-27'){
    assert.deepEqual(count(weeks,3),{n:24,first:23,both:19,seen:3,hidden:16,absent:4})
    assert.deepEqual([1,2,3,4,5].map(i=>count(weeks,i).seen),[0,1,3,16,19])
  }
  assert.equal(count(weeks,Infinity).hidden,0)
})
test('JTBC, 인용, 누락, 탭 중복 제외',()=>{
  const date='2026-12-06'
  const d={week_start:date,question:{slug,text:question},responses:Array.from({length:6},(_,model_id)=>({
    model_id:String(model_id),week_start:date,status:'ok',entities:[
      {name:'JTBC 서울마라톤',rank:1,role:'answer'},{name:'대구마라톤',rank:2,role:'citation'}]}))}
  assert.deepEqual(project(d,date).rows[0],{seoul:null,daegu:null})
  assert.throws(()=>project(d,''))
  d.responses[0].status='error'
  assert.throws(()=>project(d,date))
  d.responses.pop()
  assert.throws(()=>project(d,date))
})
test('기록과 추천의 변화는 따로 집계',()=>{
 const last={pace:420,pause:4,week:weeks[0].date}
 const now={pace:420,pause:5}
 assert.deepEqual(change(last,now,weeks),{time:60,visibility:count(weeks.slice(-1),3).seen-count(weeks.slice(0,1),3).seen})
 assert.equal(change({...last,week:weeks.at(-1).date},now,weeks).visibility,null)
})
