import test from 'node:test';
import assert from 'node:assert/strict';
import { duration, level, clock, callLine, cacheRow, serviceLine, sinceNote } from '../src/status_data.mts';

// 관리 화면 '서버 상태'의 셈(admin/status.tsx 가 그린다) — 옛 인라인 스크립트와 같은 글자
test('서버 상태: 켠 지 · 시각', () => {
  assert.equal(duration(59), '0분'); assert.equal(duration(3 * 3600 + 5 * 60), '3시간 5분'); assert.equal(duration(2 * 86400 + 7 * 3600 + 30), '2일 7시간');
  assert.equal(clock('2026-10-28T09:05:31+09:00'), '09:05'); assert.equal(clock(null), '–');
});

test('서버 상태: 사용량 막대(70% 노랑 · 90% 빨강) · 장부를 못 읽음', () => {
  assert.equal(level(.69), ''); assert.equal(level(.7), 'mid'); assert.equal(level(.9), 'bad');
  assert.deepEqual(callLine({ key: 'subway', label: '서울시 지하철', used: 1500, limit: 2000, day: '2026-10-28' }),
    { label: '서울시 지하철', count: '1,500 / 2,000', width: '75.0%', level: 'mid', sub: '75% 사용 · 기준일 2026-10-28' });
  assert.deepEqual(callLine({ key: 'bus', label: '버스', used: null, limit: 1000, day: null }),
    { label: '버스', count: '? / 1,000', width: '0.0%', level: '', sub: '장부를 읽지 못했어요' });
  assert.equal(callLine({ key: 'x', label: 'x', used: 0, limit: 10, day: null }).sub, '0% 사용 · 기준일 아직 호출 없음');
  assert.equal(callLine({ key: 'x', label: 'x', used: 30, limit: 10, day: 'd' }).width, '100.0%');
});

test('서버 상태: 캐시 줄', () => {
  assert.deepEqual(cacheRow({ key: 'subway', label: '지하철 전 노선', entries: 1234, ageSeconds: 12 }), ['지하철 전 노선', '1,234', '12초']);
  assert.deepEqual(cacheRow({ key: 'p', label: '위치', entries: 0, ageSeconds: null }), ['위치', '0', '–']);
});

test('서버 상태: 경기 버스 줄은 지금 줄과 같은 모양 · 도착 둘은 한도를 나눠 쓴다고 적는다', () => {
  const day = '2027-01-01';
  assert.deepEqual(callLine({ key: 'gyeonggiBus', label: '경기 버스 위치', used: 950, limit: 9500, day }),
    { label: '경기 버스 위치', count: '950 / 9,500', width: '10.0%', level: '', sub: '10% 사용 · 기준일 2027-01-01' });
  assert.equal(callLine({ key: 'gyeonggiArrival', label: '도착', used: 950, limit: 9500, day }).sub, '10% 사용 · 기준일 2027-01-01 · 운행 기록과 같은 한도를 나눠 써요');
  assert.equal(callLine({ key: 'gyeonggiSamples', label: '도착', used: null, limit: 1900, day: null }).sub, '장부를 읽지 못했어요 · 길찾기와 같은 한도를 나눠 써요');
});

const service = (change = {}) => ({ key: 'kakao', label: '카카오 장소 · 주소', configured: true, day: '2027-01-01', calls: 1042, failures: 1,
  lastSuccessAt: '2027-01-01T10:20:11+09:00', lastFailureAt: '2027-01-01T09:02:40+09:00', lastFailureKind: 'timeout', ...change });
const never = { calls: 0, failures: 0, lastSuccessAt: null, lastFailureAt: null, lastFailureKind: null };
const state = change => { const line = serviceLine(service(change)); return [line.state, line.tone]; };

test('서버 상태: 한도 없는 바깥 API 한 줄', () => {
  assert.deepEqual(serviceLine(service()), { label: '카카오 장소 · 주소', state: '마지막이 성공', tone: 'good', count: '호출 1,042 · 실패 1',
    sub: '마지막 성공 10:20 · 마지막 실패 09:02, 시간 넘김' });
  assert.equal(serviceLine(service(never)).sub, '마지막 성공 – · 마지막 실패 –');
  // 어제 이전 기록은 날짜까지
  assert.equal(serviceLine(service({ lastSuccessAt: '2026-12-31T23:50:00+09:00', lastFailureAt: null, lastFailureKind: null })).sub, '마지막 성공 2026-12-31 23:50 · 마지막 실패 –');
});

test('서버 상태: 설정 안 됨 · 부른 적 없음 · 마지막이 실패를 구분하고 정상으로 그리지 않는다', () => {
  assert.deepEqual(state({ ...never, configured: false }), ['설정 안 됨', '']);
  assert.deepEqual(state(never), ['아직 부른 적 없음', '']);
  assert.deepEqual(state({ lastFailureAt: '2027-01-01T10:21:00+09:00' }), ['마지막이 실패', 'bad']);
  assert.deepEqual(state({ lastSuccessAt: null }), ['마지막이 실패', 'bad']);
  assert.deepEqual(state({ lastFailureAt: '2027-01-01T10:20:11+09:00' }), ['마지막이 실패', 'bad']);   // 같은 초
  assert.deepEqual(state({ lastFailureAt: null, lastFailureKind: null }), ['마지막이 성공', 'good']);
});

test('서버 상태: 실패 종류는 쉬운 말 · 걷기 길찾기의 4xx 는 장애로 단정하지 않는다', () => {
  const text = (kind, key = 'kakao') => serviceLine(service({ key, lastFailureKind: kind })).sub.split('09:02')[1];
  assert.deepEqual(['timeout', 'network', 'http_4xx', 'http_5xx', 'bad_response', 'rejected'].map(kind => text(kind)),
    [', 시간 넘김', ', 연결 안 됨', ', 요청이 거절됨(4xx)', ', 상대 서버 오류(5xx)', ', 답을 읽을 수 없음', ', 오류 코드로 답함(키 · 한도 · 요청 값)']);
  assert.equal(text('new_kind'), ', 모르는 종류');
  assert.equal(text('http_4xx', 'osrm'), ', 4xx 응답(길이 없는 자리일 수도 있어요)');
  assert.deepEqual(state({ key: 'osrm', lastSuccessAt: null, lastFailureKind: 'http_4xx' }), ['마지막이 실패', 'mid']);
  assert.deepEqual(state({ key: 'osrm', lastSuccessAt: null, lastFailureKind: 'timeout' }), ['마지막이 실패', 'bad']);
});

test('서버 상태: 오늘 0시보다 뒤에 세기 시작했을 때만 알린다 · 옛 서버 응답', () => {
  const note = servicesSince => sinceNote({ services: [service()], servicesSince });
  assert.equal(note('2027-01-01T10:10:00+09:00'), '오늘 수는 10:10부터 센 수예요.');
  assert.equal(note('2027-01-01T00:00:00+09:00'), ''); assert.equal(note('2026-12-30T08:00:00+09:00'), ''); assert.equal(note(null), '');
  assert.equal(sinceNote({}), '');
});
