// 관리 화면 '디버깅'의 셈(그리기 · 기기 다루기는 admin/debug.tsx): 시각 글자 · 노선 이웃 · 보낼 묶음 · 센서 칸 · 탑승 중 글자 · 누름 ↔ 센서 표 · 올린 것 줄.
// 응답은 server/services/debug.py(recent · bus_route) — 이 파일이 읽는 칸. 글자는 옛 인라인 스크립트(admin/debug.html)가 만들던 것과 같다.

export interface Station { id:number; name:string; lat:number; lon:number }
export interface Tap { kind:string; t:number; station?:string | null }
export interface SensorEvent { kind:string; t:number }
// 판정 사건 그때의 탈 것 · 역(있을 때만 — syung recent() · 옛 기록은 없음)
export interface Judge { t:number; state:string | null; mode?:string; line?:string; routeName?:string; station?:string; vehicle?:string; train?:string; note?:string }   // note: 기다리는 단계 판정의 근거 한 줄(300자 안 · 있을 때만)
export interface Answer { t:number; answer:string | null }
// 지도 타고 가기 탑승(source "map")에만 source · origin · dest · device(익명 기기 id, 개발자 회원 기록이면 null) · judges · answers 가 붙는다(2026-11-26 syung PR #177)
export interface RideSummary {
  ride:string; mode:string; line:string | null; from:number; to:number; stops:number; gps:number; taps:Tap[];
  sensor?:SensorEvent[]; series?:[number, number][];
  source?:string; device?:string | null; judges?:Judge[]; answers?:Answer[]; origin?:string; dest?:string;   // origin · dest: 찾은 길의 출발 · 도착 이름(옛 기록은 없음)
  fakeGps?:boolean;   // 가짜 GPS 화면(?fakegps=1)에서 탄 것만 true — 실제 탑승 · 옛 기록은 칸 없음(syung server/services/debug.py recent())
  // 앱이 실은 폰 상태(syung PR #326 recent()): battery 처음 · 마지막 사건의 잔량(0~1) · thermal 가장 높은 발열 단계 · lowPower 한 번이라도 절전이면 true.
  // 그 값을 실은 사건이 없으면(웹 · 옛 기록) 칸 없음
  battery?:{ start:number; end:number }; thermal?:string; lowPower?:boolean;
  // 그 탑승에서 쓴 지도 모드 id(처음 쓴 차례 · 한 번씩 — syung debug.py recent() mapModes · 2026-12-14). 모드를 실은 사건이 없으면(웹 · 옛 기록) 칸 없음
  mapModes?:string[];
}
export interface Shot { at:number; type:string; bytes:number; note:string | null }
export interface Recent { day?:string; days?:string[]; rides?:RideSummary[]; shots?:Shot[] }
export interface BusRoute { id:string; name:string; start?:string | null; end?:string | null }
// 탑승 중 기기에 둔 기록(localStorage syung-debug-ride) — 지하철은 line · train · path, 버스는 route* · vehicle · stops
export interface Ride {
  id?:string; mode?:string; startedAt?:number; moving?:boolean;
  line?:string; train?:string; path?:number[];
  routeId?:string; routeName?:string; vehicle?:string; stops?:number;
}
// 보낼 사건 하나(서버 record_ride 가 받는 모양 — 이 화면이 넣는 칸)
export type RideEvent = Record<string, unknown> & { kind:string; ride?:string; t:number };

export const fmt = (time:number):string => new Date(time).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

// 탄 지 'M:SS'
export function elapsed(ms:number):string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// ---- 지하철 자료: edge_times.json 의 `${line}:${a}:${b}` → 노선마다 역 이웃 · 노선 차례(숫자 노선 먼저) ----
export function lineGraph(edgeKeys:string[]):{ neighbors:Map<string, number[]>; lines:string[] } {
  const neighbors = new Map<string, number[]>(), lines = new Set<string>();
  for (const key of edgeKeys) {
    const [line = '', from = '', to = ''] = key.split(':'); lines.add(line);
    for (const [here, there] of [[from, to], [to, from]] as const) {
      const near = `${line}:${here}`;
      if (!neighbors.has(near)) neighbors.set(near, []);
      if (!neighbors.get(near)!.includes(+there)) neighbors.get(near)!.push(+there);
    }
  }
  return { neighbors, lines: [...lines].sort((left, right) => (parseInt(left) || 99) - (parseInt(right) || 99) || left.localeCompare(right, 'ko')) };
}

