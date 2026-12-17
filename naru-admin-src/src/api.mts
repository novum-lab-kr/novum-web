// 나루 관리 API 부르기 — 계약 naru-server 4a0e657 docs/admin-api.md(모양 contract.mts).
// 화면은 같은 호스트의 /api/<계약 경로에서 /admin 뺀 것> 을 부르고, 웹 서버(Caddy)가 naru-server /admin/… 으로 넘긴다.
// 쿠키(naru_admin)는 브라우저가 붙인다 · 바꾸는 요청(GET 아닌 것)에는 머리말 X-Naru-Admin: 1(계약 1절).
// 미리보기(?demo)는 같은 함수가 가짜 서버(demo.mts)를 부른다 — setTransport.
import type { ApiErrorBody, Banner, BannerList, BannerTargetKind, Category, ChangePage, ChangeTargetKind, CollectRuns, Dashboard, EventDetail, EventPage, EventSource, EventState, HideReason, Lang, MemberStats, Operator, ReviewPage, ReviewReason, SpotDetail, SpotList, SpotTextInput } from './contract.mts'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly retryAfterSeconds: number | null
  constructor(status: number, code: string, message: string, retryAfterSeconds: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'
// path 는 계약 경로에서 /admin 을 뺀 것(예: /events/review?page=1) · 204 는 undefined
export type Transport = (method: Method, path: string, body?: unknown) => Promise<unknown>

const isErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === 'object' && value !== null && typeof (value as ApiErrorBody).code === 'string' && typeof (value as ApiErrorBody).message === 'string'

export const httpTransport: Transport = async (method, path, body) => {
  const headers: Record<string, string> = {}
  if (method !== 'GET') headers['X-Naru-Admin'] = '1'
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  let response: Response
  try {
    response = await fetch(`/api${path}`, { method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'NETWORK', '서버에 닿지 못했어요')
  }
  if (response.status === 204) return undefined
  const text = await response.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // 관리 API 가 아닌 곳(웹 서버 오류 쪽 · 연결 전 /api)이 답했다
    throw new ApiError(response.status || 0, 'NOT_API', '관리 API 가 아닌 곳이 답했어요')
  }
  if (!response.ok) {
    if (isErrorBody(data)) throw new ApiError(response.status, data.code, data.message, typeof data.retryAfterSeconds === 'number' ? data.retryAfterSeconds : null)
    throw new ApiError(response.status, 'NOT_API', '관리 API 가 아닌 곳이 답했어요')
  }
  return data
}

let transport: Transport = httpTransport
let onUnauthorized: (() => void) | null = null
export const setTransport = (next: Transport): void => { transport = next }
// 세션이 끝났을 때(401 ADMIN_UNAUTHORIZED) 할 일 — 화면 틀이 로그인 화면으로 보낸다
export const setOnUnauthorized = (handler: (() => void) | null): void => { onUnauthorized = handler }

async function call<T>(method: Method, path: string, body?: unknown): Promise<T> {
  try {
    return await transport(method, path, body) as T
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && error.code === 'ADMIN_UNAUTHORIZED') onUnauthorized?.()
    throw error
  }
}

// 빈 값은 빼고 쿼리 글자로
export function query(params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '' || value === false) continue
    search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}
// 경로 한 칸 — '.' · '..' 는 encodeURIComponent 를 지나도 URL 정규화 때 경로를 접으니 보내지 않는다
const id = (value: string | number): string => {
  const text = String(value)
  if (text === '.' || text === '..' || text === '') throw new ApiError(400, 'BAD_ID', '잘못된 주소예요')
  return encodeURIComponent(text)
}

export interface EventQuery { state?: EventState | ''; category?: Category | ''; source?: EventSource | ''; search?: string; from?: string; to?: string; includeEnded?: boolean; page?: number }

