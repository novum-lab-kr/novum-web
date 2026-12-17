import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, api, errorText, httpTransport, query, setOnUnauthorized, setTransport } from '../src/api.mts';

// 관리 API 부르기(api.mts) — 계약 naru-server 08c25d8 docs/admin-api.md 1절(문 · 머리말 · 오류 모양)
function respond(status, body) {
  if (body === undefined) return new Response(null, { status });
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
}

test('쿼리: 빈 값 · false 는 뺀다', () => {
  assert.equal(query({ state: '', page: 2, includeEnded: false, search: '재즈' }), '?page=2&search=%EC%9E%AC%EC%A6%88');
  assert.equal(query({ reason: null }), '');
});

test('httpTransport: /api 앞붙임 · 바꾸는 요청만 X-Naru-Admin · 오류 모양', async (t) => {
  const calls = [];
  let next = respond(200, { ok: 1 });
  t.mock.method(globalThis, 'fetch', async (url, init) => { calls.push({ url, init }); return next; });
  assert.deepEqual(await httpTransport('GET', '/banners'), { ok: 1 });
  assert.equal(calls[0].url, '/api/banners');
  assert.equal(calls[0].init.headers['X-Naru-Admin'], undefined);
  next = respond(204);
  assert.equal(await httpTransport('PUT', '/banners/order', { ids: [1] }), undefined);
  assert.equal(calls[1].init.headers['X-Naru-Admin'], '1');
  assert.equal(calls[1].init.body, '{"ids":[1]}');
  next = respond(429, { code: 'ADMIN_LOGIN_LOCKED', message: 'm', retryAfterSeconds: 540 });
  await assert.rejects(httpTransport('POST', '/auth/login', {}), (error) => error instanceof ApiError && error.code === 'ADMIN_LOGIN_LOCKED' && error.retryAfterSeconds === 540);
  // 웹 서버가 대신 답한 HTML(연결 전 /api) · 닿지 못함
  next = respond(502, '<html>bad gateway</html>');
  await assert.rejects(httpTransport('GET', '/dashboard'), (error) => error.code === 'NOT_API' && error.status === 502);
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline'); });
  await assert.rejects(httpTransport('GET', '/dashboard'), (error) => error.code === 'NETWORK' && error.status === 0);
});

test('api: 계약 경로 · 401 이면 로그인으로', async () => {
  const seen = [];
  let fail = null;
  setTransport(async (method, path, body) => { seen.push([method, path, body]); if (fail) throw fail; return {}; });
  await api.review('detail_gap', 2);
  await api.hide('cultureinfo:1', 'other', '메모');
  await api.order([3, 1]);
  await api.putText('ss-a', 'en', { body: 'b', refs: [], license: 'own' });
  // 계절 명소 AI 초안(계약 4a0e657 6절) — 글 그대로 공개 · 사진 공개 · 사진 지우기
  await api.publishTexts('ss-a', { ko: 't1', en: 't2', ja: null });
  await api.publishImage('ss-a', 41);
  await api.deleteImage('ss-a', 42);
  await api.publishImages('ss-a', [41, 43]);
  assert.deepEqual(seen.map(([method, path]) => `${method} ${path}`), ['GET /events/review?reason=detail_gap&page=2', 'POST /events/cultureinfo%3A1/hide', 'PUT /banners/order', 'PUT /season-spots/ss-a/texts/en',
    'POST /season-spots/ss-a/texts/publish', 'POST /season-spots/ss-a/images/41/publish', 'DELETE /season-spots/ss-a/images/42', 'POST /season-spots/ss-a/images/publish']);
  assert.deepEqual(seen[7][2], { ids: [41, 43] });
  assert.deepEqual(seen[1][2], { reason: 'other', note: '메모' });
  assert.deepEqual(seen[4][2], { updatedAt: { ko: 't1', en: 't2', ja: null } });
  // '.' · '..' 는 URL 정규화 때 경로를 접으니 보내기 전에 거절한다
  for (const bad of ['.', '..']) assert.throws(() => api.publish(bad), (error) => error instanceof ApiError && error.code === 'BAD_ID');
  assert.equal(seen.length, 8);
  let ended = 0;
  setOnUnauthorized(() => { ended += 1; });
  fail = new ApiError(401, 'ADMIN_UNAUTHORIZED', 'm');
  await assert.rejects(api.dashboard());
  assert.equal(ended, 1);
  setOnUnauthorized(null);
});

test('errorText: 3유형 409 는 서버 세 경우(영 · 일 저장 · 영 · 일 공개 · 한국어를 3유형으로)를 한 문구로', () => {
  const text = errorText(new ApiError(409, 'ADMIN_TEXT_KOGL3', '서버 문구'));
  assert.match(text, /한국어로만/);
  assert.match(text, /확인 대기 포함/);
  assert.match(text, /먼저 지워야 한국어를 3유형으로/);
  // 고친 초안의 [다시 시도] 막기 — 4xx 는 메시지 그대로
  assert.equal(errorText(new ApiError(409, 'TEXT_EDITED', '초안을 고쳤어요')), '초안을 고쳤어요');
});

test('errorText: 묶음 공개 409 — 그 사이 바뀐 글은 다시 읽고 공개하라는 문구', () => {
  assert.match(errorText(new ApiError(409, 'ADMIN_TEXT_CHANGED', 'm')), /바뀌었어요 .* 다시 공개/);
});
