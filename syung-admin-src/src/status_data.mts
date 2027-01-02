// 관리 화면 '서버 상태'의 셈(그리기는 status.tsx): 응답 모양 · 켠 지 글자 · 사용량 막대 · 캐시 줄.
// 응답은 GET /api/admin/status(server/services/admin.py status) — 이 파일이 읽는 칸.

export interface ApiCall { key:string; label:string; used:number | null; limit:number; day:string | null }
export interface CacheItem { key:string; label:string; entries:number; ageSeconds:number | null }
export interface Problem { key:string; text:string }
// 한도를 모르는 바깥 API 하나: 오늘(한국 날짜) 끝난 호출 · 실패 수와 마지막 기록. 두 시각은 어제 이전일 수 있고, null 은 세기 시작한 뒤 한 번도 없음
export interface ApiService { key:string; label:string; configured:boolean; day:string; calls:number; failures:number; lastSuccessAt:string | null; lastFailureAt:string | null; lastFailureKind:string | null }
// services · servicesSince 는 옛 서버 응답에 없다
export interface StatusBody { checkedAt:string; startedAt:string; uptimeSeconds:number; calls:ApiCall[]; caches:CacheItem[]; problems:Problem[]; services?:ApiService[]; servicesSince?:string | null }

// ISO 시각 → 'HH:MM'(없으면 –)
export const clock = (iso:string | null | undefined):string => iso ? iso.slice(11, 16) : '–';

export function duration(seconds:number):string {
  const days = Math.floor(seconds / 86400), hours = Math.floor(seconds % 86400 / 3600), minutes = Math.floor(seconds % 3600 / 60);
  if (days) return `${days}일 ${hours}시간`;
  return hours ? `${hours}시간 ${minutes}분` : `${minutes}분`;
}

// 90% 넘으면 빨강, 70% 넘으면 노랑
export function level(share:number):string {
  if (share >= .9) return 'bad';
  return share >= .7 ? 'mid' : '';
}

// 같은 포털 한도를 나눠 쓰는 줄 — 아래 글에 덧붙인다
const SHARED:Record<string, string> = { gyeonggiArrival: '운행 기록과 같은 한도를 나눠 써요', gyeonggiSamples: '길찾기와 같은 한도를 나눠 써요' };

// 바깥 API 한 줄: 이름 · 쓴 수 / 한도 · 쓴 몫(0~1 · 장부를 못 읽으면 null) · 막대 색 · 덧붙이는 글
export interface CallLine { key:string; label:string; count:string; share:number | null; level:string; note:string }
export function callLine(call:ApiCall):CallLine {
  const share = call.used == null ? null : call.limit ? Math.min(1, call.used / call.limit) : 0;
  return {
    key: call.key, label: call.label,
    count: `${call.used == null ? '?' : call.used.toLocaleString('ko-KR')} / ${call.limit.toLocaleString('ko-KR')}`,
    share, level: level(share ?? 0),
    note: call.used == null ? '장부를 읽지 못했어요' : SHARED[call.key] ?? '',
  };
}
// 많이 쓴 차례(장부를 못 읽은 줄은 맨 위 — 먼저 봐야 한다)
export const callLines = (calls:ApiCall[]):CallLine[] => calls.map(callLine).sort((first, second) => (second.share ?? 2) - (first.share ?? 2));

// 마지막 실패의 종류(서버가 보내는 고정 코드) → 쉬운 말
const FAILURES:Record<string, string> = {
  timeout: '시간 넘김', network: '연결 안 됨', http_4xx: '요청이 거절됨(4xx)', http_5xx: '상대 서버 오류(5xx)',
  bad_response: '답을 읽을 수 없음', rejected: '오류 코드로 답함(키 · 한도 · 요청 값)',
};
// 걷기 길찾기는 길이 없는 자리도 4xx 로 답한다 — 장애라고 하지 않는다
const noRoute = (service:ApiService):boolean => service.key === 'osrm' && service.lastFailureKind === 'http_4xx';
function failureText(service:ApiService):string {
  if (noRoute(service)) return '4xx 응답(길이 없는 자리일 수도 있어요)';
  return service.lastFailureKind ? FAILURES[service.lastFailureKind] ?? '모르는 종류' : '';
}

// 오늘이면 'HH:MM', 다른 날이면 날짜까지(없으면 –)
const when = (iso:string | null, day:string):string => !iso || iso.startsWith(day) ? clock(iso) : `${iso.slice(0, 10)} ${clock(iso)}`;

// 지금 상태가 아니라 마지막 기록이다. 성공 · 실패가 같은 초면 앞뒤를 몰라 실패로 본다
function serviceState(service:ApiService):{ state:string; tone:string } {
  const { configured, lastSuccessAt, lastFailureAt } = service;
  if (!configured) return { state: '설정 안 됨', tone: '' };
  if (!lastSuccessAt && !lastFailureAt) return { state: '아직 부른 적 없음', tone: '' };
  if (lastFailureAt && (!lastSuccessAt || Date.parse(lastFailureAt) >= Date.parse(lastSuccessAt))) return { state: '마지막이 실패', tone: noRoute(service) ? 'mid' : 'bad' };
  return { state: '마지막이 성공', tone: 'good' };
}

// 한도 없는 바깥 API 한 줄: 이름 · 상태 · 오늘 호출 · 실패 · 마지막 성공 · 마지막 실패(없으면 상태 글)
export interface ServiceLine { label:string; state:string; tone:string; calls:string; failures:string; success:string; failure:string }
export function serviceLine(service:ApiService):ServiceLine {
  const { state, tone } = serviceState(service);
  const quiet = !service.configured || (!service.lastSuccessAt && !service.lastFailureAt);
  return {
    label: service.label, state, tone,
    calls: service.calls.toLocaleString('ko-KR'), failures: service.failures.toLocaleString('ko-KR'),
    success: service.lastSuccessAt ? when(service.lastSuccessAt, service.day) : '없음',
    failure: service.lastFailureAt ? `${when(service.lastFailureAt, service.day)} ${failureText(service)}`.trim() : quiet ? state : '없음',
  };
}

// 오늘 0시보다 뒤에 세기 시작했으면 그 시각을 알린다(아니면 빈 글). 오늘은 서버가 세는 날
export function sinceNote(body:StatusBody):string {
  const since = body.servicesSince, day = body.services?.[0]?.day;
  return since && day && Date.parse(since) > Date.parse(`${day}T00:00:00+09:00`) ? `오늘 수는 ${when(since, day)}부터 센 수예요.` : '';
}

// 캐시 한 줄: 무엇 · 담긴 수 · 받은 지
export const cacheRow = (item:CacheItem):[string, string, string] =>
  [item.label, item.entries.toLocaleString('ko-KR'), item.ageSeconds == null ? '–' : `${item.ageSeconds}초`];