export const lineStations = (stations:Map<number, Station>, neighbors:Map<string, number[]>, line:string):Station[] =>
  [...stations.values()].filter(station => neighbors.has(`${line}:${station.id}`)).sort((left, right) => left.name.localeCompare(right.name, 'ko'));

// 가까운 역(위도 · 경도 거리를 위도에 맞춰 줄인 제곱)
export function nearest(list:Station[], lat:number, lng:number):Station | undefined {
  const far = (station:Station) => (station.lat - lat) ** 2 + ((station.lon - lng) * Math.cos(lat * Math.PI / 180)) ** 2;
  return [...list].sort((left, right) => far(left) - far(right))[0];
}

// ---- 보내기 줄: 한 번에 500개 · 센서 묶음(약 3KB)은 40개까지 — 본문 1MB 상한 안에 ----
export function batchSize(queue:{ kind:string }[]):number {
  let size = 0, moves = 0;
  for (const event of queue) { if (size >= 500 || (event.kind === 'motion' && ++moves > 40)) break; size++ }
  return size;
}

// ---- 가속도 센서: 0.1초 칸 평균 → [칸 시각, 값 9개(없으면 null)] · 5초마다 한 사건에 140칸까지 ----
export interface MotionCell { slot:number; sum:number[]; n:number[] }
export const closeCell = (cell:MotionCell):(number | null)[] =>
  [cell.slot, ...cell.sum.map((total, index) => cell.n[index] ? Math.round(total / cell.n[index]! * 100) / 100 : null)];
export function motionChunks(bins:(number | null)[][], base:number):(number | null)[][] {
  const chunks = [];
  for (let index = 0; index < bins.length; index += 140) chunks.push(bins.slice(index, index + 140).flatMap(([slot, ...values]) => [(slot as number) - base, ...values]));
  return chunks;
}

// ---- 탑승 중 화면 글자(옛 render) ----
export interface RidingView {
  nextPick:number | null; what:string; where:string; phase:string; nextsHidden:boolean; nexts:{ id:number; name:string | undefined; pressed:boolean }[]; act:string;
}
export function ridingView(ride:Ride, stations:Map<number, Station>, neighbors:Map<string, number[]>, nextPick:number | null):RidingView {
  if (ride.mode === 'subway') {
    const path = ride.path!, at = path.at(-1)!, here = stations.get(at);
    const options = (neighbors.get(`${ride.line}:${at}`) || []).filter(id => id !== path.at(-2));   // 지나온 역 쪽은 빼고
    const pick = nextPick != null && options.includes(nextPick) ? nextPick : options[0] ?? null;
    const next = pick == null ? undefined : stations.get(pick);
    return {
      nextPick: pick,
      what: `${ride.line}${ride.train ? ` · ${ride.train}열차` : ''}`,
      where: ride.moving ? `→ ${next?.name || '?'}` : here?.name || '?',
      phase: ride.moving ? `${here?.name || ''} 출발함 · 역에 서면 누르세요` : '역에 서 있음 · 문 닫고 출발하면 누르세요',
      nextsHidden: !ride.moving || options.length < 2,
      nexts: options.map(id => ({ id, name: stations.get(id)?.name, pressed: id === pick })),
      act: ride.moving ? `${next?.name || '다음 역'} 도착` : '출발',
    };
  }
  return {
    nextPick, what: `${ride.routeName}번${ride.vehicle ? ` · ${ride.vehicle}` : ''}`, where: ride.moving ? '달리는 중' : '정류장에 섬',
    phase: `정류장 ${ride.stops || 0}곳 · GPS 는 5초마다 저절로`, nextsHidden: true, nexts: [], act: ride.moving ? '정류장 도착' : '출발',
  };
}

export const busLabel = (route:BusRoute):string => `${route.name}${route.start ? ` · ${route.start}→${route.end}` : ''}`;

