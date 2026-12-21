// 나루 관리 API 계약 — naru-server main 4a0e657 docs/admin-api.md(#12 계절 명소 AI 초안 · 사진)(모양의 정본은 서버 src/admin/*.ts).
// 화면은 같은 호스트의 /api/… 를 부르고, 웹 서버(Caddy)가 naru-server /admin/… 으로 넘긴다(api.mts).
// 계약이 바뀌면 naru-server 가 알려 주는 대로 여기를 먼저 고친다.

// ── 공통 ──────────────────────────────────────────────
export interface ApiErrorBody { code: string; message: string; retryAfterSeconds?: number }
export interface Operator { id: number; login: string }

// ── 행사 ──────────────────────────────────────────────
export const CATEGORIES = ['concert', 'festival', 'exhibition', 'performance'] as const
export type Category = (typeof CATEGORIES)[number]
export const EVENT_SOURCES = ['tourapi_kor', 'tourapi_eng', 'cultureinfo', 'festival_std'] as const
export type EventSource = (typeof EVENT_SOURCES)[number]
export const REVIEW_REASONS = ['detail_gap', 'date_changed', 'place_changed', 'ai_category'] as const
export type ReviewReason = (typeof REVIEW_REASONS)[number]
export const HIDE_REASONS = ['ended', 'duplicate', 'wrong', 'other'] as const
export type HideReason = (typeof HIDE_REASONS)[number]
export type EventState = 'public' | 'pending' | 'hidden'

export interface EventListItem {
  id: string
  title: string
  category: Category
  categoryOverridden: boolean
  state: EventState
  startDate: string
  endDate: string
  place: string | null
  region: string | null
  source: EventSource | null
  hasImage: boolean
  reasons: ReviewReason[]
  queuedAt: string | null
}

// 행사 사진 — license 는 출처가 준 구분 그대로(TourAPI `Type1` · `Type3` …) · 모르면 null
export interface EventImage { url: string; thumbnailUrl: string | null; license: string | null; source: string }
export interface EventDetailFields {
  images: EventImage[]
  overview: string | null
  playtime: string | null
  price: string | null
  program: string | null
  ageLimit: string | null
  homepage: string | null
  bookingUrl: string | null
  phone: string | null
  organizer: string | null
  host: string | null
  placeUrl: string | null
}
export interface EventPrevious { title: string; category: Category; startDate: string; endDate: string; place: string | null }
export interface EventDetail extends EventListItem {
  titleEn: string | null
  address: string | null
  lat: number | null
  lng: number | null
  image: EventImage | null
  sources: { source: string; id: string }[]
  detail: EventDetailFields | null
  previous: EventPrevious | null
  hideReason: HideReason | null
  hideNote: string | null
  decidedAt: string | null
  builtAt: string
}

export type ReasonCounts = Record<ReviewReason, number>
export interface ReviewPage { items: EventListItem[]; total: number; page: number; pageSize: number; counts: ReasonCounts }
export interface EventPage { items: EventListItem[]; total: number; page: number; pageSize: number }

// ── 대시보드 ──────────────────────────────────────────
// 수집 하루 변화 셈(서버 src/collect/changes.ts ChangeCounts 중 화면이 쓰는 칸)
export interface ChangeCounts { previous: number; current: number; new: number; dateChanged: number; placeChanged: number; changed: number; goneEnded: number; goneOther: number }
export type RunStatus = 'running' | 'success' | 'partial' | 'failed'
export interface Dashboard {
  today: string
  review: { total: number; byReason: ReasonCounts }
  hiddenEvents: number
  lastCollect: { startedAt: string; finishedAt: string | null; status: RunStatus; changes: ChangeCounts | null } | null
  banners: { live: number; limit: number }
  // drafts — 확인 대기(AI 초안) 글 수(언어마다 하나) · 사진 수(계약 3절)
  seasonSpots: { total: number; missing: Record<Lang, number>; drafts: SpotDrafts }
}

// ── 홈 배너 ───────────────────────────────────────────
export type BannerTargetKind = 'event' | 'season_spot'
export type BannerStatus = 'scheduled' | 'live' | 'ended'
export interface BannerTarget { title: string; hasImage: boolean; isPublic: boolean; image: EventImage | null }
export interface Banner {
  id: number
  targetKind: BannerTargetKind
  targetId: string
  target: BannerTarget | null
  position: number
  startDate: string
  endDate: string
  status: BannerStatus
  takenDownAt: string | null
}
export interface BannerList { limit: number; active: Banner[]; ended: Banner[] }

