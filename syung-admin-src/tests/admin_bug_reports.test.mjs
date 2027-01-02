import test from 'node:test';
import assert from 'node:assert/strict';
import { dayText, pageInfo, memberText, facts, terms, rowNote, eventTime, kindName, eventText, placeText, eventRows, latestOnly, STALE } from '../src/bug_reports_data.mts';

// 관리 화면 '버그 신고'의 셈(admin/bug_reports.tsx 가 그린다) — 응답 모양은 슝 server/services/bug_reports.py
const AT = 1_800_000_000;   // 2027-01-15 17:00 KST
const MS = AT * 1000;

test('버그 신고: 날짜 · 쪽', () => {
  assert.equal(dayText('20270115'), '1월 15일'); assert.equal(dayText('20261231', '2027'), '2026년 12월 31일'); assert.equal(dayText('2027'), '2027');
  const body = { day: '20270115', days: ['20270115'], total: 120, page: 1, pageSize: 50, reports: [] };
  assert.deepEqual(pageInfo(body), { text: '120건 · 1 / 3쪽', prev: false, next: true });
  assert.deepEqual(pageInfo({ ...body, page: 3 }), { text: '120건 · 3 / 3쪽', prev: true, next: false });
  assert.deepEqual(pageInfo({ ...body, total: 0 }), { text: '0건 · 1 / 1쪽', prev: false, next: false });
});

test('버그 신고: 앱 정보 · 회원', () => {
  assert.equal(memberText(7), '7번'); assert.equal(memberText(null), '로그인 안 함');
});

test('버그 신고: 상세 칸', () => {
  const report = { id: '20270115-0a1b2c3d', at: AT, memberId: null, text: '눌러도 안 열려요', privacyVersion: '2026-12-22',
    location: false, app: { version: '1.4.0', lang: 'ko' }, log: [{ t: MS, k: 'tap', id: 'menu' }] };
  assert.deepEqual(facts(report), [['앱', '1.4.0'], ['기기', '기록 없음'], ['언어와 지도', '한국어'], ['위치', '보내지 않음']]);
  assert.deepEqual(terms(report), [['처리방침 판', '2026-12-22'], ['위치약관 판', '기록 없음']]);
  const full = { ...report, location: true, locationTermsVersion: 'v3', app: { version: '1.4.0', build: '52', os: 'ios', osVersion: '18.1', model: 'iPhone15,2', lang: 'ko', mapMode: 'joseon' } };
  assert.deepEqual(facts(full), [['앱', '1.4.0, 빌드 52'], ['기기', 'iPhone15,2, iOS 18.1'], ['언어와 지도', '한국어, 조선 지도'], ['위치', '같이 보냄']]);
  assert.equal(terms(full)[1]?.[1], 'v3');
});

test('버그 신고: 목록 둘째 줄(안 봄은 seenAt 이 null 이거나 칸이 없을 때)', () => {
  const row = { id: '20270115-0a1b2c3d', at: AT, text: '안 열려요', app: { version: '1.4.0', os: 'ios' }, events: 1, memberId: 7, location: false, privacyVersion: '' };
  assert.equal(rowNote(row, MS), '안 봄, 오늘 17:00, iOS 1.4.0, 7번');
  assert.equal(rowNote({ ...row, seenAt: null }, MS), '안 봄, 오늘 17:00, iOS 1.4.0, 7번');
  assert.equal(rowNote({ ...row, seenAt: AT, memberId: null }, MS), '오늘 17:00, iOS 1.4.0');
});

test('버그 신고: 사건 글자(종류마다)', () => {
  assert.equal(eventTime(MS + 5_000), '01. 15. 17:00:05');
  assert.equal(kindName('stall'), '멈춤'); assert.equal(kindName('new'), 'new');
  assert.equal(eventText({ t: MS, k: 'app', state: 'bg' }), '뒤로');
  assert.equal(eventText({ t: MS, k: 'screen', name: 'Settings', op: 'open' }), 'Settings · 열림');
  assert.equal(eventText({ t: MS, k: 'tap', id: 'report.send' }), 'report.send');
  assert.equal(eventText({ t: MS, k: 'nav', op: 'back' }), '뒤로');
  assert.equal(eventText({ t: MS, k: 'stall', where: 'web', ms: 1500 }), 'web · 1,500ms');
  assert.equal(eventText({ t: MS, k: 'error', src: 'app', msg: 'TypeError' }), 'app · TypeError');
  assert.equal(eventText({ t: MS, k: 'ride', phase: 'riding', line: '2호선', station: '시청' }), 'riding · 2호선 · 시청');
  assert.equal(eventText({ t: MS, k: 'net', path: '/api/live', status: 0, ms: 3000 }), '/api/live · 0 · 3,000ms');
  assert.equal(eventText({ t: MS, k: 'mode', name: 'joseon' }), 'joseon');
  assert.equal(eventText({ t: MS, k: 'mem' }), ''); assert.equal(eventText({ t: MS, k: 'other' }), '');
  assert.equal(eventText({ t: MS, k: 'screen', name: 'Map', op: 'peek' }), 'Map · peek');   // 모르는 값은 그대로
  // 원형 이름은 표 값이 아니다 — 글자 그대로
  for (const key of ['__proto__', 'constructor', 'toString']) {
    assert.equal(kindName(key), key);
    assert.equal(eventText({ t: MS, k: 'app', state: key }), key);
    assert.equal(eventText({ t: MS, k: 'nav', op: key }), key);
  }
});

test('버그 신고: 좌표 · 사건 표(폰 시각 차례)', () => {
  assert.equal(placeText({ t: MS, k: 'gps', lat: 37.56631, lng: 126.97794, acc: 12.5 }), '37.56631, 126.97794 ±12.5m');
  assert.equal(placeText({ t: MS, k: 'ride', lat: 37.5, lng: 127 }), '37.5, 127');
  assert.equal(placeText({ t: MS, k: 'tap', id: 'x' }), '');
  const rows = eventRows([
    { t: MS + 2_000, k: 'error', src: 'web', msg: 'boom', stack: 'at a\nat b', n: 3 },
    { t: MS, k: 'gps', lat: 37.5, lng: 127, acc: 5 },
  ]);
  assert.deepEqual(rows, [
    { time: '01. 15. 17:00:00', kind: '위치', text: '', place: '37.5, 127 ±5m', count: '', stack: '', failed: false },
    { time: '01. 15. 17:00:02', kind: '오류', text: 'web · boom', place: '', count: '×3', stack: 'at a\nat b', failed: true },
  ]);
});

test('버그 신고: 늦게 온 응답은 버린다(A 열고 곧바로 B)', async () => {
  const later = () => { let done; const promise = new Promise((resolve, reject) => { done = { resolve, reject } }); return { promise, ...done } };
  const opening = latestOnly();
  const first = later(), second = later();
  const replyA = opening('A', () => first.promise);
  const replyB = opening('B', () => second.promise);
  second.resolve('B 내용'); first.resolve('A 내용');   // B 가 먼저, A 가 늦게 온다
  assert.equal(await replyB, 'B 내용');
  assert.equal(await replyA, STALE);
  // 늦게 온 오류도 지금 화면을 덮지 않는다 · 지금 고른 것의 오류는 그대로 던진다
  const third = later(), fourth = later();
  const staleError = opening('C', () => third.promise);
  const currentError = opening('D', () => fourth.promise);
  third.reject(new Error('C 실패')); fourth.reject(new Error('D 실패'));
  assert.equal(await staleError, STALE);
  await assert.rejects(currentError, /D 실패/);
});
