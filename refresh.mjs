import {writeFile,rename} from 'node:fs/promises'
import {setTimeout as wait} from 'node:timers/promises'
import {project,slug,count} from './logic.mjs'

const key = process.env.GENRANK_API_KEY
if(!key) throw Error('GENRANK_API_KEY가 필요합니다.')
async function query(path) {
  const r = await fetch('https://www.genrank.com/api/v2/'+path,{
    headers:{Authorization:'Bearer '+key}, redirect:'error', signal:AbortSignal.timeout(30000)})
  if(!r.ok || r.headers.get('x-genrank-stale')) throw Error('GenRank 응답 확인 필요 '+r.status)
  return r.json()
}
const {runs} = await query('runs?language=ko')
const dates = [...new Set(runs.filter(r=>r.status==='completed' && r.scope==='national' &&
  /^\d{4}-\d\d-\d\d$/.test(r.week_start)).map(r=>r.week_start))].sort().slice(-4)
if(dates.length!==4 || dates.slice(1).some((d,i)=>Date.parse(d)-Date.parse(dates[i])!==604800000))
  throw Error('연속 4주가 필요합니다.')
const weeks=[]
for (const date of dates) {
  await wait(2200)
  const data=await query('questions/'+slug+'/results?language=ko&week='+date)
  weeks.push(project(data,date))
  console.log(date,count(weeks.slice(-1),3))
}
await writeFile('weeks.json.tmp',JSON.stringify(weeks,null,2)+'\n')
await rename('weeks.json.tmp','weeks.json')
console.log('4주 검증 완료', count(weeks,3))