// ── 계절 명소 소개 글 · 사진 ──────────────────────────
export const LANGS = ['ko', 'en', 'ja'] as const
export type Lang = (typeof LANGS)[number]
export const TEXT_LICENSES = ['own', 'kogl1', 'kogl3'] as const
export type TextLicense = (typeof TEXT_LICENSES)[number]
// draft = 확인 대기(AI 초안 · 앱에 안 나감) · public = 앱에 나감(계약 6절)
export type SpotStatus = 'draft' | 'public'
export interface SpotRef { name: string; url: string }
// 저장(PUT)할 때 보내는 모양
export interface SpotTextInput { body: string; refs: SpotRef[]; license: TextLicense }
// 받는 모양 — 운영자가 저장하면 public · author operator
export interface SpotText extends SpotTextInput { status: SpotStatus; author: 'operator' | 'ai'; updatedAt: string }
// AI 가 사진을 보고 매긴 판정 — 고르기를 돕는 표시일 뿐(숨기거나 막지 않는다) · sameSceneAs = 앞선 같은 장면 사진 id
export type CheckAnswer = 'yes' | 'no' | 'unsure'
export interface SpotImageCheck { season: CheckAnswer; place: CheckAnswer; sameSceneAs: number | null; reason: string }
// 사진 후보(공공누리 1 · 3유형) — placeName 은 TourAPI 관광지 이름 · 포토코리아는 「제목 (촬영지)」(명소와 같은 곳인지 운영자가 본다)
// photographer · shotMonth('2023-01' · 월 모르면 '2013') · check(null = 안 봄)는 2026-12-18 서버 설계에서 더한 칸 — 그 전 서버 응답에는 칸이 없다
export interface SpotImage { id: number; url: string; thumbnailUrl: string | null; license: 'Type1' | 'Type3'; source: 'tourapi_kor' | 'photo_gallery'; contentId: string; placeName: string; status: SpotStatus; photographer?: string | null; shotMonth?: string | null; check?: SpotImageCheck | null }
export interface SpotDrafts { texts: number; images: number }
// 명소의 계절(기상청 구분 · 서버 Season) — null = 서버가 계절을 모르는 명소
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
export type Season = (typeof SEASONS)[number]
// texts = 글 줄이 있는지(확인 대기 포함) · textStatus 로 공개 · 확인 대기를 가른다
// season 은 2026-12-21 더한 칸(naru-server main 47fcee5 docs/admin-api.md 「GET /admin/season-spots」) — 그 전 서버 응답에는 칸이 없어 화면은 '계절 모름' 한 묶음으로 보인다
export interface SpotListItem { id: string; title: string; region: string | null; startDate: string; endDate: string; season?: Season | null; texts: Record<Lang, boolean>; textStatus: Record<Lang, SpotStatus | null>; images: Record<SpotStatus, number> }
export interface SpotList { items: SpotListItem[]; missing: Record<Lang, number>; drafts: SpotDrafts }
// 서버 파일 content/seasons.json 의 명소 하나(화면이 쓰는 칸)
export interface SeasonSpot { id: string; title: string; titleEn: string | null; titleJa: string | null; startDate: string; endDate: string; region: string | null; place: string | null; sourceName: string; sourceUrl: string }
export interface SpotDetail { spot: SeasonSpot; texts: Record<Lang, SpotText | null>; images: SpotImage[] }

// ── 보기만 ────────────────────────────────────────────
export interface CollectRun {
  id: number
  startedAt: string
  finishedAt: string | null
  status: RunStatus
  events: number | null
  sources: { source: string; status: string; fetched: number; calls: number; errorCode: string | null }[]
  details: { source: string; calls: number; failed: number; stoppedBy: string | null }[]
  changes: ChangeCounts | null
}
export interface CollectRuns { days: number; runs: CollectRun[]; apiCalls: { day: string; sources: { source: string; calls: number; dailyLimit: number | null }[] }[] }
export interface MemberStats { days: { day: string; signups: number; deletions: number; tripAdds: number }[]; members: number; countingSince: string | null }
export type ChangeTargetKind = 'event' | 'banner' | 'season_spot_text' | 'season_spot_image'
export interface ChangeItem { id: number; at: string; operator: Operator; targetKind: ChangeTargetKind; targetId: string; targetName: string; field: string; before: unknown; after: unknown; reason: string | null }
export interface ChangePage { items: ChangeItem[]; total: number; page: number; pageSize: number }
