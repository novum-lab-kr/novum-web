import test from 'node:test';
import assert from 'node:assert/strict';
import { callRow, callRows, feedLine, feedLines, routesText, sampleLines } from '../src/bus_data.mts';

// 관리 화면 '버스'의 셈(bus.tsx 가 그린다)
const now = Date.parse('2027-01-03T10:00:00+09:00');
const feed = { state: 'live', receivedAt: '2027-01-03T09:59:00+09:00', used: 1200, limit: 10000, day: '2027-01-03' };
const seoul = { key: 'seoul', label: '서울', kind: 'realtime', positions: { ...feed, precision: 'gps' }, arrivals: feed, samples: null, routes: { realtime: 700, cached: 3 } };
const gyeonggi = { key: 'gyeonggi', label: '경기', kind: 'realtime', positions: { ...feed, precision: 'stop' }, arrivals: feed, samples: { ...feed, state: 'resting', days: 4, stations: 38 }, routes: { realtime: 2000, cached: null } };
// 인천: 실시간이 올라가기 전(시간표만)과 뒤(위치만 실시간)
const incheonBefore = { key: 'incheon', label: '인천', kind: 'timetable', positions: null, arrivals: null, samples: null, routes: { realtime: 0, cached: null } };
const incheonAfter = { ...incheonBefore, kind: 'realtime', positions: { ...feed, precision: 'gps' }, routes: { realtime: 358, cached: 2 } };

test('버스: 상태 줄 · 호출 줄', () => {
  assert.deepEqual(feedLine('위치', gyeonggi.positions, now), { text: '위치 받는 중', tone: 'good', note: '마지막으로 받은 때 09:59. 지도에는 지난 정류소 자리에 놓임' });
  assert.equal(feedLine('도착', { ...feed, receivedAt: null }, now).note, '서버를 켠 뒤 아직 안 받음');
  assert.deepEqual(callRows(gyeonggi).map(row => row.name), ['위치 호출', '도착 호출(길찾기)', '도착 호출(운행 기록)']);
  assert.equal(callRow('위치 호출', feed).text, '1,200 / 10,000');
  assert.equal(callRow('위치 호출', { ...feed, used: null }).text, '기록 없음');
  assert.equal(routesText(seoul), '실시간 노선 700개, 지금 위치를 받아 둔 노선 3개');
});

test('버스: 인천이 시간표만일 때 — 운행 기록 줄에 나오지 않는다', () => {
  assert.deepEqual(sampleLines([seoul, gyeonggi, incheonBefore], now).map(line => [line.label, line.learning, line.text, line.state?.text.trim()]), [
    ['서울', true, '기록 없음', undefined], ['경기', false, '정류소 38곳, 4일 모음, 마지막 09:59', '못 받아 쉬는 중']]);
});

test('버스: 인천이 실시간일 때 — 위치만 있고 도착 · 운행 기록은 기록 없음', () => {
  assert.deepEqual(feedLines(incheonAfter, now), [
    { text: '위치 받는 중', tone: 'good', note: '마지막으로 받은 때 09:59' }, { text: '도착 기록 없음', tone: 'sub', note: '' }]);
  assert.deepEqual(callRows(incheonAfter).map(row => row.name), ['위치 호출']);
  assert.equal(routesText(incheonAfter), '실시간 노선 358개, 지금 위치를 받아 둔 노선 2개');
  const line = sampleLines([seoul, gyeonggi, incheonAfter], now).at(-1);
  assert.deepEqual([line.label, line.learning, line.text, line.state], ['인천', false, '기록 없음', null]);
});
