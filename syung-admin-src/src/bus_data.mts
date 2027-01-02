// 관리 화면 '버스'의 셈(그리기는 bus.tsx): 지역마다 위치 · 도착을 받는 상태 글 · 호출 줄 · 운행 기록 글.
// 응답은 GET /api/admin/bus. 지역은 이름이 아니라 kind 로 나눈다 — realtime 은 실시간, timetable 은 시간표만
import { level } from './status_data.mts';
import { isoMoment } from './time.mts';

export type FeedState = 'live' | 'resting' | 'off' | 'mock' | 'error';
export interface Feed {
  state:FeedState; receivedAt:string | null; used:number | null; limit:number | null; day:string | null;
  precision?:'gps' | 'stop' | null;   // 위치에만: gps 는 버스 자리 그대로 · stop 은 지난 정류소 자리
}
export interface Samples extends Feed { days:number | null; stations:number | null }
export interface Region {
  key:string; label:string; kind:'realtime' | 'timetable';
  positions:Feed | null; arrivals:Feed | null; samples:Samples | null; routes:{ realtime:number | null; cached:number | null } | null;
}
export interface BusBody { checkedAt:string; regions:Region[] }

const count = (value:number):string => value.toLocaleString('ko-KR');
const STATES:Record<FeedState, { text:string; tone:string }> = {
  live: { text: '받는 중', tone: 'good' }, resting: { text: '못 받아 쉬는 중', tone: 'bad' }, off: { text: '꺼짐', tone: 'warn' },
  mock: { text: '예시 자료', tone: 'warn' }, error: { text: '자료를 못 읽음', tone: 'bad' } };

// 상태 한 줄: 「위치 받는 중」 + 마지막으로 받은 때
export interface FeedLine { text:string; tone:string; note:string }
export function feedLine(name:string, feed:Feed, now = Date.now()):FeedLine {
  const state = STATES[feed.state] ?? { text: feed.state, tone: 'warn' };
  const received = feed.receivedAt ? `마지막으로 받은 때 ${isoMoment(feed.receivedAt, now)}` : '서버를 켠 뒤 아직 안 받음';
  return { text: `${name} ${state.text}`, tone: state.tone, note: feed.precision === 'stop' ? `${received}. 지도에는 지난 정류소 자리에 놓임` : received };
}

const NONE = (name:string):FeedLine => ({ text: `${name} 기록 없음`, tone: 'sub', note: '' });
// 실시간 지역 카드의 상태 줄. 서버가 주지 않는 칸(null)은 기록 없음 — 인천은 도착이 늘 null 이다
export const feedLines = (region:Region, now = Date.now()):FeedLine[] =>
  ([['위치', region.positions], ['도착', region.arrivals]] as const).map(([name, feed]) => feed ? feedLine(name, feed, now) : NONE(name));

// 운행 기록 줄: 실시간 지역마다 하나. 서울 기록은 학습 자료에 있어 그 화면으로 보낸다(learning)
export interface SampleLine { key:string; label:string; learning:boolean; text:string; state:FeedLine | null }
export const sampleLines = (regions:Region[], now = Date.now()):SampleLine[] => regions.filter(region => region.kind === 'realtime').map(({ key, label, samples }) => ({
  key, label, learning: key === 'seoul' && !samples, text: samples ? samplesText(samples, now) : '기록 없음', state: samples && samples.state !== 'live' ? feedLine('', samples, now) : null }));

// 호출 줄: 쓴 수 / 한도. 장부를 못 읽으면 기록 없음
export interface CallRow { name:string; text:string; share:number; level:string }
export function callRow(name:string, feed:Feed):CallRow {
  if (feed.used == null) return { name, text: '기록 없음', share: 0, level: '' };
  if (!feed.limit) return { name, text: `${count(feed.used)}번`, share: 0, level: '' };
  const share = Math.min(1, feed.used / feed.limit);
  return { name, text: `${count(feed.used)} / ${count(feed.limit)}`, share, level: level(share) };
}
export function callRows(region:Region):CallRow[] {
  const { positions, arrivals, samples } = region;
  return [
    ...(positions ? [callRow('위치 호출', positions)] : []),
    ...(arrivals ? [callRow(samples ? '도착 호출(길찾기)' : '도착 호출', arrivals)] : []),
    ...(samples ? [callRow('도착 호출(운행 기록)', samples)] : [])];
}

export function routesText(region:Region):string {
  const { realtime, cached } = region.routes ?? {};
  return [realtime == null ? '' : `실시간 노선 ${count(realtime)}개`, cached == null ? '' : `지금 위치를 받아 둔 노선 ${count(cached)}개`].filter(Boolean).join(', ');
}

export function samplesText(samples:Samples, now = Date.now()):string {
  return [samples.stations == null ? '' : `정류소 ${count(samples.stations)}곳`, samples.days == null ? '' : `${count(samples.days)}일 모음`,
    samples.receivedAt ? `마지막 ${isoMoment(samples.receivedAt, now)}` : '서버를 켠 뒤 아직 안 모음'].filter(Boolean).join(', ');
}
