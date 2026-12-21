import test from 'node:test';
import assert from 'node:assert/strict';
import {
  period, periodStatus, PERIOD_LABEL, shown, pages, kstTime, kstToday, num, quickPublish, nextCardIndex, changed, compareRows, imageLicense, webUrl, hideError, NOTE_MAX,
  move, notShown, periodErrors, langLocked, textErrors, appText, BODY_MAX, changeLine, counted, fieldLabel, changeValue, changeReason, minutesLeft, sourceLabel, hasDraft, koShown, nameMatches, bySeason, textAction, draftLangs, seenAt, changedLangs, publishedTexts, putText, hiddenTexts,
} from '../src/data.mts';

// 나루 어드민 화면 규칙(data.mts) — 근거는 화면설계서 m-admin-storyboard.html 의 화면 ID · 계약 naru-server 08c25d8 docs/admin-api.md
const event = (over) => ({ id: 'cultureinfo:1', title: '재즈', category: 'concert', categoryOverridden: false, state: 'pending', startDate: '2027-01-01', endDate: '2027-01-02', place: '서울', region: null, source: 'cultureinfo', hasImage: false, reasons: [], queuedAt: null, ...over });
const banner = (over) => ({ id: 1, targetKind: 'event', targetId: 'e', target: { title: '재즈', hasImage: false, isPublic: true, image: null }, position: 1, startDate: '2026-12-01', endDate: '2026-12-31', status: 'live', takenDownAt: null, ...over });
const ref = { name: '창원시청', url: 'https://www.changwon.go.kr/' };

test('글자: 기간 · 빈 값 · 쪽 수 · 한국 시각 · 숫자 · 출처', () => {
  assert.equal(period('2027-04-12', '2027-04-14'), '4/12~4/14');
  assert.equal(period('2027-01-02', '2027-01-02'), '1/2');
  assert.equal(shown(null), '—'); assert.equal(shown('  '), '—'); assert.equal(shown('값'), '값');
  assert.equal(pages(0, 50), 1); assert.equal(pages(51, 50), 2);
  // UTC 15:30 = 한국 다음 날 00:30
  assert.equal(kstTime('2026-12-15T15:30:00.000Z'), '12/16 00:30');
  assert.equal(kstToday(new Date('2026-12-15T15:30:00.000Z')), '2026-12-16');
  assert.equal(num(null), '—'); assert.equal(num(1234), '1,234');
  assert.equal(sourceLabel(null), '—'); assert.equal(sourceLabel('모르는출처'), '모르는출처');
});

test('확인 대기(M-04): 상세 빈은 빠른 공개 없음 · 폰 한 장씩 다음 카드', () => {
  assert.equal(quickPublish(event({ reasons: ['detail_gap', 'date_changed'] })), false);
  assert.equal(quickPublish(event({ reasons: ['date_changed'] })), true);
  // 3장 중 가운데(1)를 처리 → 남은 2장의 1번 · 마지막(2)을 처리 → 앞 카드(1) · 다 처리 → 0
  assert.equal(nextCardIndex(1, 2), 1); assert.equal(nextCardIndex(2, 2), 1); assert.equal(nextCardIndex(0, 0), 0);
});

test('행사 검토(M-05): 지난 값이 있을 때만 비교 · 사진 조건 · 링크', () => {
  assert.equal(compareRows({ ...event(), previous: null }), null);
  const rows = compareRows({ ...event({ place: '부산' }), previous: { title: '재즈', category: 'concert', startDate: '2027-01-01', endDate: '2027-01-02', place: '서울' } });
  assert.deepEqual(rows.filter(changed).map((row) => row.label), ['장소']);
  assert.equal(changed({ label: '글', before: null, after: '' }), false);
  assert.equal(imageLicense({ url: 'u', thumbnailUrl: null, license: 'Type3', source: 'tourapi_kor' }), '공공누리 3유형');
  assert.equal(imageLicense({ url: 'u', thumbnailUrl: null, license: null, source: 'cultureinfo' }), null);
  assert.equal(webUrl('https://a.kr/x'), 'https://a.kr/x');
  assert.equal(webUrl('javascript:alert(1)'), null); assert.equal(webUrl('/상대'), null); assert.equal(webUrl('https://'), null);
});

test('숨기기(M-07): 이유 필수 · 기타는 한 줄 필수 · 50자', () => {
  assert.equal(hideError(null, ''), '이유를 골라 주세요');
  assert.equal(hideError('other', ' '), '기타는 이유를 한 줄 적어 주세요');
  assert.equal(hideError('duplicate', ''), null);
  assert.match(hideError('wrong', '가'.repeat(NOTE_MAX + 1)), /50자/);
});

