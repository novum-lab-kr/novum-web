// 관리 화면이 같이 쓰는 시각 글자(한국 시각). 초 = 유닉스 초 · ISO = '2027-01-02T22:40:12+09:00'
const PARTS = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
function parts(ms:number):{ day:string; clock:string } {
  const found = Object.fromEntries(PARTS.formatToParts(new Date(ms)).map(part => [part.type, part.value]));
  return { day: `${found.year}-${found.month}-${found.day}`, clock: `${found.hour}:${found.minute}` };
}

// 'YYYY-MM-DD' → '1월 2일' · 올해가 아니면 '2026년 12월 31일'
export function dayLabel(day:string, thisYear = day.slice(0, 4)):string {
  const [year, month, date] = day.split('-');
  return `${year === thisYear ? '' : `${year}년 `}${Number(month)}월 ${Number(date)}일`;
}

// 초 → '오늘 22:14' · '1월 1일 20:18' · 없으면 빈 글자. 해가 바뀌어도 열 달 안이면 연도를 안 적는다
const RECENT = 300 * 86400000;
export function moment(seconds:number | null | undefined, now = Date.now()):string {
  if (seconds == null) return '';
  const at = parts(seconds * 1000), today = parts(now).day;
  return `${at.day === today ? '오늘' : dayLabel(at.day, now - seconds * 1000 < RECENT ? undefined : today.slice(0, 4))} ${at.clock}`;
}

// 밀리초 → '1월 2일 22:40'(사이드바의 지금 시각)
export function dateTime(ms:number):string {
  const at = parts(ms);
  return `${dayLabel(at.day)} ${at.clock}`;
}

// ISO → 같은 모양(다른 날이면 날짜까지)
export const isoMoment = (iso:string | null | undefined, now = Date.now()):string => iso ? moment(Date.parse(iso) / 1000, now).replace(/^오늘 /, '') : '';
