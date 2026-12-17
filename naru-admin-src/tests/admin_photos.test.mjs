import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, errorText } from '../src/api.mts';
import { PUBLISH_MAX, canPublishMany, checkLabels, imageLicense, photoSourceLabel, pickedDrafts, publishManyError, shotLabel } from '../src/data.mts';
import { demoTransport, resetDemo } from '../src/demo.mts';

// 계절 명소 사진 후보 — 옛 서버 응답(새 칸 없음)과 새 서버 응답(photographer · shotMonth · check)
const old = (over) => ({ id: 1, url: 'u', thumbnailUrl: 't', license: 'Type1', source: 'tourapi_kor', contentId: '1', placeName: '광교산', status: 'draft', ...over });
const fresh = (over) => old({ source: 'photo_gallery', thumbnailUrl: null, photographer: '홍길동', shotMonth: '2023-01', check: null, ...over });

test('여러 장 공개는 새 칸이 있는 서버에서만 · 안 본 사진(null)도 새 서버다', () => {
  assert.equal(canPublishMany([]), false);
  assert.equal(canPublishMany([old()]), false);
  assert.equal(canPublishMany([fresh()]), true);
});

test('출처 · 이용 조건 · 촬영 시기(월 모르면 연도만 · 칸이 없으면 없음)', () => {
  assert.equal(photoSourceLabel('tourapi_kor'), 'TourAPI');
  assert.equal(photoSourceLabel('photo_gallery'), '한국관광공사 포토코리아');
  assert.equal(imageLicense(fresh({ license: 'Type3' })), '공공누리 3유형');
  assert.deepEqual(['2023-01', '2013', null, undefined].map(shotLabel), ['2023년 1월 촬영', '2013년 촬영', null, null]);
});

test('AI 표시: 계절 넷 · 장소 · 같은 장면은 화면 번호로', () => {
  const images = [fresh({ id: 7 }), fresh({ id: 9 })];
  const check = (over) => ({ season: 'yes', place: 'yes', sameSceneAs: null, reason: '', ...over });
  assert.deepEqual(checkLabels(null, images), ['AI 안 봄']);
  assert.deepEqual(['yes', 'no', 'unsure'].map((season) => checkLabels(check({ season }), images)[0]), ['AI 계절 보임', 'AI 계절 안 보임', 'AI 계절 헷갈림']);
  assert.deepEqual(checkLabels(check({ sameSceneAs: 9 }), images), ['AI 계절 보임', '2번과 같은 장면']);
  assert.deepEqual(checkLabels(check({ sameSceneAs: 99 }), images), ['AI 계절 보임', '다른 사진과 같은 장면']);
  assert.deepEqual(checkLabels(check({ place: 'no' }), images), ['AI 계절 보임', '다른 곳으로 보임']);
});

test('보낼 사진: 고른 것 중 확인 대기로 남은 것만', () => {
  const images = [fresh({ id: 1 }), fresh({ id: 2, status: 'public' }), fresh({ id: 3 })];
  assert.deepEqual(pickedDrafts(images, new Set([3, 2, 1, 99])), [1, 3]);
});

test('여러 장 공개 404: 한 장도 공개되지 않았다고 알린다 · 다른 오류는 그대로', () => {
  assert.match(errorText(publishManyError(new ApiError(404, 'ADMIN_NOT_FOUND', '없는 사진'))), /한 장도 공개되지 않았어요/);
  for (const error of [new ApiError(404, 'NOT_API', 'm'), new ApiError(500, 'INTERNAL', 'm'), new Error('x')]) assert.equal(publishManyError(error), error);
});

test('demo: 옛 · 새 응답 · 많은 장수 · 여러 장 공개는 모두 되거나 하나도 안 되거나', async () => {
  resetDemo();
  const call = demoTransport(null);
  const imagesOf = async (id) => (await call('GET', `/season-spots/${id}`)).images;
  assert.equal(canPublishMany(await imagesOf('ss-snow-gwanggyosan')), false);
  const many = await imagesOf('ss-snow-gamaksan');
  assert.ok(many.length > 200 && canPublishMany(many));
  assert.ok(many.some((image) => image.thumbnailUrl === null) && many.some((image) => image.thumbnailUrl !== null));
  const path = '/season-spots/ss-snow-gamaksan/images/publish';
  await assert.rejects(call('POST', path, { ids: [501, 999999] }), (error) => error.status === 404);
  assert.deepEqual(await imagesOf('ss-snow-gamaksan'), many);
  await assert.rejects(call('POST', path, { ids: many.slice(0, PUBLISH_MAX + 1).map((image) => image.id) }), (error) => error.status === 400);
  await call('POST', path, { ids: [501, 502] });
  assert.deepEqual((await imagesOf('ss-snow-gamaksan')).filter((image) => image.status === 'public').map((image) => image.id), [501, 502, 506]);
  resetDemo();
});
