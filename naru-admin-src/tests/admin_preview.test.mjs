import test from 'node:test';
import assert from 'node:assert/strict';
import { readPreview, link } from '../src/preview.mts';

// 관리 API 연결 전 미리보기(?demo · ?state=) — 링크에 demo 만 이어 붙는다
test('미리보기: 주소 읽기', () => {
  assert.deepEqual(readPreview(''), { demo: false, state: null });
  assert.deepEqual(readPreview('?demo'), { demo: true, state: null });
  assert.deepEqual(readPreview('?demo&state=empty'), { demo: true, state: 'empty' });
  assert.deepEqual(readPreview('?state=nope'), { demo: false, state: null });
});

test('미리보기: 링크', () => {
  assert.equal(link('./pending.html', { demo: false, state: null }), './pending.html');
  assert.equal(link('./pending.html', { demo: true, state: 'error' }), './pending.html?demo');
  assert.equal(link('./review.html', { demo: true, state: null }, { id: 'e1' }), './review.html?id=e1&demo');
  assert.equal(link('./review.html', { demo: false, state: null }, { id: 'a b' }), './review.html?id=a+b');
});