test('홈 배너(M-10 · M-11): 순서 옮기기 · 앱에 안 나가는 까닭 · 기간', () => {
  assert.deepEqual(move([1, 2, 3], 1, -1), [2, 1, 3]);
  assert.deepEqual(move([1, 2, 3], 0, -1), [1, 2, 3]);
  const today = '2026-12-16';
  assert.equal(notShown(banner({ target: null }), new Map(), today), '대상이 사라졌어요');
  assert.equal(notShown(banner({ target: { title: 't', hasImage: false, isPublic: false, image: null } }), new Map(), today), '행사가 공개 상태가 아니에요');
  // 사진이 없어도 나간다(사용자 결정 12-16)
  assert.equal(notShown(banner(), new Map(), today), null);
  const spot = banner({ targetKind: 'season_spot', targetId: 's', target: { title: '단풍', hasImage: false, isPublic: true, image: null } });
  assert.equal(notShown(spot, new Map([['s', '2026-11-30']]), today), '계절 명소 기간이 끝났어요');
  assert.equal(notShown(spot, new Map([['s', '2027-01-30']]), today), null);
  assert.deepEqual(periodErrors('', '2026-12-20', today), ['노출 기간을 넣어 주세요']);
  assert.deepEqual(periodErrors('2026-12-20', '2026-12-19', today), ['끝나는 날이 시작보다 빨라요']);
  assert.deepEqual(periodErrors('2026-12-01', '2026-12-15', today), ['이미 지난 기간이에요']);
  assert.deepEqual(periodErrors('2026-12-01', '2026-12-16', today), []);
});

test('소개 글(M-14): 본문 · 참고한 곳 · 3유형은 한국어로만 · 앱 글은 한국어로 대신', () => {
  const ok = { body: '소개', refs: [ref], license: 'own' };
  assert.deepEqual(textErrors(ok, 'ko', false), []);
  assert.deepEqual(textErrors({ ...ok, body: ' ' }, 'en', false), ['소개 글을 써 주세요']);
  assert.match(textErrors({ ...ok, body: '가'.repeat(BODY_MAX + 1) }, 'ko', false)[0], /2,000자/);
  assert.deepEqual(textErrors({ ...ok, refs: [{ name: '', url: '' }] }, 'ko', false), ['참고한 곳을 하나 이상 넣어 주세요']);
  assert.equal(textErrors({ ...ok, refs: [{ name: '', url: 'https://a.kr' }] }, 'ko', false).length, 1);
  assert.equal(textErrors({ ...ok, refs: [{ name: '시청', url: 'a.kr' }] }, 'ko', false).length, 1);
  assert.equal(textErrors({ ...ok, refs: Array.from({ length: 11 }, () => ref) }, 'ko', false).length, 1);
  assert.deepEqual(textErrors({ ...ok, license: 'kogl3' }, 'en', false), ['공공누리 3유형 글은 번역해 올릴 수 없어요']);
  assert.deepEqual(textErrors({ ...ok, license: 'kogl3' }, 'ko', true), ['영어 · 일본어 글(확인 대기 포함)이 있어 3유형으로 바꿀 수 없어요 · 먼저 지워 주세요']);
  assert.equal(langLocked('kogl3', 'en'), true); assert.equal(langLocked('kogl3', 'ko'), false); assert.equal(langLocked(null, 'ja'), false);
  assert.deepEqual(appText({ ko: '한', en: '' }, 'en'), { text: '한', fallback: true });
  assert.deepEqual(appText({ ko: '한', en: 'E' }, 'en'), { text: 'E', fallback: false });
});

test('계절 명소 AI 초안(M-13 · M-14): 확인 대기 거르기 · 앱 소개는 공개 한국어만 · 공개 버튼', () => {
  const spot = (over) => ({ id: 'ss-a', title: '명소', region: null, startDate: '2027-01-01', endDate: '2027-01-02', texts: { ko: true, en: false, ja: false }, textStatus: { ko: 'public', en: null, ja: null }, images: { public: 0, draft: 0 }, ...over });
  assert.equal(hasDraft(spot()), false);
  assert.equal(hasDraft(spot({ textStatus: { ko: 'public', en: 'draft', ja: null } })), true);
  assert.equal(hasDraft(spot({ images: { public: 1, draft: 1 } })), true);
  assert.equal(koShown(spot()), true);
  // 한국어가 확인 대기면 앱에 소개가 안 나간다
  assert.equal(koShown(spot({ textStatus: { ko: 'draft', en: null, ja: null } })), false);
  // 고치지 않은 초안만 그대로 공개 · 고쳤거나 공개 글 · 새 글은 저장(PUT = 공개)
  assert.equal(textAction('draft', false), 'publish');
  assert.equal(textAction('draft', true), 'save');
  assert.equal(textAction('public', false), 'save');
  assert.equal(textAction(null, true), 'save');
});

