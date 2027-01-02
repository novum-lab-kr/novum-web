// 관리 화면 '학습'의 셈(그리기는 learning.tsx): 숫자 글자 · 날짜 · 채점 · 노선 묶음 · 역 상태 · 오픈 기준 · 날짜별 수집 · 버스.
// 자료는 /admin/learning.json(슝 pipeline/build_learning_stats.py main) — 이 파일이 읽는 칸.

export const COLORS:Record<string, string> = { '1호선': '#0052A4', '2호선': '#00A84D', '3호선': '#EF7C1C', '4호선': '#00A5DE', '5호선': '#996CAC', '6호선': '#CD7C2F', '7호선': '#747F00', '8호선': '#E6186C', '9호선': '#BDB092', 'GTX-A': '#9A6292', '경강선': '#0054A6', '경의중앙선': '#77C4A3', '경춘선': '#178C72', '공항철도': '#0090D2', '김포골드라인': '#AD8605', '서해선': '#8FC31F', '수인분당선': '#F5A200', '신림선': '#6789CA', '신분당선': '#D4003B', '에버라인선': '#6FB245', '우이신설선': '#B7C452', '의정부선': '#FDA600', '인천1호선': '#7CA8D5', '인천2호선': '#ED8B00' };
const ORDER = Object.keys(COLORS);
export const byLineOrder = (left:string, right:string):number => ORDER.indexOf(left) - ORDER.indexOf(right);
export const lineColor = (line:string):string => COLORS[line] || '#888';
// 속도 구간을 몇 번 재야 값을 믿나
export const ENOUGH = 2000, SOME = 300;
// 역 머무는 시간을 따로 배우려면 몇 번 재야 하나
export const MIN_STOPS = 30;

// ---- learning.json(이 화면이 읽는 칸) ----
export interface FeedDay { records?:number; sightings?:number; event?:number; trains?:number }
export interface Day { date:string; samples?:FeedDay; position?:FeedDay }
export interface Scored { n?:number; all?:number | null; mean?:number | null; p90?:number | null; means?:Record<string, number>; [kind:string]:unknown }
export interface History { date:string; result?:string; candidate?:Scored; current?:Scored }
export interface LineValues { pace?:number | null; rushPace?:number | null; zone?:number | null; approach?:number | null; stops?:Record<string, number> }
export interface Latest {
  lines?:Record<string, LineValues>; default?:LineValues; n?:Record<string, { pace?:number }>;
  stations?:Record<string, (number | string)[]>; stands?:Record<string, Record<string, [number, number | null, number?]>>; names?:Record<string, string>;
}
export interface Gap { n?:number; meanAbs?:number }
export interface BusScore { date:string; trainedRoutes?:number; results:Record<string, Record<string, Gap>> }
export interface BusRoute { name:string; color?:string; type?:string; calls:number; buses:number; days:number }
export interface BusDay { date:string; rows:number; calls:number; buses:number; routes:number }
export interface Bus { days?:BusDay[]; routes?:BusRoute[]; pace?:{ days?:number; routes?:{ name:string; color?:string; hours:number }[] }; scores?:BusScore[] }
export interface Stat { signedMedian?:number; absMedian?:number; p90?:number }
export interface ReplayWindow { line:string; window:string; trains?:number; events?:number; arrive?:Stat; depart?:Stat; stalls?:{ n?:number; perTrainHour?:number }; coverage?:number | null }
export interface Replay { days?:{ day:string; windows:ReplayWindow[] }[]; criteria?:{ absMedian:number; p90:number; bias:number; stalls:number } }
export interface Learning { generatedAt?:string; days?:Day[]; history?:History[]; latest?:Latest; replay?:Replay; bus?:Bus }

// ---- 글자 ----
export function fmt(count:number):string {
  if (count >= 1e8) return `${(count / 1e8).toFixed(1)}억`;
  if (count >= 1e6) return `${Math.round(count / 1e4).toLocaleString('ko-KR')}만`;
  return count >= 1e4 ? `${(count / 1e4).toFixed(1)}만` : Math.round(count).toLocaleString('ko-KR');
}
export const sightings = (day:Day):number => (day.samples?.sightings || 0) + (day.position?.sightings || 0);
export const events = (day:Day):number => (day.samples?.event || 0) + (day.position?.event || 0);
export const addDay = (date:string, count:number):string => { const time = new Date(`${date}T00:00:00Z`); time.setUTCDate(time.getUTCDate() + count); return time.toISOString().slice(0, 10) };
export const pct = (pace:number):number => Math.round((pace - 1) * 100);
export const r1 = (value:number | null | undefined):number | null => value == null ? null : Math.round(value * 10) / 10;

