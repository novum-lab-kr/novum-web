import test from 'node:test';
import assert from 'node:assert/strict';
import {
  elapsed, lineGraph, lineStations, nearest, batchSize, closeCell, motionChunks, ridingView, busLabel, compareRows, dayLabel, rideTitle, rideLine, fmt,
  mapRides, deviceLabel, alongRows, receivedLine, judgeLabel, alongTitle, gapLabel, isFakeGps, phoneLine,
} from '../src/debug_data.mts';

// 관리 화면 '디버깅'의 셈(admin/debug.tsx 가 그린다) — 옛 인라인 스크립트와 같은 글자
const STATIONS = new Map([[1, { id: 1, name: '시청', lat: 37.5657, lon: 126.9769 }], [2, { id: 2, name: '을지로입구', lat: 37.566, lon: 126.9826 }],
  [3, { id: 3, name: '충정로', lat: 37.5597, lon: 126.9636 }], [4, { id: 4, name: '종각', lat: 37.5702, lon: 126.983 }]]);
const GRAPH = lineGraph(['2호선:1:2', '2호선:3:1', '1호선:1:4', '공항철도:3:9', '10호선:9:3']);

test('디버깅: 노선 이웃 · 노선 차례 · 노선의 역 · 가까운 역', () => {
  assert.deepEqual(GRAPH.lines, ['1호선', '2호선', '10호선', '공항철도']);
  assert.deepEqual(GRAPH.neighbors.get('2호선:1'), [2, 3]); assert.deepEqual(GRAPH.neighbors.get('2호선:2'), [1]);
  assert.deepEqual(lineStations(STATIONS, GRAPH.neighbors, '2호선').map(station => station.name), ['시청', '을지로입구', '충정로']);
  assert.equal(nearest(lineStations(STATIONS, GRAPH.neighbors, '2호선'), 37.566, 126.982)?.name, '을지로입구');
  assert.equal(nearest([], 37, 127), undefined);
});

test('디버깅: 보낼 묶음 · 센서 칸 · 탄 지', () => {
  assert.equal(batchSize(Array.from({ length: 700 }, () => ({ kind: 'gps' }))), 500);
  assert.equal(batchSize([...Array.from({ length: 45 }, () => ({ kind: 'motion' })), { kind: 'arrive' }]), 40);
  assert.equal(batchSize([]), 0);
  assert.deepEqual(closeCell({ slot: 1000, sum: [3, 0, 1], n: [2, 0, 3] }), [1000, 1.5, null, 0.33]);
  const bins = Array.from({ length: 150 }, (_, index) => [1000 + index * 100, index]);
  const chunks = motionChunks(bins, 1000);
  assert.equal(chunks.length, 2); assert.equal(chunks[0]?.length, 280); assert.deepEqual(chunks[1]?.slice(0, 2), [14000, 140]);
  assert.equal(elapsed(0), '0:00'); assert.equal(elapsed(125_900), '2:05');
});

test('디버깅: 탑승 중 글자(지하철 · 버스)', () => {
  const standing = ridingView({ id: 'r', mode: 'subway', line: '2호선', train: '7123', path: [3, 1], moving: false }, STATIONS, GRAPH.neighbors, null);
  assert.deepEqual(standing, { nextPick: 2, what: '2호선 · 7123열차', where: '시청', phase: '역에 서 있음 · 문 닫고 출발하면 누르세요', nextsHidden: true,
    nexts: [{ id: 2, name: '을지로입구', pressed: true }], act: '출발' });
  const moving = ridingView({ id: 'r', mode: 'subway', line: '2호선', train: '', path: [1], moving: true }, STATIONS, GRAPH.neighbors, 3);
  assert.equal(moving.nextPick, 3); assert.equal(moving.where, '→ 충정로'); assert.equal(moving.phase, '시청 출발함 · 역에 서면 누르세요');
  assert.equal(moving.nextsHidden, false); assert.equal(moving.act, '충정로 도착'); assert.equal(moving.what, '2호선');
  const lost = ridingView({ id: 'r', mode: 'subway', line: '2호선', path: [9], moving: true }, STATIONS, GRAPH.neighbors, null);
  assert.deepEqual([lost.nextPick, lost.where, lost.act], [null, '→ ?', '다음 역 도착']);
  assert.deepEqual(ridingView({ id: 'r', mode: 'bus', routeName: '3011', vehicle: '1234', stops: 2, moving: true }, STATIONS, GRAPH.neighbors, 5),
    { nextPick: 5, what: '3011번 · 1234', where: '달리는 중', phase: '정류장 2곳 · GPS 는 5초마다 저절로', nextsHidden: true, nexts: [], act: '정류장 도착' });
  assert.equal(busLabel({ id: '1', name: '3011', start: '강동', end: '잠실' }), '3011 · 강동→잠실'); assert.equal(busLabel({ id: '1', name: '3011' }), '3011');
});

