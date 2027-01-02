// 관리 화면 '홈'의 셈(그리기는 home.tsx): 첫 화면 합계 글자 · 학습 오차 흐름 · 노선별 오차 줄 · 새 신고 고르기.
// 응답은 GET /api/admin/overview(개인별 값 없음 · usage 는 로그인한 회원만) 와 /admin/learning.json
import { CRITERIA, addDay, openPass, r1 } from './learning_data.mts';
import type { History, Learning, ReplayWindow } from './learning_data.mts';

export interface UsageDay { day:string; members:number; opens:number; routes:number; tickets:number }
export interface Overview {
  usage:UsageDay[];
  tickets:{ total:number; members:number; alertsOn:number };
  pushDevices:{ platform:string; count:number }[];
  rideShares:{ active:number; ended:{ reason:string; count:number }[] };
  locationConsent:{ agreed:number; withdrawn:number };
}

export const count = (value:number):string => value.toLocaleString('ko-KR');

const PLATFORMS:Record<string, string> = { ios: 'iOS', android: 'Android' };
const ENDED:Record<string, string> = { arrived: '도착', stopped: '직접 끔', expired: '시간 지남', replaced: '새로 시작' };
const listed = (items:string[]):string => items.join(', ') || '없음';

// 지금까지 쌓인 수 — 이름 · 수 · 덧붙이는 글
export interface Total { name:string; value:string; note:string }
export function totals(overview:Overview):Total[] {
  const { tickets, pushDevices, rideShares, locationConsent } = overview;
  return [
    { name: '승차권', value: `${count(tickets.total)}장`, note: `회원 ${count(tickets.members)}명, 출발 알림 켠 것 ${count(tickets.alertsOn)}장` },
    { name: '알림 받는 기기', value: `${count(pushDevices.reduce((sum, item) => sum + item.count, 0))}대`, note: listed(pushDevices.map(item => `${PLATFORMS[item.platform] ?? item.platform} ${count(item.count)}`)) },
    { name: '같이 타기', value: `지금 ${count(rideShares.active)}건`, note: `최근 하루에 끝난 것: ${listed(rideShares.ended.map(item => `${ENDED[item.reason] ?? item.reason} ${count(item.count)}`))}` },
    { name: '위치 동의', value: `${count(locationConsent.agreed)}명`, note: `철회 ${count(locationConsent.withdrawn)}명` },
  ];
}

// 학습 오차: 쓰고 있는 값의 평균(초). 채점은 전날 운행으로 하니 날짜는 하루 앞. 값이 없는 날은 뺀다
export interface ErrorDay { day:string; seconds:number }
export const errorDays = (history:History[] = []):ErrorDay[] => history.flatMap(item => {
  const seconds = r1(item.current?.mean);
  return seconds == null ? [] : [{ day: addDay(item.date, -1), seconds }];
}).slice(-7);

// 바로 앞 채점과 견준 글
export function changeText(days:ErrorDay[]):string {
  const last = days.at(-1), before = days.at(-2);
  if (!last || !before) return '';
  const change = r1(last.seconds - before.seconds)!;
  if (!change) return '앞 채점과 같음';
  return `앞 채점보다 ${Math.abs(change)}초 ${change < 0 ? '줄음' : '늘음'}`;
}

// 노선별 도착 오차(열차 90%) — 기준을 못 지킨 칸 먼저, 그 안에서 오차 큰 차례로 셋
export interface LineError { line:string; window:string; seconds:number; share:number; goal:number; passed:boolean; text:string }
export function lineErrors(replay:Learning['replay']):{ passed:number; total:number; goal:number; lines:LineError[] } | null {
  // 자료가 없는 칸은 학습 화면처럼 세지 않는다
  const windows = replay?.days?.at(-1)?.windows.filter(item => item.events);
  if (!windows?.length) return null;
  const criteria = replay?.criteria ?? CRITERIA, full = criteria.p90 / .6;
  const read = (item:ReplayWindow):LineError[] => {
    const seconds = item.arrive?.p90;
    if (seconds == null) return [];
    const passed = openPass([item], criteria) === 1;
    return [{ line: item.line, window: item.window, seconds, share: Math.min(1, seconds / full), goal: .6, passed, text: `${Math.round(seconds)}초${passed ? ' 통과' : ''}` }];
  };
  const lines = windows.flatMap(read).sort((first, second) => Number(first.passed) - Number(second.passed) || second.seconds - first.seconds);
  return { passed: openPass(windows, criteria), total: windows.length, goal: criteria.p90, lines: lines.slice(0, 3) };
}
