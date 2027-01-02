// 관리 화면 '버그 신고'의 셈(그리기는 admin/bug_reports.tsx): 응답 모양 · 날짜 글자 · 쪽 · 앱 정보 · 상세 칸 · 사건 표 줄.
// 응답은 슝 server/services/bug_reports.py(recent · open · delete) — 이 파일이 읽는 칸.
// 목록 줄은 받을 때 만든 요약(글 앞 80자 · 사건 수)이고, 좌표 · 기록 본문은 상세(열 때 서버가 관리 기록에 남긴다)에만 있다.
import { mapModeName } from './debug_data.mts';
import { dayLabel, moment } from './time.mts';

// 앱이 실어 보낸 판 · 기기(칸마다 40자 · 없는 칸은 빠진다)
export interface ReportApp { version?:string; build?:string; os?:string; osVersion?:string; model?:string; lang?:string; mapMode?:string }
export interface ReportRow {
  id:string; at:number; text:string; app:ReportApp; events:number;   // at: 서버가 받은 때(유닉스 초)
  memberId:number | null; location:boolean; privacyVersion:string;
  seenAt?:number | null; seenBy?:string | null;   // 처음 본 때 · 사람. 안 봤으면 null(모든 날짜) 이거나 칸이 없다(날짜별)
}
export interface ReportSummary { total:number; unseen:number; daily:{ day:string; count:number }[]; versions:{ version:string | null; count:number }[] }
export interface ReportPage { day:string; days:string[]; total:number; page:number; pageSize:number; reports:ReportRow[] }
// 사건 하나: t 는 폰 시각(ms) · k 는 종류 · n 은 1초 안에 되풀이된 수 · lat · lng · acc 는 위치를 같이 보냈을 때 타고 가기 · 위치 사건에만
export interface ReportEvent {
  t:number; k:string; n?:number; lat?:number; lng?:number; acc?:number;
  state?:string; name?:string; op?:string; id?:string; where?:string; ms?:number; src?:string; msg?:string; stack?:string;
  phase?:string; line?:string; station?:string; path?:string; status?:number;
}
export interface ReportDetail {
  id:string; at:number; memberId:number | null; text:string; privacyVersion:string;
  location:boolean; locationTermsVersion?:string; app:ReportApp; log:ReportEvent[];
}

const KINDS:Record<string, string> = { app: '앱', screen: '화면', tap: '누름', nav: '이동', stall: '멈춤', error: '오류', ride: '타고 가기',
  gps: '위치', mem: '메모리 경고', net: '네트워크', mode: '지도 모드' };
const APP_STATES:Record<string, string> = { start: '켬', fg: '앞으로', bg: '뒤로' };
const SCREEN_OPS:Record<string, string> = { open: '열림', close: '닫힘' };
const NAV_OPS:Record<string, string> = { back: '뒤로', forward: '앞으로' };

