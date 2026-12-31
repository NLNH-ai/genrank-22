import weeks from './weeks.json'
import {pad,clock,gapText,race,count,change,SEOUL,DAEGU} from './logic.mjs'
const $=id=>document.getElementById(id)
const set=(id,v)=>$(id).textContent=v
const key='genrank22.v1'
let depth=3, records=[], alertTimer
const now=()=>({pace:Number($('pace').value),pause:Number($('pause').value),week:weeks.at(-1).date})
const monthDay=d=>d.slice(5).replace('-','/')
const fmt=p=>Math.floor(p/60)+'분 '+pad(p%60)+'초'
function notice(s){
  clearTimeout(alertTimer)
  set('toast',s)
  alertTimer=setTimeout(()=>set('toast',''),3400)
}
function valid(r){
  try{return !!race(r.pace,r.pause)&&/^\d{4}-\d{2}-\d{2}$/.test(r.week)&&Number.isFinite(r.stamp)&&!isNaN(new Date(r.stamp))}catch{return false}
}
try{records=JSON.parse(localStorage.getItem(key)||'[]').filter(valid).slice(0,30)}catch{notice('저장한 기록을 읽을 수 없어요.')}
function persist(next){
  try{localStorage.setItem(key,JSON.stringify(next));records=next;set('logN',next.length);return true}
  catch{notice('브라우저의 저장 권한과 남은 공간을 확인하세요.');return false}
}
function draw(){
  const {pace,pause}=now(), r=race(pace,pause)
  set('pv',fmt(pace));set('sv',pause+'분')
  for (const i of [$('pace'),$('pause')]){
    i.style.setProperty('--fill',100*(i.value-i.min)/(i.max-i.min)+'%')
    i.setAttribute('aria-valuetext',i.id==='pace'?fmt(pace):pause+'분')
    i.previousElementSibling.disabled=i.value===i.min
    i.nextElementSibling.disabled=i.value===i.max
  }
  $('drink').disabled=pause>=30
  $('clock').innerHTML=[...clock(r.time)].map(c=>c===':'?'<em>:</em>':'<span>'+c+'</span>').join('')
  set('story',r.seoul<0?'서울에서 '+gapText(r.seoul).replace(' 초과',' 늦었어요'):'서울 기준 '+gapText(r.seoul))
  for(const [city,limit] of [['seoul',SEOUL],['daegu',DAEGU]]){
    set(city,gapText(r[city]))
    const card=$(city).parentElement
    card.classList.toggle('late',r[city]<0)
    card.style.setProperty('--cut',limit/252+'%')
    card.querySelector('i').style.width=Math.min(100,r.time/252)+'%'
  }
  analysis()
}
function analysis(){
  const group=weeks.filter(v=>!$('week').value||v.date===$('week').value)
  const {pace,pause}=now()
  const c=count(group,depth), r=race(pace,pause)
  const range=group.length===1?group[0].date+' 주':group[0].date+' ~ '+monthDay(group.at(-1).date)+' 주'
  set('context',range+' · '+c.n+'개 답변 중 서울마라톤을 첫 번째로 추천한 '+c.first+'개를 비교했어요.')
  for(const b of $('depth').children)b.setAttribute('aria-pressed',String(Number(b.value)===depth))
  set('stat','대구가 보이는 답변 '+c.seen+' / '+c.first)
  const diff=r.seoul<0&&r.daegu>=0
  const matches=r.seoul>=0?c.first:diff?c.seen:0
  set('matchTitle','서울·대구 중 제한시간에 맞는 대회가 보이는 답변')
  set('matched',matches+' / '+c.first)
  $('jump').classList.toggle('accent',diff)
  set('jump',diff?'대구는 시간 안에 들어요. AI 추천 몇 번째에 있을까요? ↓':'AI 추천을 세 개만 읽으면 어떤 대회를 놓칠까요? ↓')
  const reason=diff?'지금 기록이라면 대구에서 '+gapText(r.daegu)+'가 있어요.':r.seoul>=0?'지금 기록은 두 대회 모두 제한시간 안에 들어요.':'지금 기록은 두 대회 모두 제한시간을 넘어요.'
  const extra=count(group,3).hidden
  const next=count(group,4).seen-c.seen
  const explanation=depth===3&&next>0?'네 번째까지 읽으면 대구가 '+next+'개 답변에서 더 보여요.':c.hidden?'끝까지 읽으면 대구를 '+c.hidden+'개 답변에서 더 찾을 수 있어요.':extra?'처음 세 개에서 놓쳤던 대구 추천 '+extra+'건이 모두 보여요.':'대구 추천이 모두 보여요.'
  set('discovery',reason+' '+explanation+' '+c.absent+'개에는 대구가 없어요.')
  set('reveal',depth===Infinity?'처음 세 개만 보기':'끝까지 펼쳐 보기 ↓')
  $('matrix').innerHTML=group.map(v=>'<div class="weekrow"><b>'+monthDay(v.date)+'</b>'+v.rows.map((row,i)=>{
    const n=row.daegu,skip=row.seoul!==1,found=!skip&&n&&n<=depth
    const type=skip||!n?'':found?(n>3?'deep':'hit'):'hidden'
    const title='답변 '+(i+1)+' · '+(skip?'서울 첫 추천 아님':!n?'대구 없음':found?'대구 '+n+'번째':'더 읽으면 등장')
    return '<i class="'+type+'" aria-label="'+title+'" title="'+title+'">'+(skip?'×':!n?'–':found?n:'···')+'</i>'
  }).join('')+'</div>').join('')
}
$('week').add(new Option('최근 4주 전체',''))
for(const v of [...weeks].reverse()){
  $('week').add(new Option(v.date+' 주',v.date))
  const a=count([v],3)
  $('report').insertRow().innerHTML=[monthDay(v.date),a.n,a.first,a.seen,a.both].map(x=>'<td>'+x+'</td>').join('')
}
$('week').onchange=analysis
$('jump').onclick=()=>{depth=3;$('week').value='';analysis();$('data').scrollIntoView({block:'start'})}
for(const n of [1,2,3,4,5,Infinity]){
  const b=document.createElement('button')
  b.value=n;b.textContent=n===Infinity?'전체':n+'개'
  b.onclick=()=>{depth=n;analysis()}
  $('depth').append(b)
}
$('reveal').onclick=()=>{depth=depth===Infinity?3:Infinity;analysis()}
function load(pace,pause){
  $('pace').value=pace;$('pause').value=pause;draw()
}
$('pace').oninput=$('pause').oninput=draw
for(const b of document.querySelectorAll('[data-step]'))b.onclick=()=>{
  b.parentNode.querySelector('input').stepUp(Number(b.dataset.step));draw()
}
$('drink').onclick=()=>{load(now().pace,now().pause+1)}
$('reset').onclick=()=>{depth=3;$('week').value='';load(420,4)}
function comparison(old){
  const diff=change(old,now(),weeks)
  const movement=diff.time===0?'같은 시간':clock(diff.time)+(diff.time>0?' 더 걸림':' 단축')
  const visibility=diff.visibility===null?(old.week===now().week?'같은 조사 주차':'지난 조사 범위 밖'):('첫 세 개에서 대구를 본 답변 '+(diff.visibility>0?'+':'')+diff.visibility+'건')
  return '현재 예상 기록 · '+movement+' / 추천 변화 · '+visibility
}
function renderLog(){
  const root=$('historyList')
  root.replaceChildren()
  if(!records.length)root.textContent='페이스를 맞추고 기록을 저장해 보세요.'
  for (const [i,r] of records.entries()){
    const div=document.createElement('div')
    div.className='entry'
    div.innerHTML='<strong>'+new Date(r.stamp).toLocaleDateString('ko-KR')+'　'+clock(race(r.pace,r.pause).time)+'</strong><p>'+fmt(r.pace)+'/km · 정지 '+r.pause+'분 · '+monthDay(r.week)+' 주 기준</p><p>'+comparison(r)+'</p><button class="dark">불러오기</button><button>삭제</button>'
    const [use,del]=div.querySelectorAll('button')
    use.onclick=()=>{load(r.pace,r.pause);$('history').close()}
    del.onclick=()=>{if(confirm('이 기록을 삭제할까요?')&&persist(records.filter((_,j)=>i!==j)))renderLog()}
    root.append(div)
  }
}
$('save').onclick=()=>{
  const r={...now(),stamp:Date.now()}
  if(records[0]&&['pace','pause','week'].every(k=>r[k]===records[0][k]))return notice('이미 저장한 기록이에요.')
  if(persist([r,...records].slice(0,30)))notice('이 기기의 내 기록에 저장했어요.')
}
$('log').onclick=()=>{renderLog();$('history').showModal()}
$('close').onclick=()=>$('history').close()
$('bib').onclick=async()=>{
  await document.fonts.ready
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  c.width=1080;c.height=1080
  const ink='#102243',lime='#e5ff39'
  function rect(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
  function line(s,y,size,color=ink,font='900 '+size+'px "Noto Sans KR Variable", sans-serif'){
    ctx.fillStyle=color;ctx.font=font;ctx.textAlign='center';ctx.fillText(s,540,y,980)
  }
  const {pace,pause,week}=now(),r=race(pace,pause),a=count(weeks,3)
  rect(0,0,1080,1080,ink);rect(40,170,1000,720,'#a3d8ff')
  line('22초 늦었습니다     /     42.195 km',112,54,lime)
  line('예상 기록     ·     '+fmt(pace)+'/km     +     정지 '+pause+'분',275,38)
  line(clock(r.time),550,230,ink,'230px Anton, sans-serif')
  line('서울 5시간     '+gapText(r.seoul),690,58)
  line('대구 6시간     '+gapText(r.daegu),790,58)
  for(let i=0;i<50;i++)rect(40+i*20,850+(i%2)*20,20,20,ink)
  line('첫 세 개만 읽으면 대구 추천 '+a.hidden+'건을 놓쳐요',966,44,lime)
  line('출처 GenRank.com  ·  '+week+' 주까지 4주  ·  서울 첫 추천 '+a.first+'건 기준',1030,27,'white')
  const link=document.createElement('a')
  link.download='22seconds-'+clock(r.time).replaceAll(':','')+'.png';link.href=c.toDataURL();link.click()
}
set('logN',records.length)
draw()