// ---- 날마다 채점(그래프 · 큰 숫자) — 밤 R 의 채점은 R − 1 날 열차를 매기므로 그 날 아래에 ----
export interface Score { day:string; cand:number; cur:number | null; n?:number; result?:string; kinds:Scored }
export const scores = (history:History[]):Score[] => history.filter(item => item.candidate?.mean != null)
  .map(item => ({ day: addDay(item.date, -1), cand: r1(item.candidate!.mean)!, cur: r1(item.current?.mean), n: item.candidate!.n, result: item.result, kinds: item.candidate! }));

// 마지막 채점의 제목 · 같은 날 쓰던 값과 견준 글자
export function scoreTitle(last:Score):string {
  return `예측 오차 평균 ${last.cand.toFixed(1)}초`;
}
export function scoreDelta(last:Score):string {
  if (last.cur == null) return '첫 채점';
  const diff = Number((last.cand - last.cur).toFixed(1));
  if (last.result === 'kept current') return `쓰던 값(${last.cur}초)이 더 나아 그대로 씀`;
  if (diff < 0) return `같은 날 쓰던 값(${last.cur}초)보다 ${-diff}초 줄음`;
  return diff > 0 ? `쓰던 값(${last.cur}초)과 거의 같음` : `같은 날 쓰던 값도 ${last.cur}초`;
}
export const seconds = (value:number | null | undefined):string => value == null ? '–' : `${r1(value)}초`;
// 쓰던 값→새 값
export function change(before:number | null | undefined, after:number | null | undefined):string {
  if (after == null) return '–';
  return before == null ? seconds(after) : `${r1(before)}→${seconds(after)}`;
}
// 채점표 한 줄: 건수 · 사건 종류별(가운데값) · 전체 가운데값 · 평균
export const KINDS = [['도착→출발', '역에 서 있는 시간'], ['출발→다음 도착', '출발→다음 역 도착'], ['도착→다음 도착', '도착→다음 역 도착']] as const;
export interface ScoreRow { day:string; count:string; cells:string[]; mean:string }
export const scoreRows = (history:History[]):ScoreRow[] => history.filter(item => item.candidate?.all != null).map(item => {
  const candidate = item.candidate!, current = item.current ?? {};
  return { day: addDay(item.date, -1), count: (candidate.n ?? 0).toLocaleString('ko-KR'), mean: change(current.mean, candidate.mean),
    cells: [...KINDS.map(([kind]) => kind), 'all'].map(field => change(current[field] as number | undefined, candidate[field] as number | undefined)) };
}).reverse();

// ---- 날짜별 수집(최근 날 먼저) ----
const RESULTS:Record<string, string> = { published: '반영', 'kept current': '유지', backfill: '나중에 계산' };
export interface CollectRow { day:string; arrivals:string; positions:string; moves:string; used:string; score:string; result:string }
export function collectRows(days:Day[], history:History[]):CollectRow[] {
  const byDay = new Map(history.filter(item => item.candidate?.all != null).map(item => [addDay(item.date, -1), item]));
  const count = (value:number | undefined) => (value ?? 0).toLocaleString('ko-KR');
  return [...days].reverse().map(day => {
    const item = byDay.get(day.date), field = item?.candidate?.mean != null ? 'mean' : 'all';   // 평균은 2026-10-08 채점부터 있다
    return { day: day.date, arrivals: count(day.samples?.records), positions: count(day.position?.records), moves: count(sightings(day)), used: count(events(day)),
      score: item ? `${change(item.current?.[field], item.candidate?.[field])}${field === 'all' ? ' (중앙값)' : ''}` : '–', result: RESULTS[item?.result ?? ''] ?? '' };
  });
}

// ---- 노선별 학습 상태: 속도 구간 수로 세 묶음 ----
export function lineTiers(latest:Latest, history:History[]):{ name:string; cls:string; hint:string; lines:{ line:string; values:LineValues; count:number }[] }[] {
  const lines = latest.lines || {}, counts = latest.n || ([...history].reverse().find(item => (item as History & { n?:unknown }).n) as History & { n?:Latest['n'] } | undefined)?.n || {};
  const all = [...new Set([...Object.keys(lines), ...Object.keys(counts)])].sort(byLineOrder);
  const tier = (line:string) => { const count = counts[line]?.pace || 0; if (count >= ENOUGH) return 0; return count >= SOME ? 1 : 2 };
  const meta = [['충분히 배움', 'good', '배운 값을 씀'], ['배우는 중', 'warn', '며칠 더 모으면 정확해짐'], ['모으는 중', 'sub', '아직 대부분 기본값']] as const;
  return meta.map(([name, cls, hint], index) => ({ name, cls, hint,
    lines: all.filter(line => tier(line) === index).map(line => ({ line, values: lines[line] || {}, count: counts[line]?.pace || 0 })) }));
}

