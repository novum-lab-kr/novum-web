// 나루 어드민 — 화면 규칙과 글자(그리기는 *.tsx). Node 시험이 읽도록 .mts 에 둔다.
// 값의 모양은 관리 API 계약(contract.mts · naru-server 4a0e657 docs/admin-api.md)을 그대로 쓴다.
// 규칙의 근거는 화면설계서 docs/knowledge/items/naru/sketches/m-admin-storyboard.html(화면 ID M-xx) · admin-plan.md 4절.
import type { Banner, Category, ChangeCounts, ChangeItem, EventDetail, EventImage, EventListItem, EventState, HideReason, Lang, ReviewReason, RunStatus, Season, SpotImage, SpotImageCheck, SpotListItem, SpotRef, SpotStatus, SpotText, SpotTextInput, TextLicense } from './contract.mts'
import { HIDE_REASONS, LANGS, SEASONS } from './contract.mts'
import { ApiError } from './api.mts'

// ── 글자 ──────────────────────────────────────────────
export const STATE_LABEL: Record<EventState, string> = { public: '공개', hidden: '숨김', pending: '확인 대기' }
export const REASON_LABEL: Record<ReviewReason, string> = { detail_gap: '상세 빈', date_changed: '날짜 바뀜', place_changed: '장소 바뀜', ai_category: '분류 애매' }
// 사유 띠 한 줄(M-05)
export const REASON_NOTE: Record<ReviewReason, string> = {
  detail_gap: '소개 글과 쓸 사진이 둘 다 없어요',
  date_changed: '수집에서 날짜가 바뀌었어요',
  place_changed: '수집에서 장소가 바뀌었어요',
  ai_category: 'AI 가 종류를 붙인 행사예요',
}
export const CATEGORY_LABEL: Record<Category, string> = { concert: '콘서트', performance: '공연', festival: '축제', exhibition: '전시' }
// 출처 이름 — 행사 넷 + 전통 관광 장소(수집 현황에만 나온다) · 모르는 이름은 그대로
const SOURCE_LABEL: Record<string, string> = {
  tourapi_kor: 'TourAPI(국문)', tourapi_eng: 'TourAPI(영문)', cultureinfo: '문화포털', festival_std: '축제 표준데이터',
  tourapi_kor_place: 'TourAPI 장소(국문)', tourapi_eng_place: 'TourAPI 장소(영문)', tourapi_jpn_place: 'TourAPI 장소(일문)',
}
export const sourceLabel = (source: string | null): string => source == null ? '—' : SOURCE_LABEL[source] ?? source
export const HIDE_REASON_LABEL: Record<HideReason, string> = { ended: '끝남', duplicate: '중복', wrong: '잘못된 정보', other: '기타' }
export const LANG_LABEL: Record<Lang, string> = { ko: '한', en: 'EN', ja: '日' }
export const LANG_NAME: Record<Lang, string> = { ko: '한국어', en: '영어', ja: '일본어' }
// 계절 명소 글 · 사진 상태 — 확인 대기 = AI 초안(앱에 안 나감 · 계약 6절)
export const SPOT_STATUS_LABEL: Record<SpotStatus, string> = { draft: '확인 대기', public: '공개' }
export const TEXT_LICENSE_LABEL: Record<TextLicense, string> = { own: '직접 씀', kogl1: '공공누리 1유형', kogl3: '공공누리 3유형' }
export const RUN_STATUS_LABEL: Record<RunStatus, string> = { running: '도는 중', success: '성공', partial: '일부 실패', failed: '실패' }

// ── 날짜 · 숫자 ───────────────────────────────────────
// 'YYYY-MM-DD' → 'M/D'
export function monthDay(iso: string): string {
  const [, month, day] = iso.split('-')
  return `${Number(month)}/${Number(day)}`
}
// 기간 'M/D~M/D' · 하루면 한 번만
export const period = (start: string, end: string): string => start === end ? monthDay(start) : `${monthDay(start)}~${monthDay(end)}`

