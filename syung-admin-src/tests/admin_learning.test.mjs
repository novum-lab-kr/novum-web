import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fmt, addDay, pct, r1, sightings, events, scores, scoreDelta, scoreRows, change, collectRows, lineTiers, stopRows, firstStopLine, openPass, verdictRows, dashed, CRITERIA, byLineOrder, lineColor,
  busStep, busShown, meters,
} from '../src/learning_data.mts';

// 관리 화면 '학습'의 셈(learning.tsx 가 그린다)

test('학습: 숫자 · 날짜 글자', () => {
  assert.equal(fmt(999), '999'); assert.equal(fmt(9999.6), '10,000'); assert.equal(fmt(12345), '1.2만'); assert.equal(fmt(41_300_000), '4,130만'); assert.equal(fmt(234_000_000), '2.3억');
  assert.equal(dashed('20261007'), '2026-10-07'); assert.equal(addDay('2026-11-01', -1), '2026-10-31'); assert.equal(addDay('2026-12-31', 1), '2027-01-01');
  assert.equal(pct(1.123), 12); assert.equal(pct(0.95), -5); assert.equal(r1(14.26), 14.3); assert.equal(r1(null), null);
  const day = { date: '2026-10-18', samples: { sightings: 10, event: 4 }, position: { sightings: 5 } };
  assert.equal(sightings(day), 15); assert.equal(events(day), 4);
  assert.deepEqual(['9호선', '경의중앙선', '1호선', '없는 노선'].sort(byLineOrder), ['없는 노선', '1호선', '9호선', '경의중앙선']);
  assert.equal(lineColor('2호선'), '#00A84D'); assert.equal(lineColor('x'), '#888');
});

test('학습: 채점 목록 · 큰 숫자 옆 글자', () => {
  const list = scores([{ date: '2026-10-08', candidate: { all: 5 } }, { date: '2026-10-09', result: 'published', candidate: { mean: 14.26, n: 900 }, current: { mean: 15.04 } }]);
  assert.deepEqual(list.map(item => [item.day, item.cand, item.cur, item.n]), [['2026-10-08', 14.3, 15, 900]]);
  assert.equal(scoreDelta(list[0]), '같은 날 쓰던 값(15초)보다 0.7초 줄음');
  assert.equal(scoreDelta({ ...list[0], cur: null }), '첫 채점');
  assert.equal(scoreDelta({ ...list[0], result: 'kept current' }), '쓰던 값(15초)이 더 나아 그대로 씀');
  assert.equal(scoreDelta({ ...list[0], cand: 15.5 }), '쓰던 값(15초)과 거의 같음');
  assert.equal(scoreDelta({ ...list[0], cand: 15 }), '같은 날 쓰던 값도 15초');
});

test('학습: 채점표 · 날짜별 수집 줄', () => {
  assert.equal(change(9.84, 9.1), '9.8→9.1초'); assert.equal(change(null, 9), '9초'); assert.equal(change(9, null), '–');
  const history = [{ date: '2026-10-08', candidate: { all: 5 } }, { date: '2026-10-09', result: 'published', candidate: { all: 12, mean: 14, n: 1900, '도착→출발': 9 }, current: { all: 13, mean: 15 } }];
  assert.deepEqual(scoreRows(history), [
    { day: '2026-10-08', count: '1,900', mean: '15→14초', cells: ['9초', '–', '–', '13→12초'] }, { day: '2026-10-07', count: '0', mean: '–', cells: ['–', '–', '–', '5초'] }]);
  const days = [{ date: '2026-10-07' }, { date: '2026-10-08', samples: { records: 2000, sightings: 10, event: 4 }, position: { records: 30, sightings: 5, event: 1 } }, { date: '2026-10-09' }];
  assert.deepEqual(collectRows(days, history).map(row => [row.day, row.arrivals, row.positions, row.moves, row.used, row.score, row.result]), [
    ['2026-10-09', '0', '0', '0', '0', '–', ''], ['2026-10-08', '2,000', '30', '15', '5', '15→14초', '반영'], ['2026-10-07', '0', '0', '0', '0', '5초 (중앙값)', '']]);
});

test('학습: 노선 묶음 · 역 상태 · 처음 여는 노선', () => {
  const latest = { lines: { '2호선': { pace: 1.05, zone: 40, stops: { 201: 55 } }, '9호선': {} }, default: { zone: 35 }, n: { '2호선': { pace: 2500 }, '7호선': { pace: 400 } },
    stations: { '2호선': [201, 202, 203, 204], '9호선': [901] }, stands: { '2호선': { 201: [40, 54], 202: [10, null, 31], 203: [5, 30] }, '9호선': { 901: [31, 36] } }, names: { 201: '시청' } };
  assert.deepEqual(lineTiers(latest, []).map(group => group.lines.map(item => item.line)), [['2호선'], ['7호선'], ['9호선']]);
  const { rows, summary } = stopRows(latest, '2호선');
  assert.deepEqual(rows.map(row => [row.name, row.use, row.own, row.status[1]]), [['시청', 55, true, '따로 배움'], ['역 202', 40, false, '평균과 비슷'], ['역 203', 40, false, '모으는 중 0/30'], ['역 204', 40, false, '모으는 중 0/30']]);
  assert.equal(summary, '4개 역: 따로 배움 1, 평균과 비슷 1, 모으는 중 2. 노선 평균 40초');
  assert.equal(stopRows(latest, '9호선').summary, '1개 역: 따로 배움 0, 평균과 비슷 1, 모으는 중 0. 노선 평균 35초(기본값)');
  assert.equal(firstStopLine(latest, ['2호선', '9호선']), '2호선');
});

test('학습: 오픈 기준 통과 창', () => {
  const good = { line: '2호선', window: '출근', events: 9, arrive: { signedMedian: -3, absMedian: 9, p90: 20 }, depart: { signedMedian: 4, absMedian: 10, p90: 25 }, stalls: { n: 0 } };
  assert.equal(openPass([good, { ...good, stalls: { n: 1 } }, { ...good, arrive: {} }], CRITERIA), 1);
  // 못 미친 줄이 먼저 · 넘은 칸만 표시 · 값이 없으면 통과가 아니고 '–'
  const rows = verdictRows([good, { ...good, window: '퇴근', coverage: 0.914, arrive: { signedMedian: 12, absMedian: 9, p90: 36 } }, { ...good, window: '평시', arrive: {} }], CRITERIA);
  assert.deepEqual(rows.map(row => [row.name, row.passed, row.matched]), [['2호선 퇴근', false, '91%'], ['2호선 평시', false, '–'], ['2호선 출근', true, '–']]);
  assert.deepEqual(rows[0].cells[0], { bias: { text: '+12초', over: true }, middle: { text: '9', over: false }, tail: { text: '36초', over: true } });
  assert.deepEqual(rows[1].cells[0].tail, { text: '–', over: false });
});

test('학습: 버스 단계 · 오차로 보여 줄 날', () => {
  const score = (date, count) => ({ date, results: { pace: { gap30: { n: count, meanAbs: 62 } } } });
  assert.equal(busStep(undefined), 1); assert.equal(busStep({ pace: { routes: [{ name: '143', hours: 3 }] } }), 2); assert.equal(busStep({ scores: [score('2026-12-01', 5)] }), 3);
  assert.equal(busShown([score('2026-12-01', 1000), score('2026-12-02', 999)]).date, '2026-12-01'); assert.equal(busShown([]), undefined);
  assert.equal(meters({ n: 3, meanAbs: 62 }), '62m'); assert.equal(meters({ n: 0, meanAbs: 0 }), '–'); assert.equal(meters(undefined), '–');
});