// ---- 역별 머무는 시간: 상태 칸 ----
export interface StopRow { name:string; times:number; sec:number | null; runs:number; own:boolean; use:number; base:number; status:[string, string] }
export function stopRows(latest:Latest, line:string):{ rows:StopRow[]; summary:string } {
  const values = latest.lines?.[line] || {}, fallback = latest.default || {}, base = (values.zone ?? fallback.zone)!, own = values.stops || {}, got = latest.stands?.[line] || {}, names = latest.names || {};
  const rows = (latest.stations?.[line] || []).map(id => {
    const [times, sec, runs = 0] = got[id as string] || [0, null, 0], timed = times >= MIN_STOPS, count = timed ? times : runs, mine = own[id as string];
    let status:[string, string];
    if (mine != null) status = timed ? ['good', '따로 배움'] : ['good', '도착으로 추정'];
    else status = timed || runs >= MIN_STOPS ? ['', '평균과 비슷'] : ['sub', `모으는 중 ${count}/${MIN_STOPS}`];
    return { name: names[id as string] || `역 ${id}`, times, sec, runs, own: mine != null, use: mine ?? base, base, status };
  });
  const count = (text:string) => rows.filter(row => row.status[1].startsWith(text)).length, guessed = count('도착으로 추정');
  return { rows, summary: `${rows.length}개 역: 따로 배움 ${count('따로 배움')}${guessed ? `, 도착으로 추정 ${guessed}` : ''}, 평균과 비슷 ${count('평균과 비슷')}, 모으는 중 ${count('모으는 중')}. 노선 평균 ${base}초${values.zone == null ? '(기본값)' : ''}` };
}
// 처음 여는 노선: 잰 역이 가장 많은 노선(같으면 앞 노선)
export function firstStopLine(latest:Latest, lines:string[]):string {
  const timed = (line:string) => Object.values(latest.stands?.[line] || {}).filter(([times]) => times >= MIN_STOPS).length;
  return lines.reduce((best, line) => timed(line) > timed(best) ? line : best);
}

// ---- 오픈 기준(화면 다시 그리기 점수) ----
export const CRITERIA = { absMedian: 15, p90: 30, bias: 10, stalls: 0 };
// 값이 없는 칸은 통과가 아니다(NaN 비교는 늘 거짓)
const within = (value:number | undefined, limit:number):boolean => Math.abs(value as number) <= limit;
export const passed = (win:ReplayWindow, criteria:typeof CRITERIA):boolean => [win.arrive, win.depart].every(stat =>
  within(stat?.signedMedian, criteria.bias) && within(stat?.absMedian, criteria.absMedian) && within(stat?.p90, criteria.p90)) && within(win.stalls?.n, criteria.stalls);
export const openPass = (windows:ReplayWindow[], criteria:typeof CRITERIA):number => windows.filter(win => passed(win, criteria)).length;

// 판정 표 한 줄: 못 미친 줄 먼저 · 칸마다 글자와 기준을 넘었는지
export interface Judged { text:string; over:boolean }
export interface VerdictRow { name:string; passed:boolean; trains:string; cells:{ bias:Judged; middle:Judged; tail:Judged }[]; stalls:Judged; matched:string }
export function verdictRows(windows:ReplayWindow[], criteria:typeof CRITERIA):VerdictRow[] {
  const judge = (value:number | undefined, limit:number, text:string):Judged => value == null ? { text: '–', over: false } : { text, over: !within(value, limit) };
  return windows.map(win => ({ name: `${win.line} ${win.window}`, passed: passed(win, criteria), trains: `${win.trains ?? '–'}`,
    cells: [win.arrive, win.depart].map(stat => ({ bias: judge(stat?.signedMedian, criteria.bias, `${(stat?.signedMedian ?? 0) > 0 ? '+' : ''}${stat?.signedMedian}초`),
      middle: judge(stat?.absMedian, criteria.absMedian, `${stat?.absMedian}`), tail: judge(stat?.p90, criteria.p90, `${stat?.p90}초`) })),
    stalls: judge(win.stalls?.n, criteria.stalls, `${win.stalls?.n}`), matched: win.coverage == null ? '–' : `${Math.round(win.coverage * 100)}%` }))
    .sort((left, right) => Number(left.passed) - Number(right.passed));
}
// 'YYYYMMDD' → 'YYYY-MM-DD'
export const dashed = (day:string):string => `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}`;

// ---- 버스 ----
export const BUS_TYPES:Record<string, string> = { trunk: '간선', branch: '지선', circular: '순환', express: '광역', night: '심야' };
export const BUS_DAYS = 7;
// 어디까지 왔나: 1 모으기 · 2 구간마다 배우기 · 3 날마다 채점
export function busStep(bus:Bus | undefined):number {
  if (bus?.scores?.some(item => item.results?.pace)) return 3;
  return bus?.pace?.routes?.length ? 2 : 1;
}
// 오차로 보여 줄 날: 지도 볼 때(30초마다) 거리가 1,000초 넘게 매겨진 마지막 날
export const busShown = (list:BusScore[]):BusScore | undefined => list.findLast(item => (item.results.pace?.gap30?.n ?? 0) >= 1000);
export const meters = (gap:Gap | undefined):string => gap?.meanAbs == null || !gap.n ? '–' : `${gap.meanAbs}m`;
