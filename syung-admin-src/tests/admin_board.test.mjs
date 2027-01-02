import test from 'node:test';
import assert from 'node:assert/strict';
import { addProblem, loginText, logRow, passwordProblem } from '../src/admins_data.mts';
import { ApiError, api } from '../src/api.mts';
import { barHeights, lineDots, linePath } from '../src/charts_data.mts';
import { changeText, errorDays, lineErrors, totals } from '../src/home_data.mts';
import { dateTime, dayLabel, isoMoment, moment } from '../src/time.mts';

// 상황판의 셈: 시각 글자 · 그래프 자리 · 홈 · 관리자 계정
const AT = 1_800_000_000, NOW = AT * 1000;   // 2027-01-15 17:00 KST

test('시각: 오늘 · 다른 날 · 다른 해 · 없음', () => {
  assert.equal(moment(AT, NOW), '오늘 17:00'); assert.equal(moment(AT - 86400, NOW), '1월 14일 17:00');
  assert.equal(moment(AT - 20 * 86400, NOW), '12월 26일 17:00'); assert.equal(moment(AT - 320 * 86400, NOW), '2026년 3월 1일 17:00'); assert.equal(moment(null, NOW), '');
  assert.equal(moment(AT - 17 * 3600, NOW), '오늘 00:00');   // 한국 자정
  assert.equal(dateTime(AT * 1000), '1월 15일 17:00');
  assert.equal(dayLabel('2027-01-02'), '1월 2일');
  assert.equal(isoMoment('2027-01-15T09:05:00+09:00', NOW), '09:05'); assert.equal(isoMoment(null, NOW), '');
});

test('그래프: 막대 높이 · 선은 값이 없는 날에서 끊긴다', () => {
  assert.deepEqual(barHeights([0, 1, 100]), [1, 4, 100]); assert.deepEqual(barHeights([0, 0]), [1, 1]); assert.deepEqual(barHeights([]), []);
  const dots = lineDots([0, null, 10, 5], 0, 10);
  assert.deepEqual(dots, [{ x: 3, y: 90 }, null, { x: 65, y: 20 }, { x: 96, y: 55 }]);
  assert.equal(linePath(dots), 'M3 90M65 20L96 55');
  assert.deepEqual(lineDots([5], 5, 5), [{ x: 3, y: 90 }]);   // 값이 하나이거나 모두 같아도 나누지 않는다
});

test('홈: 합계 글자', () => {
  const rows = totals({ usage: [], tickets: { total: 1234, members: 300, alertsOn: 20 }, pushDevices: [{ platform: 'ios', count: 5 }, { platform: 'android', count: 2 }],
    rideShares: { active: 1, ended: [{ reason: 'arrived', count: 3 }] }, locationConsent: { agreed: 9, withdrawn: 1 } });
  assert.deepEqual(rows.map(row => row.value), ['1,234장', '7대', '지금 1건', '9명']);
  assert.equal(rows[1]?.note, 'iOS 5, Android 2'); assert.equal(rows[2]?.note, '최근 하루에 끝난 것: 도착 3');
});

test('홈: 학습 오차 흐름', () => {
  const days = errorDays([{ date: '2027-01-14', current: { mean: 20 } }, { date: '2027-01-15' }, { date: '2027-01-16', current: { mean: 18.5 } }]);
  assert.deepEqual(days, [{ day: '2027-01-13', seconds: 20 }, { day: '2027-01-15', seconds: 18.5 }]);   // 채점한 운행은 하루 앞
  assert.equal(changeText(days), '앞 채점보다 1.5초 줄음'); assert.equal(changeText(days.slice(0, 1)), ''); assert.equal(changeText([days[0], days[0]]), '앞 채점과 같음');
  assert.equal(lineErrors(undefined), null);
});

test('관리자 계정: 보내기 전 검사', () => {
  assert.equal(addProblem('민창', 'password', 'now'), ''); assert.equal(addProblem('a.b-c_1', 'password', 'now'), '');
  for (const name of ['a', '_ab', '가'.repeat(21), 'a b']) assert.match(addProblem(name, 'password', 'now'), /^이름은/);
  assert.match(addProblem('민창', '1234567', 'now'), /^첫 비밀번호는/); assert.match(addProblem('민창', 'x'.repeat(201), 'now'), /^첫 비밀번호는/);
  assert.match(addProblem('민창', 'password', ''), /내 지금 비밀번호/);
  assert.equal(passwordProblem('now', 'password', 'password'), ''); assert.match(passwordProblem('', 'password', 'password'), /^지금/);
  assert.match(passwordProblem('now', 'short', 'short'), /^새 비밀번호는/); assert.match(passwordProblem('now', 'password', 'passwore'), /서로 달라요/);
});

test('관리자 계정: 마지막 로그인 · 기록 줄', () => {
  assert.equal(loginText({ name: 'a', createdAt: null, lastLogin: null, me: false }, NOW), '로그인 기록 없음');
  assert.equal(loginText({ name: 'a', createdAt: null, lastLogin: AT, me: true }, NOW), '마지막 로그인 오늘 17:00');
  const row = { at: AT, actor: 'mc', action: 'logout', userId: 7, reason: '분실' };
  assert.deepEqual(logRow(row, ['mc'], NOW), { time: '오늘 17:00', who: 'mc', gone: false, what: '회원 7번 강제 로그아웃', reason: '분실' });
  assert.equal(logRow(row, [], NOW).gone, true); assert.equal(logRow({ ...row, actor: null }, [], NOW).who, '모름');
  assert.equal(logRow({ ...row, action: 'admin_add', userId: null, reason: '새이' }, ['mc'], NOW).what, '관리자 새이 추가');
  assert.equal(logRow({ ...row, action: 'admin_password', userId: null, reason: 'mc' }, ['mc'], NOW).what, '내 비밀번호 바꿈');
});

test('홈: 노선별 오차는 자료가 있는 칸만 센다', () => {
  const filled = { line: '2호선', window: '08:00-08:30', events: 10, arrive: { p90: 40 } };
  const blank = { line: '7호선', window: '13:00-13:30', events: 0, arrive: { p90: 50 } };
  const replay = windows => ({ days: [{ date: '2027-01-02', windows }] });
  const result = lineErrors(replay([filled, blank]));
  assert.equal(result.total, 1);
  assert.deepEqual(result.lines.map(item => item.line), ['2호선']);
  assert.equal(lineErrors(replay([blank])), null);
});

test('관리 API: 본문 없는 204 는 성공, 본문이 깨진 200 과 오류는 실패', async context => {
  const answer = response => context.mock.method(globalThis, 'fetch', async () => response);
  answer(new Response(null, { status: 204 }));
  await api('/bug-reports/20270115-0a1b2c3d', 'DELETE');
  answer(new Response('<html>', { status: 200 }));
  await assert.rejects(api('/status'), ApiError);
  answer(Response.json({ error: { code: 'not_found', message: '없는 신고예요' } }, { status: 404 }));
  await assert.rejects(api('/bug-reports/none', 'DELETE'), { message: '없는 신고예요', status: 404, code: 'not_found' });
});