// ---- 올린 것 ----
// 누른 도착 · 출발과 센서가 잡은 것(서버 ride_motion, 시험판)을 나란히: 누름마다 90초 안의 같은 종류 센서 사건 하나 → [역, 도착/출발, 누름, 센서, 차이]
export function compareRows(ride:RideSummary):string[][] {
  const used = new Set<number>(), rows:{ t:number; where:string; kind:string; tap:number | null; sensor:number | null }[] = [], sensor = ride.sensor || [];
  const sec = (value:number) => `${value > 0 ? '+' : ''}${value}초`;
  let stop = 0;
  for (const tap of ride.taps || []) {
    let best:number | null = null;
    sensor.forEach((event, index) => {
      if (!used.has(index) && event.kind === tap.kind && Math.abs(event.t - tap.t) <= 90000 && (best == null || Math.abs(event.t - tap.t) < Math.abs(sensor[best]!.t - tap.t))) best = index;
    });
    if (best != null) used.add(best);
    if (tap.kind === 'arrive') stop++;
    let where = tap.station || '';
    if (!tap.station && ride.mode === 'bus') where = tap.kind === 'depart' && !stop ? '처음' : `정류장 ${stop}`;
    rows.push({ t: tap.t, where, kind: tap.kind, tap: tap.t, sensor: best != null ? sensor[best]!.t : null });
  }
  sensor.forEach((event, index) => { if (!used.has(index)) rows.push({ t: event.t, where: '(센서만)', kind: event.kind, tap: null, sensor: event.t }) });
  rows.sort((left, right) => left.t - right.t);
  const missing = ride.series ? '못 잡음' : '—';
  return rows.map(row => [row.where, row.kind === 'arrive' ? '도착' : '출발', row.tap ? fmt(row.tap) : '—', row.sensor ? fmt(row.sensor) : missing,
    row.tap && row.sensor ? sec(Math.round((row.sensor - row.tap) / 1000)) : '']);
}

// 날짜 고르기 글자(맨 위 = 오늘)
export const dayLabel = (day:string, days:string[]):string => `${Number(day.slice(4, 6))}월 ${Number(day.slice(6))}일${day === days[0] ? ' (오늘)' : ''}`;
export const rideTitle = (ride:RideSummary):string => `${ride.mode === 'bus' ? '버스' : '지하철'} ${ride.line || ''}`;
export const rideLine = (ride:RideSummary):string => `${fmt(ride.from)}~${fmt(ride.to)} · 도착 ${ride.stops}번 · GPS ${ride.gps}점${ride.series ? ' · 센서 있음' : ''}`;
export const shotLine = (shot:Shot):string => `${new Date(shot.at).toLocaleString('ko-KR')} · ${shot.type} · ${Math.round(shot.bytes / 1024)}KB`;