// 'YYYYMMDD' → '1월 2일' · 올해가 아니면 해까지(모양이 다르면 그대로)
export const dayText = (day:string, thisYear?:string):string => /^\d{8}$/.test(day) ? dayLabel(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}`, thisYear) : day;

// 쪽 글자 · 이전 · 다음을 누를 수 있나
export function pageInfo(body:Pick<ReportPage, 'total' | 'page' | 'pageSize'>):{ text:string; prev:boolean; next:boolean } {
  const last = Math.max(1, Math.ceil(body.total / body.pageSize));
  return { text: `${body.total.toLocaleString('ko-KR')}건 · ${body.page} / ${last}쪽`, prev: body.page > 1, next: body.page < last };
}

// 회원 칸: 로그인하고 보냈으면 회원번호 · 아니면 '로그인 안 함'
export const memberText = (memberId:number | null):string => memberId == null ? '로그인 안 함' : `${memberId}번`;

const OS_NAMES:Record<string, string> = { ios: 'iOS', android: 'Android' };
const LANGS:Record<string, string> = { ko: '한국어', en: '영어', ja: '일본어', zh: '중국어' };
const listed = (parts:(string | undefined)[]):string => parts.filter(Boolean).join(', ');
const mapName = (mode:string | undefined):string => mode ? `${mapModeName(mode)} 지도` : '';

// 목록 둘째 줄: '안 봄, 오늘 21:52, iOS 1.4.0, 조선 지도'
export const rowNote = (row:ReportRow, now?:number):string => listed([row.seenAt ? '' : '안 봄', moment(row.at, now),
  [named(OS_NAMES, row.app.os), row.app.version].filter(Boolean).join(' '), mapName(row.app.mapMode), row.memberId == null ? '' : memberText(row.memberId)]);

// 상세 칸(이름 · 값) — 없는 값은 '기록 없음'. 회원 · 약관 판은 화면이 따로 그린다
export function facts(report:ReportDetail):[string, string][] {
  const { app } = report;
  return [
    ['앱', listed([app.version, app.build && `빌드 ${app.build}`])],
    ['기기', listed([app.model, [named(OS_NAMES, app.os), app.osVersion].filter(Boolean).join(' ')])],
    ['언어와 지도', listed([named(LANGS, app.lang), mapName(app.mapMode)])],
    ['위치', report.location ? '같이 보냄' : '보내지 않음'],
  ].map(([name, value]) => [name!, value || '기록 없음']);
}
export const terms = (report:ReportDetail):[string, string][] => [['처리방침 판', report.privacyVersion || '기록 없음'], ['위치약관 판', report.locationTermsVersion || '기록 없음']];

// 앱은 네트워크 사건을 실패했을 때만 남긴다(syung app/src/diag/watch.ts)
const FAILURES = ['error', 'net', 'stall'];
// 폰 시각(ms) → 한국 시각 'MM. DD. HH:MM:SS'
export const eventTime = (ms:number):string => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul',
  month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(ms));

// 표에 있는 값만 이름으로 바꾼다 — 폰이 보낸 값이 '__proto__' · 'constructor' 같은 이름이어도 Object 원형을 꺼내지 않게
const named = (names:Record<string, string>, value:string | undefined):string => {
  if (!value) return '';
  return (Object.hasOwn(names, value) && names[value]) || value;
};
export const kindName = (kind:string):string => named(KINDS, kind);
const joined = (parts:(string | number | undefined)[]):string => parts.filter(part => part !== undefined && part !== '').join(' · ');

// 사건 내용 한 줄(종류마다 칸이 다르다 — 서버 KINDS · NUMBERS). 오류의 쌓인 자리(stack)는 따로 보인다
export function eventText(event:ReportEvent):string {
  switch (event.k) {
    case 'app': return named(APP_STATES, event.state);
    case 'screen': return joined([event.name, named(SCREEN_OPS, event.op)]);
    case 'tap': return event.id ?? '';
    case 'nav': return named(NAV_OPS, event.op);
    case 'stall': return joined([event.where, event.ms === undefined ? undefined : `${event.ms.toLocaleString('ko-KR')}ms`]);
    case 'error': return joined([event.src, event.msg]);
    case 'ride': return joined([event.phase, event.line, event.station]);
    case 'net': return joined([event.path, event.status, event.ms === undefined ? undefined : `${event.ms.toLocaleString('ko-KR')}ms`]);
    case 'mode': return event.name ?? '';
    default: return '';
  }
}

// 좌표 칸: '37.56631, 126.97794 ±12.5m' · 좌표가 없으면 빈 글자
export function placeText(event:ReportEvent):string {
  if (event.lat === undefined || event.lng === undefined) return '';
  const accuracy = event.acc === undefined ? '' : ` ±${event.acc}m`;
  return `${event.lat}, ${event.lng}${accuracy}`;
}

// 사건 표 줄(폰 시각 차례 — 같은 시각은 받은 차례 그대로): 시각 · 종류 · 내용 · 좌표 · 되풀이 수 · 쌓인 자리
export interface EventRow { time:string; kind:string; text:string; place:string; count:string; stack:string; failed:boolean }
export function eventRows(log:ReportEvent[]):EventRow[] {
  return [...log].sort((first, second) => first.t - second.t).map(event => ({
    time: eventTime(event.t), kind: kindName(event.k), text: eventText(event), place: placeText(event),
    count: event.n ? `×${event.n}` : '', stack: event.stack ?? '', failed: FAILURES.includes(event.k),
  }));
}

// 늦게 온 응답 버리기 — A 를 열고 곧바로 B 를 열면 A 응답이 뒤에 와도 B 화면에 덮이지 않게.
// run 은 마지막으로 부른 id 의 결과 · 오류만 돌려주고, 그 사이 다른 id 를 골랐으면 STALE 을 돌려준다
export const STALE = Symbol('stale');
export function latestOnly() {
  let last:string | null = null;
  return async <T,>(id:string, job:() => Promise<T>):Promise<T | typeof STALE> => {
    last = id;
    try {
      const value = await job();
      return last === id ? value : STALE;
    } catch (error) {
      if (last === id) throw error;
      return STALE;
    }
  };
}