test('디버깅: 누름 ↔ 센서 표', () => {
  const at = Date.UTC(2026, 9, 28, 1, 0, 0);
  const rows = compareRows({ ride: 'r', mode: 'bus', line: '3011', from: at, to: at, stops: 1, gps: 0,
    taps: [{ kind: 'depart', t: at }, { kind: 'arrive', t: at + 120_000 }],
    sensor: [{ kind: 'depart', t: at + 4000 }, { kind: 'arrive', t: at + 300_000 }], series: [[at, 0]] });
  assert.deepEqual(rows, [['처음', '출발', fmt(at), fmt(at + 4000), '+4초'], ['정류장 1', '도착', fmt(at + 120_000), '못 잡음', ''],
    ['(센서만)', '도착', '—', fmt(at + 300_000), '']]);
  const subway = compareRows({ ride: 'r', mode: 'subway', line: '2호선', from: at, to: at, stops: 0, gps: 0, taps: [{ kind: 'arrive', t: at, station: '시청' }],
    sensor: [{ kind: 'arrive', t: at - 3000 }, { kind: 'arrive', t: at - 1000 }] });
  assert.deepEqual(subway, [['(센서만)', '도착', '—', fmt(at - 3000), ''], ['시청', '도착', fmt(at), fmt(at - 1000), '-1초']]);
});

test('디버깅: 날짜 · 탑승 줄', () => {
  assert.equal(dayLabel('20261028', ['20261028', '20261027']), '10월 28일 (오늘)'); assert.equal(dayLabel('20261007', ['20261028']), '10월 7일');
  const ride = { ride: 'r', mode: 'bus', line: null, from: 0, to: 60_000, stops: 3, gps: 12, taps: [] };
  assert.equal(rideTitle(ride), '버스 '); assert.equal(rideTitle({ ...ride, mode: 'subway', line: '2호선' }), '지하철 2호선');
  assert.equal(rideLine(ride), `${fmt(0)}~${fmt(60_000)} · 도착 3번 · GPS 12점`); assert.ok(rideLine({ ...ride, series: [] }).endsWith(' · 센서 있음'));
});