test('보기만(M-16 · M-17 · M-18 · M-19): 수집 한 줄 · 센 날 · 변경 값 · 잠김 분', () => {
  assert.equal(changeLine(null), '새로 · 바뀜 · 사라짐 수는 셈 전이에요');
  assert.equal(changeLine({ previous: 1, current: 2, new: 3, dateChanged: 0, placeChanged: 0, changed: 4, goneEnded: 1, goneOther: 2 }), '새로 3 · 바뀜 4 · 사라짐 3');
  assert.equal(counted('2026-12-09', '2026-12-10'), false); assert.equal(counted('2026-12-10', '2026-12-10'), true); assert.equal(counted('2026-12-10', null), false);
  assert.equal(fieldLabel('text:en'), '소개 글(EN)'); assert.equal(fieldLabel('text_status:ja'), '소개 글 공개(日)'); assert.equal(fieldLabel('image_status'), '사진 공개'); assert.equal(fieldLabel('order'), '배너 순서'); assert.equal(fieldLabel('새칸'), '새칸');
  const change = (field) => ({ id: 1, at: '', operator: { id: 1, login: 'a' }, targetKind: 'event', targetId: 'e', targetName: 'n', field, before: null, after: null, reason: null });
  assert.equal(changeValue(change('state'), 'hidden'), '숨김');
  assert.equal(changeValue(change('category'), 'festival'), '축제');
  assert.equal(changeValue(change('period'), { startDate: '2026-12-01', endDate: '2026-12-31' }), '12/1~12/31');
  assert.equal(changeValue(change('order'), [3, 1, 2]), '3, 1, 2');
  assert.equal(changeReason('duplicate · 두 출처'), '중복 · 두 출처'); assert.equal(changeReason('wrong'), '잘못된 정보'); assert.equal(changeReason('그냥'), '그냥'); assert.equal(changeReason(null), null); assert.equal(changeReason('ai_draft'), 'AI 초안');
  assert.equal(changeValue(change('text:ko'), null), '—');
  assert.equal(changeValue(change('text:ko'), { body: '가'.repeat(31), refs: [], license: 'own' }), `${'가'.repeat(30)}…`);
  assert.equal(minutesLeft(540), 9); assert.equal(minutesLeft(61), 2); assert.equal(minutesLeft(0), 1);
});

test('전체 행사(M-09): 기간 표시 — 한국 날짜 오늘의 경계', () => {
  const today = '2026-12-17';
  assert.equal(periodStatus('2026-12-17', '2026-12-31', today), 'live');      // 오늘 시작
  assert.equal(periodStatus('2026-12-01', '2026-12-17', today), 'live');      // 오늘 끝
  assert.equal(periodStatus('2026-12-17', '2026-12-17', today), 'live');      // 하루짜리 오늘
  assert.equal(periodStatus('2026-12-01', '2026-12-16', today), 'ended');     // 어제 끝
  assert.equal(periodStatus('2026-12-18', '2026-12-31', today), 'scheduled'); // 내일 시작
  // 한국 자정 앞뒤 — 브라우저 시간대와 무관하게 UTC 15:00 에 날짜가 넘어간다
  assert.equal(periodStatus('2026-12-17', '2026-12-31', kstToday(new Date('2026-12-16T14:59:59.000Z'))), 'scheduled');
  assert.equal(periodStatus('2026-12-17', '2026-12-31', kstToday(new Date('2026-12-16T15:00:00.000Z'))), 'live');
  assert.deepEqual(PERIOD_LABEL, { live: '진행 중', scheduled: '예정', ended: '종료' });
});