// 서버 시각(UTC ISO) → 한국 시각 'M/D HH:mm'
export function kstTime(iso: string): string {
  const date = new Date(Date.parse(iso) + 9 * 3600_000)
  if (Number.isNaN(date.getTime())) return iso
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getUTCMonth() + 1}/${date.getUTCDate()} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`
}
// 지금 한국 날짜 'YYYY-MM-DD'
export const kstToday = (now: Date = new Date()): string => new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10)

// 행사 기간이 오늘(한국 날짜)에 걸리는지 — 종료일 < 오늘 = 종료 · 시작일 > 오늘 = 예정 · 그 밖 = 진행 중(naru-server src/admin/events.ts 와 같은 기준)
export type PeriodStatus = 'live' | 'scheduled' | 'ended'
export const PERIOD_LABEL: Record<PeriodStatus, string> = { live: '진행 중', scheduled: '예정', ended: '종료' }
export function periodStatus(start: string, end: string, today: string): PeriodStatus {
  if (end < today) return 'ended'
  return start > today ? 'scheduled' : 'live'
}

export const num = (value: number | null | undefined): string => value == null ? '—' : value.toLocaleString('ko-KR')
export const shown = (value: string | null | undefined): string => value?.trim() ? value : '—'
export const pages = (total: number, pageSize: number): number => Math.max(1, Math.ceil(total / pageSize))

// ── 행사 ──────────────────────────────────────────────
// 확인 대기에서 바로 [공개] 할 수 있나 — "상세 빈" 은 검토에서만(M-04 제안)
export const quickPublish = (row: EventListItem): boolean => !row.reasons.includes('detail_gap')

// 폰 한 장씩 처리(M-04 제안): 지금 카드를 처리하면 목록에서 빠지고, 같은 자리의 다음 카드를 보인다 — 마지막이면 앞 카드
export function nextCardIndex(index: number, totalAfter: number): number {
  if (totalAfter <= 0) return 0
  return Math.min(index, totalAfter - 1)
}

// 행사 검토 비교 표 한 칸(M-05) — 지난 값 | 지금 값
export interface CompareRow { label: string; before: string | null; after: string | null }
export const changed = (row: CompareRow): boolean => (row.before ?? '') !== (row.after ?? '')
// 날짜 · 장소가 바뀌어 확인 대기일 때만 지난 값(previous)이 있다 — 없으면 한 줄(지금 값)만 그린다
export function compareRows(event: EventDetail): CompareRow[] | null {
  const before = event.previous
  if (!before) return null
  return [
    { label: '이름', before: before.title, after: event.title },
    { label: '기간', before: `${before.startDate} ~ ${before.endDate}`, after: `${event.startDate} ~ ${event.endDate}` },
    { label: '장소', before: before.place, after: event.place },
    { label: '종류', before: CATEGORY_LABEL[before.category], after: CATEGORY_LABEL[event.category] },
  ]
}

// 사진 이용 조건 — TourAPI 구분(Type1 · Type3)만 공공누리 유형으로 읽는다 · 그 밖은 확인 필요
export function imageLicense(image: EventImage | null): string | null {
  const match = /^Type(\d)$/.exec(image?.license ?? '')
  return match ? `공공누리 ${match[1]}유형` : null
}

// 원본으로 갈 수 있는 링크 — http(s) 절대 주소만(서버 값을 그대로 href 에 넣지 않는다)
export function webUrl(value: string | null | undefined): string | null {
  if (!value || !/^https?:\/\/\S+$/i.test(value)) return null
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname ? url.href : null
  } catch {
    return null
  }
}

// 숨기기 이유(M-07) — 이유 넷 · "기타"면 한 줄 필수 · 50자
export const NOTE_MAX = 50
export function hideError(reason: HideReason | null, note: string): string | null {
  if (!reason) return '이유를 골라 주세요'
  if ([...note.trim()].length > NOTE_MAX) return `${NOTE_MAX}자까지 쓸 수 있어요`
  if (reason === 'other' && !note.trim()) return '기타는 이유를 한 줄 적어 주세요'
  return null
}

// ── 홈 배너 ───────────────────────────────────────────
// 순서 ↑ ↓(M-10 제안) — 한 칸 옮긴 새 배열 · 끝을 넘으면 그대로
export function move<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return list
  const next = [...list]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item as T)
  return next
}

// 앱 홈에 안 나가는 까닭(M-10) — 사진은 없어도 나간다(사용자 결정 12-16 · 앱은 종류 그림)
// spotEnds: 계절 명소 id → 끝 날짜(끝난 명소는 앱에 안 나간다)
export function notShown(banner: Banner, spotEnds: Map<string, string>, today: string): string | null {
  if (!banner.target) return '대상이 사라졌어요'
  if (banner.targetKind === 'event' && !banner.target.isPublic) return '행사가 공개 상태가 아니에요'
  const spotEnd = banner.targetKind === 'season_spot' ? spotEnds.get(banner.targetId) : undefined
  if (spotEnd && spotEnd < today) return '계절 명소 기간이 끝났어요'
  return null
}

// 배너 기간(M-11) — 비면 저장할 수 있다 · 지난 기간은 서버도 400
export function periodErrors(start: string, end: string, today: string): string[] {
  if (!start || !end) return ['노출 기간을 넣어 주세요']
  if (end < start) return ['끝나는 날이 시작보다 빨라요']
  if (end < today) return ['이미 지난 기간이에요']
  return []
}

// ── 계절 명소 소개 글 ─────────────────────────────────
export const BODY_MAX = 2000
export const REFS_MAX = 10
// 3유형은 한국어로만(번역도 변경 · 서버 409 ADMIN_TEXT_KOGL3) — 한국어가 3유형이면 영·일을 쓸 수 없다
export const langLocked = (koLicense: TextLicense | null, lang: Lang): boolean => koLicense === 'kogl3' && lang !== 'ko'

export interface TextForm { body: string; refs: SpotRef[]; license: TextLicense }
export function textErrors(form: TextForm, lang: Lang, otherLangsWritten: boolean): string[] {
  const errors: string[] = []
  if (!form.body.trim()) errors.push('소개 글을 써 주세요')
  if ([...form.body.trim()].length > BODY_MAX) errors.push(`소개 글은 ${BODY_MAX.toLocaleString('ko-KR')}자까지예요`)
  const refs = form.refs.filter(ref => ref.name.trim() || ref.url.trim())
  if (!refs.length) errors.push('참고한 곳을 하나 이상 넣어 주세요')
  if (refs.length > REFS_MAX) errors.push(`참고한 곳은 ${REFS_MAX}개까지예요`)
  for (const ref of refs) {
    if (!ref.name.trim()) errors.push(`참고한 곳 이름을 넣어 주세요: ${ref.url.trim()}`)
    if (!webUrl(ref.url.trim())) errors.push(`링크 모양이 아니에요: ${ref.url.trim() || ref.name.trim()}`)
  }
  if (form.license === 'kogl3' && lang !== 'ko') errors.push('공공누리 3유형 글은 번역해 올릴 수 없어요')
  // 확인 대기 글도 「있음」으로 본다(계약 6절)
  if (form.license === 'kogl3' && lang === 'ko' && otherLangsWritten) errors.push('영어 · 일본어 글(확인 대기 포함)이 있어 3유형으로 바꿀 수 없어요 · 먼저 지워 주세요')
  return errors
}

// 확인 대기(AI 초안) 글이나 사진이 있는 명소(M-13 거르기)
export const hasDraft = (spot: SpotListItem): boolean => LANGS.some(lang => spot.textStatus[lang] === 'draft') || spot.images.draft > 0
// 이름 검색(M-13) — 한국어 이름에 친 글자가 들어 있나 · 빈 칸이면 모두 · 앞뒤 빈칸은 무시
export const nameMatches = (spot: SpotListItem, typed: string): boolean => spot.title.includes(typed.trim())
// 계절 묶음(M-13) — 봄 · 여름 · 가을 · 겨울 순, 계절을 모르는(칸이 없거나 null) 명소는 맨 뒤 · 명소가 없는 계절은 뺀다 · 묶음 안은 받은 순서(시작일 순)
export const SEASON_NAME: Record<Season, string> = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' }
export interface SeasonGroup { season: Season | null; spots: SpotListItem[] }
export const bySeason = (spots: SpotListItem[]): SeasonGroup[] => {
  const groups: SeasonGroup[] = [...SEASONS, null].map(season => ({ season, spots: [] }))
  for (const spot of spots) groups.find(group => group.season === (spot.season ?? null))?.spots.push(spot)
  return groups.filter(group => group.spots.length)
}
// 앱에 소개가 나가나 — 공개된 한국어 글이 있어야 한다(확인 대기는 안 나감 · 계약 6절)
export const koShown = (spot: SpotListItem): boolean => spot.textStatus.ko === 'public'
// 소개 글 아래 버튼(M-14) — 확인 대기 초안을 고치지 않았으면 그대로 공개(POST publish) · 고쳤거나 공개 글 · 새 글이면 저장(PUT = 공개)
export const textAction = (status: SpotStatus | null, dirty: boolean): 'publish' | 'save' => status === 'draft' && !dirty ? 'publish' : 'save'

// 묶음 공개(명소마다 한 번) — 보낼 값은 화면에서 본 updatedAt 그대로 · 글이 없는 언어는 null
type SeenTexts = Record<Lang, SpotText | null>
export const draftLangs = (texts: SeenTexts): Lang[] => LANGS.filter(lang => texts[lang]?.status === 'draft')
export const seenAt = (texts: SeenTexts): Record<Lang, string | null> => ({ ko: texts.ko?.updatedAt ?? null, en: texts.en?.updatedAt ?? null, ja: texts.ja?.updatedAt ?? null })
export const changedLangs = (before: SeenTexts, after: SeenTexts): Lang[] => LANGS.filter(lang => (before[lang]?.updatedAt ?? null) !== (after[lang]?.updatedAt ?? null))
// 다시 읽었는데 입력에 가려 안 보이는 글 — 고치던 언어 중 서버 글이 바뀐 것(null = 서버에서 지워짐). 먼저 가려 둔 것은 더 바뀌기 전까지 둔다
export type HiddenTexts = Partial<Record<Lang, SpotText | null>>
export function hiddenTexts(prev: HiddenTexts, before: SeenTexts, after: SeenTexts, dirty: (lang: Lang) => boolean): HiddenTexts {
  const next = { ...prev }
  for (const lang of changedLangs(before, after)) {
    if (dirty(lang)) next[lang] = after[lang]
    else delete next[lang]
  }
  return next
}
// 공개된 뒤 화면 값 — 누를 때 본 글만 공개로(그 사이 다시 읽은 글은 그대로 둔다)
export function publishedTexts(texts: SeenTexts, seen: Record<Lang, string | null>): SeenTexts {
  const next = { ...texts }
  for (const lang of LANGS) {
    const text = texts[lang]
    if (text && text.updatedAt === seen[lang]) next[lang] = { ...text, status: 'public' }
  }
  return next
}
// 저장(PUT) 뒤 화면 값 — 다시 읽은 글이 보낸 것과 같을 때만 서버 updatedAt 을 받는다(다르면 안 본 글이라 다음 묶음 공개가 409 로 막힌다)
export function putText(sent: SpotTextInput, fresh: SpotText | null, now: string): SpotText {
  const same = fresh?.status === 'public' && fresh.body === sent.body && fresh.license === sent.license
    && fresh.refs.length === sent.refs.length && fresh.refs.every((ref, index) => ref.name === sent.refs[index]?.name && ref.url === sent.refs[index]?.url)
  return { ...sent, status: 'public', author: 'operator', updatedAt: same ? fresh.updatedAt : now }
}

// ── 계절 명소 사진 후보 ───────────────────────────────
export const PHOTOS_PER_PAGE = 24
// 한 번에 공개할 수 있는 장수(서버 1~100)
export const PUBLISH_MAX = 100
const PHOTO_SOURCE_LABEL: Record<string, string> = { tourapi_kor: 'TourAPI', photo_gallery: '한국관광공사 포토코리아' }
export const photoSourceLabel = (source: string): string => PHOTO_SOURCE_LABEL[source] ?? source
// 촬영 시기 — '2023-01' → '2023년 1월' · '2013'(월 모름) → '2013년'
export function shotLabel(shotMonth: string | null | undefined): string | null {
  if (!shotMonth) return null
  const [year, month] = shotMonth.split('-')
  return month ? `${year}년 ${Number(month)}월 촬영` : `${year}년 촬영`
}
// 여러 장 공개 길이 있는 서버인가 — 같이 들어온 check 칸(null 이어도 있음)으로 안다
export const canPublishMany = (images: SpotImage[]): boolean => images.some(image => image.check !== undefined)
// 보낼 사진 — 고른 것 중 아직 확인 대기로 남아 있는 것(한 장씩 공개 · 버린 것은 빠진다)
export const pickedDrafts = (images: SpotImage[], chosen: ReadonlySet<number>): number[] => images.filter(image => image.status === 'draft' && chosen.has(image.id)).map(image => image.id)
// AI 판정 표시 — 같은 장면은 화면 번호로(그 사진이 목록에 없으면 번호 없이)
export function checkLabels(check: SpotImageCheck | null, images: SpotImage[]): string[] {
  if (!check) return ['AI 안 봄']
  const labels = [{ yes: 'AI 계절 보임', no: 'AI 계절 안 보임', unsure: 'AI 계절 헷갈림' }[check.season]]
  if (check.place !== 'yes') labels.push(check.place === 'no' ? '다른 곳으로 보임' : '같은 곳인지 헷갈림')
  if (check.sameSceneAs !== null) {
    const index = images.findIndex(image => image.id === check.sameSceneAs)
    labels.push(index < 0 ? '다른 사진과 같은 장면' : `${index + 1}번과 같은 장면`)
  }
  return labels
}
// 여러 장 공개의 404 — 아무것도 공개되지 않았다고 알린다
export const publishManyError = (error: unknown): unknown => error instanceof ApiError && error.status === 404 && error.code !== 'NOT_API'
  ? new ApiError(404, 'IMAGES_MISSING', '고른 사진 중 없어진 것이 있어 한 장도 공개되지 않았어요 · 목록을 확인하고 다시 공개해 주세요')
  : error

// 앱이 실제로 보일 글(M-15) — 그 언어 글이 없으면 한국어
export function appText(bodies: Partial<Record<Lang, string>>, lang: Lang): { text: string | null; fallback: boolean } {
  const own = bodies[lang]?.trim()
  if (own) return { text: own, fallback: false }
  const korean = bodies.ko?.trim()
  return { text: korean || null, fallback: lang !== 'ko' }
}

// ── 보기만 ────────────────────────────────────────────
// 수집 하루 변화 한 줄 — 1단계 전 수집이면 셈이 없다
export const changeLine = (changes: ChangeCounts | null): string => changes
  ? `새로 ${num(changes.new)} · 바뀜 ${num(changes.changed)} · 사라짐 ${num(changes.goneEnded + changes.goneOther)}`
  : '새로 · 바뀜 · 사라짐 수는 셈 전이에요'

// 회원 통계(M-17) — 셈을 시작한 날 앞은 「세기 전」
export const counted = (day: string, since: string | null): boolean => since != null && day >= since

// 변경 이력(M-18) — 고친 칸 이름과 전 · 후 값을 사람 말로
const FIELD_LABEL: Record<string, string> = { state: '상태', category: '종류', banner: '배너 등록', period: '노출 기간', take_down: '내림', order: '배너 순서', image: '사진', image_status: '사진 공개' }
export function fieldLabel(field: string): string {
  const text = /^text:(ko|en|ja)$/.exec(field)
  if (text) return `소개 글(${LANG_LABEL[text[1] as Lang]})`
  const status = /^text_status:(ko|en|ja)$/.exec(field)
  if (status) return `소개 글 공개(${LANG_LABEL[status[1] as Lang]})`
  return FIELD_LABEL[field] ?? field
}
export function changeValue(change: ChangeItem, value: unknown): string {
  if (value == null) return '—'
  if (change.field === 'state' && typeof value === 'string' && value in STATE_LABEL) return STATE_LABEL[value as EventState]
  if (change.field === 'category' && typeof value === 'string' && value in CATEGORY_LABEL) return CATEGORY_LABEL[value as Category]
  if (change.field === 'take_down' && typeof value === 'string') return kstTime(value)
  if ((change.field === 'image_status' || change.field.startsWith('text_status:')) && (value === 'draft' || value === 'public')) return SPOT_STATUS_LABEL[value]
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (typeof record.startDate === 'string' && typeof record.endDate === 'string') return period(record.startDate, record.endDate)
    // 사진(AI 초안 넣기 · 지우기) — 가져온 관광지 이름
    if (change.field === 'image' && typeof record.placeName === 'string') return `${record.placeName} 사진`
    if (typeof record.body === 'string') return [...record.body].length > 30 ? `${[...record.body].slice(0, 30).join('')}…` : record.body
    return JSON.stringify(value)
  }
  return String(value)
}

// 변경 이유 — 숨김이면 서버가 "<이유 코드> · 한 줄" 로 준다(계약 7절) → 이유 코드만 한글로
export function changeReason(reason: string | null): string | null {
  if (!reason) return null
  // AI 초안을 넣은 기록(운영자 naru-ai · 계약 7절)
  if (reason === 'ai_draft') return 'AI 초안'
  const [code, ...rest] = reason.split(' · ')
  const label = HIDE_REASONS.find(item => item === code)
  return label ? [HIDE_REASON_LABEL[label], ...rest].join(' · ') : reason
}

// 로그인 잠김(M-19) — 남은 분(올림 · 최소 1)
export const minutesLeft = (seconds: number): number => Math.max(1, Math.ceil(seconds / 60))