export const api = {
  // 2절 로그인
  login: (login: string, password: string) => call<{ operator: Operator; expiresAt: string }>('POST', '/auth/login', { login, password }),
  logout: () => call<void>('POST', '/auth/logout'),
  me: () => call<{ operator: Operator }>('GET', '/auth/me'),
  // 3절 대시보드
  dashboard: () => call<Dashboard>('GET', '/dashboard'),
  // 4절 행사
  review: (reason: ReviewReason | null, page: number) => call<ReviewPage>('GET', `/events/review${query({ reason, page })}`),
  events: (params: EventQuery) => call<EventPage>('GET', `/events${query({ ...params })}`),
  event: (eventId: string) => call<EventDetail>('GET', `/events/${id(eventId)}`),
  publish: (eventId: string) => call<void>('POST', `/events/${id(eventId)}/publish`),
  hide: (eventId: string, reason: HideReason, note: string | null) => call<void>('POST', `/events/${id(eventId)}/hide`, { reason, note }),
  category: (eventId: string, category: Category) => call<void>('PUT', `/events/${id(eventId)}/category`, { category }),
  // 5절 홈 배너
  banners: () => call<BannerList>('GET', '/banners'),
  addBanner: (targetKind: BannerTargetKind, targetId: string, startDate: string, endDate: string) => call<Banner>('POST', '/banners', { targetKind, targetId, startDate, endDate }),
  editBanner: (bannerId: number, startDate: string, endDate: string) => call<void>('PUT', `/banners/${id(bannerId)}`, { startDate, endDate }),
  takeDown: (bannerId: number) => call<void>('POST', `/banners/${id(bannerId)}/take-down`),
  order: (ids: number[]) => call<void>('PUT', '/banners/order', { ids }),
  // 6절 계절 명소 소개 글 · 사진
  spots: () => call<SpotList>('GET', '/season-spots'),
  spot: (spotId: string) => call<SpotDetail>('GET', `/season-spots/${id(spotId)}`),
  // 저장하면 공개(초안을 고쳐 올리기)
  putText: (spotId: string, lang: Lang, text: SpotTextInput) => call<void>('PUT', `/season-spots/${id(spotId)}/texts/${lang}`, text),
  // 확인 대기 초안(한 · 영 · 일)을 고치지 않고 한 번에 공개 — 화면에서 본 updatedAt 과 하나라도 다르면 409 ADMIN_TEXT_CHANGED(계약 335c93c 6절)
  publishTexts: (spotId: string, updatedAt: Record<Lang, string | null>) => call<void>('POST', `/season-spots/${id(spotId)}/texts/publish`, { updatedAt }),
  deleteText: (spotId: string, lang: Lang) => call<void>('DELETE', `/season-spots/${id(spotId)}/texts/${lang}`),
  publishImage: (spotId: string, imageId: number) => call<void>('POST', `/season-spots/${id(spotId)}/images/${id(imageId)}/publish`),
  // 고른 사진 한 번에 공개(1~100장) — 하나라도 그 명소에 없으면 404 이고 아무것도 공개되지 않는다 · 새 서버에만 있다(data.mts canPublishMany)
  publishImages: (spotId: string, ids: number[]) => call<void>('POST', `/season-spots/${id(spotId)}/images/publish`, { ids }),
  // 초안 버리기 · 공개 사진 내리기
  deleteImage: (spotId: string, imageId: number) => call<void>('DELETE', `/season-spots/${id(spotId)}/images/${id(imageId)}`),
  // 7절 보기만
  collect: (days: 7 | 30) => call<CollectRuns>('GET', `/collect-runs?days=${days}`),
  members: (days: 7 | 30) => call<MemberStats>('GET', `/members/stats?days=${days}`),
  changes: (targetKind: ChangeTargetKind | null, page: number) => call<ChangePage>('GET', `/changes${query({ targetKind, page })}`),
}

// 오류를 화면 글로 — 코드별(계약 1절 오류 표). 400 은 서버가 준 어느 칸이 틀렸는지를 붙인다
export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) return '알 수 없는 오류가 났어요'
  switch (error.code) {
    case 'NETWORK': return '서버에 닿지 못했어요 · 연결을 확인해 주세요'
    case 'NOT_API': return '관리 API 에 닿지 못했어요(웹 서버 연결 확인 필요)'
    case 'ADMIN_INVALID': return `입력을 확인해 주세요 · ${error.message}`
    case 'ADMIN_UNAUTHORIZED': return '로그인이 끝났어요 · 다시 로그인해 주세요'
    case 'ADMIN_LOGIN_INVALID': return '아이디나 비밀번호가 맞지 않아요'
    case 'ADMIN_LOGIN_BUSY': return '로그인이 몰렸어요 · 잠시 뒤 다시 시도해 주세요'
    case 'ADMIN_HEADER_REQUIRED': return '요청 모양이 맞지 않아요 · 새로고침해 주세요'
    case 'ADMIN_NOT_FOUND':
    case 'NOT_FOUND': return '찾지 못했어요 · 이미 사라졌을 수 있어요'
    case 'ADMIN_BANNER_FULL': return '배너는 5개까지예요 · 노출 중 배너를 내리거나 끝내면 넣을 수 있어요'
    case 'ADMIN_BANNER_ORDER': return '그 사이 배너가 바뀌었어요 · 다시 불러왔으니 순서를 다시 바꿔 주세요'
    case 'ADMIN_BANNER_ENDED': return '내린 배너는 기간을 바꿀 수 없어요 · 새 배너로 넣어 주세요'
    // 3유형은 한국어로만 · 확인 대기 글도 「있음」으로 본다(계약 6절 · 서버 409 세 경우를 한 문구로)
    case 'ADMIN_TEXT_CHANGED': return '그 사이 글이 바뀌었어요 · 바뀐 글을 읽어 보고 다시 공개해 주세요'
    case 'ADMIN_TEXT_KOGL3': return '공공누리 3유형 글은 한국어로만 둘 수 있어요 · 한국어가 3유형이면 영어 · 일본어 글(확인 대기 포함)을 저장 · 공개할 수 없고, 영어 · 일본어 글이 있으면 먼저 지워야 한국어를 3유형으로 둘 수 있어요'
    default: return error.status >= 500 ? '서버에 문제가 생겼어요 · 잠시 뒤 다시 시도해 주세요' : error.message
  }
}