test('계절 명소 묶음 공개: 본 updatedAt 그대로 · 없는 언어는 null · 바뀐 언어 가르기', () => {
  const text = (status, updatedAt) => ({ body: 'b', refs: [], license: 'own', status, author: 'ai', updatedAt });
  const texts = { ko: text('public', 't1'), en: text('draft', 't2'), ja: null };
  assert.deepEqual(draftLangs(texts), ['en']);
  assert.deepEqual(draftLangs({ ko: null, en: null, ja: null }), []);
  assert.deepEqual(seenAt(texts), { ko: 't1', en: 't2', ja: null });
  assert.deepEqual(changedLangs(texts, texts), []);
  assert.deepEqual(changedLangs(texts, { ...texts, en: text('draft', 't3'), ja: text('draft', 't4') }), ['en', 'ja']);
  assert.deepEqual(changedLangs(texts, { ...texts, ko: null }), ['ko']);
  // 누를 때 본 글만 공개로 — 그 사이 다시 읽은 초안은 그대로 확인 대기
  assert.equal(publishedTexts(texts, seenAt(texts)).en.status, 'public');
  assert.equal(publishedTexts({ ...texts, en: text('draft', 't3') }, seenAt(texts)).en.status, 'draft');
  assert.equal(publishedTexts(texts, seenAt(texts)).ja, null);
});

test('계절 명소 저장 뒤 updatedAt: 다시 읽은 글이 보낸 것과 같을 때만 서버 값', () => {
  const sent = { body: 'b', refs: [{ name: 'n', url: 'https://a.test/' }], license: 'own' };
  const fresh = { ...sent, status: 'public', author: 'operator', updatedAt: 'server' };
  assert.equal(putText(sent, fresh, 'now').updatedAt, 'server');
  assert.equal(putText(sent, null, 'now').updatedAt, 'now');
  assert.equal(putText(sent, { ...fresh, body: '다른 글' }, 'now').updatedAt, 'now');
  assert.equal(putText(sent, { ...fresh, status: 'draft' }, 'now').updatedAt, 'now');
  assert.equal(putText(sent, { ...fresh, license: 'kogl1' }, 'now').updatedAt, 'now');
  assert.equal(putText(sent, { ...fresh, refs: [] }, 'now').updatedAt, 'now');
  assert.equal(putText(sent, { ...fresh, refs: [{ name: 'n', url: 'https://b.test/' }] }, 'now').updatedAt, 'now');
});

test('계절 명소 409 뒤: 고치던 언어의 바뀐 서버 글은 따로 보인다', () => {
  const text = (updatedAt) => ({ body: updatedAt, refs: [], license: 'own', status: 'draft', author: 'ai', updatedAt });
  const before = { ko: text('k1'), en: text('e1'), ja: text('j1') };
  const after = { ko: text('k2'), en: text('e2'), ja: text('j1') };
  assert.deepEqual(hiddenTexts({}, before, after, lang => lang === 'en'), { en: text('e2') });
  assert.deepEqual(hiddenTexts({}, before, { ...before, en: null }, () => true), { en: null });
  assert.deepEqual(hiddenTexts({}, before, after, () => false), {});
  assert.deepEqual(hiddenTexts({ ja: text('j1') }, before, after, lang => lang === 'en'), { ja: text('j1'), en: text('e2') });
  assert.deepEqual(hiddenTexts({ en: text('e1') }, before, after, () => false), {});
});

test('계절 명소(M-13): 이름 검색 — 빈 칸이면 모두 · 앞뒤 빈칸 무시 · 없는 이름은 빠짐', () => {
  const spot = { id: 'ss-a', title: '여의도 윤중로 벚꽃', region: '서울', startDate: '2027-03-29', endDate: '2027-04-01', texts: { ko: false, en: false, ja: false }, textStatus: { ko: null, en: null, ja: null }, images: { public: 0, draft: 0 } };
  assert.equal(nameMatches(spot, ''), true);
  assert.equal(nameMatches(spot, '  윤중로 '), true);
  assert.equal(nameMatches(spot, '단풍'), false);
});

test('계절 명소(M-13): 계절 묶음 — 봄 · 여름 · 가을 · 겨울 순 · 모르는 계절은 맨 뒤 · 빈 계절은 빠짐 · 묶음 안은 받은 순서', () => {
  const spot = (id, season) => ({ id, title: id, region: null, startDate: '2027-01-01', endDate: '2027-01-02', ...(season === undefined ? {} : { season }), texts: { ko: false, en: false, ja: false }, textStatus: { ko: null, en: null, ja: null }, images: { public: 0, draft: 0 } });
  const groups = bySeason([spot('설산1', 'winter'), spot('모름1', null), spot('벚꽃1', 'spring'), spot('칸없음'), spot('설산2', 'winter'), spot('단풍1', 'autumn')]);
  assert.deepEqual(groups.map(group => [group.season, group.spots.map(item => item.id)]), [
    ['spring', ['벚꽃1']], ['autumn', ['단풍1']], ['winter', ['설산1', '설산2']], [null, ['모름1', '칸없음']],
  ]);
  assert.deepEqual(bySeason([]), []);
});
