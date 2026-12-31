export const slug = 'sports-best-general-5'
export const question = '국내 마라톤 대회 중에 유명한 거 뭐 있어?'
export const SEOUL = 18000, DAEGU = 21600

export function race(pace, pause) {
  if (!Number.isInteger(pace) || pace < 180 || pace > 600 ||
      !Number.isInteger(pause) || pause < 0 || pause > 30) throw Error('기록 범위 오류')
  // In milliseconds, including fractional seconds at each finish.
  const ms = pace * 42195 + pause * 60000
  const gap = limit => (limit * 1000 - ms) / 1000
  return {time: ms / 1000, seoul: gap(SEOUL), daegu: gap(DAEGU)}
}

export const pad = x => String(x).padStart(2,'0')
export function clock(s) {
  const n = Math.round(Math.abs(s))
  return [Math.floor(n/3600), Math.floor(n/60)%60, n%60].map(pad).join(':')
}
export function gapText(n) {
  if (n === 0) return '제한시간과 같음'
  const s = Math.round(Math.abs(n))
  return (s < 1 ? '1초 미만' : (s >= 60 ? Math.floor(s/60)+'분 ' : '') + (s%60 ? s%60+'초' : '')) + (n < 0 ? ' 초과' : ' 여유')
}
export function project(data, date) {
  if (data.question?.slug !== slug || data.question.text !== question ||
      data.week_start !== date || data.responses?.length !== 6 ||
      new Set(data.responses.map(r=>r.model_id)).size !== 6) throw Error('질문 또는 주차 검증 실패')
  const rows = data.responses.map(r=>{
    const items = r.entities?.filter(e=>e.role==='answer') || []
    if (!r.model_id || r.status !== 'ok' || r.week_start !== date || !items.length ||
        items.some(e=>!Number.isInteger(e.rank)||e.rank<1)||!items.some(e=>e.rank===1))
      throw Error('정상 순위 데이터가 필요합니다')
    const rank = name => items.find(e=>e.name===name)?.rank ?? null
    return {seoul:rank('서울마라톤'),daegu:rank('대구마라톤')}
  })
  return {date,rows}
}
export function count(weeks, depth) {
  const rows = weeks.flatMap(w=>w.rows)
  const first = rows.filter(r=>r.seoul===1)
  const both = first.filter(r=>r.daegu!==null)
  const seen = both.filter(r=>r.daegu<=depth)
  return {n:rows.length,first:first.length,both:both.length,seen:seen.length,
    hidden:both.length-seen.length,absent:first.length-both.length}
}
export function change(last, now, weeks) {
  const old = weeks.find(w=>w.date===last.week)
  const cutoff = r => race(r.pace,r.pause).time
  return {time:cutoff(now)-cutoff(last),
    visibility:old && old.date!==weeks.at(-1).date ? count(weeks.slice(-1),3).seen-count([old],3).seen : null}
}