// ---- 타고 가기(지도 기록) ----
export const mapRides = (rides:RideSummary[]):RideSummary[] => rides.filter(ride => ride.source === 'map');
// 기기 id 는 앞 6자만 보인다
export const deviceLabel = (device:string | null | undefined):string => device ? `기기 ${device.slice(0, 6)}` : '회원 기록';
const ANSWER_LABELS:Record<string, string> = { rode: '탔음', not_rode: '안 탔음' };   // 지도 웹 ride_card 의 정답 단추 글자
// 판정 글자 → 쉬운 뜻. 글자 모양은 syung web/ui/ride_along.mts judgeState(): `<단계>[:속사정]@<구간 번호>` · done · none
// 구간 번호는 0부터라 화면엔 +1. 모르는 글자는 null(표에 원래 글자 그대로)
const JUDGE_STEPS:Record<string, string> = { walk: '걷는 중', wait: '타는 곳에서 기다림', ride: '타는 중' };
const JUDGE_DETAILS:Record<string, string> = { missed: '차를 놓침(다음 차 기다림)', back: '탄 줄 알았다가 아님' };
type JudgeStep = 'walk' | 'wait' | 'ride';
interface JudgeParts { step:JudgeStep | 'done' | 'none'; detail?:'missed' | 'back'; leg?:number }
function judgeParts(state:string | null):JudgeParts | null {
  if (state === 'done' || state === 'none') return { step: state };
  const match = /^(walk|wait|ride)(?::(missed|back))?@(\d+)$/.exec(state || '');
  if (!match) return null;
  const [, stepName = 'walk', detail, leg = '0'] = match;
  return { step: stepName as JudgeStep, detail: detail as JudgeParts['detail'], leg: Number(leg) };
}
const legLabel = (leg:number):string => `${leg + 1}번째 구간`;
// 판정 뜻(구간 번호 뺀 것): 「타는 곳에서 기다림 · 차를 놓침(다음 차 기다림)」 · 「도착」 · 「길 없음」
function stepText(parts:JudgeParts):string {
  if (parts.step === 'done') return '도착';
  if (parts.step === 'none') return '길 없음';
  return [JUDGE_STEPS[parts.step], parts.detail && JUDGE_DETAILS[parts.detail]].filter(Boolean).join(' · ');
}
export function judgeLabel(state:string | null):string | null {
  const parts = judgeParts(state);
  if (!parts) return null;
  return parts.leg === undefined ? stepText(parts) : `${stepText(parts)} · ${legLabel(parts.leg)}`;
}
// 타고 가기 제목: 찾은 길 「출발 → 도착」, 칸이 없는 옛 기록은 옛 제목(「버스 240」)
export const alongTitle = (ride:RideSummary):string => ride.origin && ride.dest ? `${ride.origin} → ${ride.dest}` : rideTitle(ride);
// 가짜 GPS 탑승: true 일 때만(없거나 false 면 실제)
export const isFakeGps = (ride:RideSummary):boolean => ride.fakeGps === true;
// 폰 상태 한 줄: 「지도 모드 기본, 심시티 · 배터리 80% → 72% (-8%) · 발열 최고 높음 · 절전 켜짐」 — 있는 칸만(모두 없으면 '')
const THERMAL_LABELS:Record<string, string> = { nominal: '정상', fair: '조금', serious: '높음', critical: '매우 높음' };   // 낮은 것부터(syung debug.py THERMAL)
// 지도 모드 이름 — syung web/modes/*/index.mts 의 label(한국어) 그대로 · 모르는 id 는 id 를 그대로 보인다
const MAP_MODE_LABELS:Record<string, string> = {
  basic: '기본', simcity: '심시티', joseon: '조선', coaster: '롤러코스터', terran: '테란', zerg: '저그', protoss: '프로토스',
  retro: '레트로', greece: '그리스', netherlands: '네덜란드', paris: '파리', egypt: '이집트',
};
export const mapModeName = (id:string):string => Object.hasOwn(MAP_MODE_LABELS, id) ? MAP_MODE_LABELS[id]! : id;
const percent = (level:number):number => Math.round(level * 100);
export function phoneLine(ride:RideSummary):string {
  const { battery, thermal, lowPower, mapModes } = ride;
  const change = battery ? percent(battery.end) - percent(battery.start) : 0;
  return [
    mapModes?.length && `지도 모드 ${mapModes.map(mapModeName).join(', ')}`,
    battery && `배터리 ${percent(battery.start)}% → ${percent(battery.end)}% (${change > 0 ? '+' : ''}${change}%)`,
    thermal && `발열 최고 ${THERMAL_LABELS[thermal] || thermal}`,
    lowPower !== undefined && `절전 ${lowPower ? '켜짐' : '꺼짐'}`,
  ].filter(Boolean).join(' · ');
}
// 놓친 순간: note 끝이 「판정 missed」(syung web/lib/ride-along.mts waitNote() — outcome board | missed).
// 놓친 뒤 다음 차를 지켜볼 때도 state 는 wait:missed 라 state 만으로는 못 가른다
const missedMoment = (judge:Judge):boolean => /판정 missed$/.test(judge.note || '');
// 차량 번호: 놓친 순간 「놓친 차 N」 · 기다림(wait 계열) 「지켜보던 차 N」 · 그 밖 「차량 N」(지하철 열차는 늘 「N열차」)
function vehicleLabel(judge:Judge):string | undefined {
  if (!judge.vehicle) return undefined;
  if (missedMoment(judge)) return `놓친 차 ${judge.vehicle}`;
  if (judge.state?.startsWith('wait')) return `지켜보던 차 ${judge.vehicle}`;
  return `차량 ${judge.vehicle}`;
}
// 판정 그때의 노선 · 역 · 차량(있는 것만) — 한 줄에 들어가게 노선과 역은 붙여 「240번 성수역」 · 차량 「놓친 차 3317」 · 열차 「7123열차」
const judgeWhere = (judge:Judge):string[] => [
  [judge.routeName ? `${judge.routeName}번` : judge.line, judge.station].filter(Boolean).join(' '), vehicleLabel(judge), judge.train && `${judge.train}열차`,
].filter((part):part is string => Boolean(part));
// 판정 근거 한 줄을 짧게: 「도착 예정」→「도착」 · 「걸어갈 시간」→「걸어갈」 · 놓친 순간의 「판정 missed」 는 뜻(「차를 놓침」)과 겹쳐 뺀다
const shortNote = (note:string):string => note.replace(/도착 예정 /g, '도착 ').replace(/걸어갈 시간 /g, '걸어갈 ').replace(/( · )?판정 missed$/, '');
// 앞 줄에서 지난 시간: 「+2분 30초」 · 「+40초」 · 「+3분」(같은 시각 · 첫 줄은 '')
export function gapLabel(ms:number):string {
  const seconds = Math.round(ms / 1000);
  if (seconds <= 0) return '';
  const minutes = Math.floor(seconds / 60), rest = seconds % 60;
  return `+${[minutes && `${minutes}분`, rest && `${rest}초`].filter(Boolean).join(' ')}`;
}
// 타임라인 점 색: 판정 단계(walk · wait · ride · done · none) · 정답(answer) · 누름(tap) · 모르는 판정 글자(unknown)
export type AlongKind = JudgeParts['step'] | 'answer' | 'tap' | 'unknown';
// 판정 흐름 · 정답 · 도착/출발 누름을 시각 차례 타임라인으로 → 줄마다 { 시각, 앞 줄에서 지난 시간, 점 색(kind), 놓친 순간 · 되돌아옴(alert),
// 이 줄에서 구간이 바뀌면 그 구간 이름(leg), 뜻, 노선 · 역 · 차량, 원래 글자(판정을 뜻으로 바꿨을 때만), 짧게 줄인 근거(판정 note) }. 칸이 없는 옛 기록은 빈 목록
export interface AlongRow { time:string; gap:string; kind:AlongKind; alert:boolean; leg:string; text:string; where:string[]; raw:string; note:string }
interface RawRow extends Omit<AlongRow, 'time' | 'gap' | 'leg'> { t:number; legIndex?:number }
function judgeRow(judge:Judge):RawRow {
  const parts = judgeParts(judge.state);
  const base = { t: judge.t, where: judgeWhere(judge), note: shortNote(judge.note || '') };
  if (!parts) return { ...base, kind: 'unknown', alert: false, text: judge.state || '—', raw: '' };
  // 눈에 띄게: 놓친 순간 · 탄 줄 알았다가 아님(back). 기다림 글자는 짧게 — 놓친 순간 「차를 놓침」 · 그 뒤(wait:missed) 「다음 차 기다림 · 앞 차 놓친 뒤」
  const moment = missedMoment(judge);
  const waitText = moment ? '차를 놓침' : '다음 차 기다림 · 앞 차 놓친 뒤';
  const text = parts.step === 'wait' && (moment || parts.detail === 'missed') ? waitText : stepText(parts);
  return { ...base, kind: parts.step, alert: moment || parts.detail === 'back', legIndex: parts.leg, text, raw: judge.state || '' };
}
export function alongRows(ride:RideSummary):AlongRow[] {
  const rows:RawRow[] = [
    ...(ride.judges || []).map(judgeRow),
    ...(ride.answers || []).map(answer => ({ t: answer.t, kind: 'answer' as const, alert: false, text: `정답: ${(answer.answer && ANSWER_LABELS[answer.answer]) || answer.answer || '—'}`, where: [], raw: '', note: '' })),
    ...(ride.taps || []).map(tap => ({ t: tap.t, kind: 'tap' as const, alert: false, text: `${tap.kind === 'arrive' ? '도착' : '출발'} 누름`, where: tap.station ? [tap.station] : [], raw: '', note: '' })),
  ];
  rows.sort((left, right) => left.t - right.t);
  let lastLeg:number | undefined;
  return rows.map((row, index) => {
    const { t, legIndex, ...rest } = row;
    const changed = legIndex !== undefined && legIndex !== lastLeg;
    if (legIndex !== undefined) lastLeg = legIndex;
    const previous = rows[index - 1];
    return { ...rest, time: fmt(t), gap: previous ? gapLabel(t - previous.t) : '', leg: changed ? legLabel(legIndex) : '' };
  });
}
// 마지막으로 받은 시각(오늘이면 15초마다 다시 받는다 — admin/debug.tsx)
export const receivedLine = (at:number):string => `마지막으로 받은 시각 ${fmt(at)}`;