test('디버깅: 타고 가기(지도 기록) — 거르기 · 기기 앞 6자 · 판정 · 정답 시각 차례 · 옛 기록', () => {
  const at = Date.UTC(2026, 10, 26, 1, 0, 0);
  const base = { mode: 'subway', line: '2호선', from: at, to: at, stops: 0, gps: 0, taps: [] };
  const map = { ...base, ride: 'map-1', source: 'map', device: 'abcdef0123456789',
    judges: [{ t: at, state: 'boarding' }, { t: at + 60_000, state: 'riding' }, { t: at + 90_000, state: null }],
    answers: [{ t: at + 30_000, answer: 'rode' }, { t: at + 120_000, answer: 'not_rode' }] };
  const page = { ...base, ride: 'r1' };
  assert.deepEqual(mapRides([page, map, { ...map, device: null }]).map(ride => ride.device), ['abcdef0123456789', null]);
  assert.equal(deviceLabel('abcdef0123456789'), '기기 abcdef'); assert.equal(deviceLabel(null), '회원 기록'); assert.equal(deviceLabel(undefined), '회원 기록');
  // 줄 모양: { 시각, 앞 줄에서 지난 시간, 점 색, 놓침 · 되돌아옴, 구간이 바뀌면 그 이름, 뜻, 노선 · 역 · 차량, 원래 글자, 근거 }
  const row = (t, gap, kind, text, { alert = false, leg = '', where = [], raw = '', note = '' } = {}) => ({ time: fmt(t), gap, kind, alert, leg, text, where, raw, note });
  assert.deepEqual(alongRows(map), [row(at, '', 'unknown', 'boarding'), row(at + 30_000, '+30초', 'answer', '정답: 탔음'), row(at + 60_000, '+30초', 'unknown', 'riding'),
    row(at + 90_000, '+30초', 'unknown', '—'), row(at + 120_000, '+30초', 'answer', '정답: 안 탔음')]);   // 모르는 판정 글자는 그대로
  // 기다림(지켜보던 차 · 근거) → 놓침(놓친 차 · 강조) → 누름 → 구간 바뀜(구분선) → 탄 차(차량)
  const rich = { ...map, taps: [{ kind: 'depart', t: at + 20_000, station: '성수역' }, { kind: 'arrive', t: at + 50_000 }], answers: [],
    judges: [{ t: at - 150_000, state: 'wait@1', mode: 'bus', routeName: '240', station: '성수역', vehicle: '1234', note: '도착 예정 1.0분 · 걸어갈 시간 40초' },
      { t: at, state: 'wait:missed@1', mode: 'bus', routeName: '240', station: '성수역', vehicle: '1234', note: '도착 예정 0.0분 · 걸어갈 시간 42초 · 정류장에 있음 · 판정 missed' },
      { t: at + 10_000, state: 'wait:missed@1', mode: 'bus', routeName: '240', station: '성수역', vehicle: '5678', note: '도착 예정 6.0분 · 걸어갈 시간 0초 · 정류장에 없음' },
      { t: at + 40_000, state: 'ride@2', mode: 'subway', line: '2호선', train: '7123' },
      { t: at + 60_000, state: 'ride@2', mode: 'bus', routeName: '240', vehicle: '5678' }, { t: at + 60_000, state: 'done' }] };
  assert.deepEqual(alongRows(rich), [
    row(at - 150_000, '', 'wait', '타는 곳에서 기다림', { leg: '2번째 구간', where: ['240번 성수역', '지켜보던 차 1234'], raw: 'wait@1', note: '도착 1.0분 · 걸어갈 40초' }),
    row(at, '+2분 30초', 'wait', '차를 놓침', { alert: true, where: ['240번 성수역', '놓친 차 1234'], raw: 'wait:missed@1',
      note: '도착 0.0분 · 걸어갈 42초 · 정류장에 있음' }),   // 놓친 순간만 강조 · 「놓친 차」 · 「판정 missed」 는 뜻과 겹쳐 뺀다
    row(at + 10_000, '+10초', 'wait', '다음 차 기다림 · 앞 차 놓친 뒤', { where: ['240번 성수역', '지켜보던 차 5678'], raw: 'wait:missed@1',
      note: '도착 6.0분 · 걸어갈 0초 · 정류장에 없음' }),   // 놓친 뒤 다음 차를 지켜보는 줄(state 는 그대로 wait:missed)
    row(at + 20_000, '+10초', 'tap', '출발 누름', { where: ['성수역'] }),
    row(at + 40_000, '+20초', 'ride', '타는 중', { leg: '3번째 구간', where: ['2호선', '7123열차'], raw: 'ride@2' }),
    row(at + 50_000, '+10초', 'tap', '도착 누름'),
    row(at + 60_000, '+10초', 'ride', '타는 중', { where: ['240번', '차량 5678'], raw: 'ride@2' }),
    row(at + 60_000, '', 'done', '도착', { raw: 'done' })]);   // 같은 시각이면 지난 시간 없음 · done 은 구간 구분선 없음
  assert.equal(gapLabel(180_000), '+3분'); assert.equal(gapLabel(40_000), '+40초'); assert.equal(gapLabel(0), '');
  assert.equal(alongTitle({ ...map, origin: '성수역', dest: '강남역' }), '성수역 → 강남역'); assert.equal(alongTitle(map), '지하철 2호선');   // 옛 기록은 옛 제목
  assert.equal(isFakeGps({ ...map, fakeGps: true }), true); assert.equal(isFakeGps({ ...map, fakeGps: false }), false); assert.equal(isFakeGps(map), false);   // 칸 없으면 실제
  assert.equal(phoneLine({ ...map, battery: { start: 0.804, end: 0.72 }, thermal: 'serious', lowPower: true }), '배터리 80% → 72% (-8%) · 발열 최고 높음 · 절전 켜짐');
  assert.equal(phoneLine({ ...map, battery: { start: 0.5, end: 0.53 }, lowPower: false }), '배터리 50% → 53% (+3%) · 절전 꺼짐');   // 충전되면 +
  assert.equal(phoneLine({ ...map, thermal: 'nominal' }), '발열 최고 정상'); assert.equal(phoneLine(map), '');   // 웹 · 옛 기록은 칸 없음 → 안 보임
  assert.equal(phoneLine({ ...map, mapModes: ['basic', 'simcity'], thermal: 'serious', lowPower: false }), '지도 모드 기본, 심시티 · 발열 최고 높음 · 절전 꺼짐');   // 쓴 차례대로
  assert.equal(phoneLine({ ...map, mapModes: ['protoss'] }), '지도 모드 프로토스'); assert.equal(phoneLine({ ...map, mapModes: ['moon'] }), '지도 모드 moon');   // 모르는 id 는 그대로
  assert.equal(phoneLine({ ...map, mapModes: [] }), '');   // 빈 목록도 안 보임
  assert.deepEqual(alongRows({ ...map, judges: undefined, answers: undefined }), []);   // 칸이 없는 옛 기록
  assert.deepEqual(alongRows(page), []);
  assert.equal(judgeLabel('walk@0'), '걷는 중 · 1번째 구간'); assert.equal(judgeLabel('ride@2'), '타는 중 · 3번째 구간');
  assert.equal(judgeLabel('wait:back@1'), '타는 곳에서 기다림 · 탄 줄 알았다가 아님 · 2번째 구간');
  assert.equal(judgeLabel('done'), '도착'); assert.equal(judgeLabel('none'), '길 없음');
  assert.equal(judgeLabel('wait:odd@1'), null); assert.equal(judgeLabel('fly@1'), null); assert.equal(judgeLabel(null), null);
  assert.equal(receivedLine(at), `마지막으로 받은 시각 ${fmt(at)}`);
});
