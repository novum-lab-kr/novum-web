// 나루 어드민 공용 부품 — 화면 틀(머리 · LNB · 폰 ≡ 드로어 M-03) · 불러오기(스켈레톤 M-24 · 불러오기 실패 M-23 · 빈 화면)
// · 저장 실패 줄(M-22) · 토스트 · 모달/바텀시트(M-06 · M-07) · 앱 미리보기 폰 틀(M-08 · M-12 · M-15) · 상태 표.
// 값은 관리 API(api.mts) · ?demo 면 같은 함수가 가짜 서버(demo.mts)를 부른다. 모양은 admin.css.
// 화면 ID 는 화면설계서 docs/knowledge/items/naru/sketches/m-admin-storyboard.html.
import { render } from 'preact'
import type { ComponentChildren, JSX } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { readPreview, link } from './preview.mts'
import type { Preview } from './preview.mts'
import { ApiError, api, errorText, setOnUnauthorized, setTransport } from './api.mts'
import { demoTransport } from './demo.mts'
import { LANG_LABEL, STATE_LABEL } from './data.mts'
import { LANGS } from './contract.mts'
import type { EventState, Lang } from './contract.mts'

export const preview: Preview = readPreview(location.search)
export const go = (href: string, params: Record<string, string> = {}): string => link(href, preview, params)

if (preview.demo) setTransport(demoTransport(preview.state))
// 세션이 끝나면(401 ADMIN_UNAUTHORIZED) 로그인 화면으로 — 로그인 화면 자신은 빼고
setOnUnauthorized(() => {
  if (!location.pathname.endsWith('/login.html')) location.href = go('./login.html', { state: 'ended' })
})

// 페이지 모듈이 부른다 — HTML 의 <div id="app"> 에 그린다
export function mount(page: JSX.Element): void {
  const root = document.getElementById('app')
  if (!root) return
  root.textContent = ''
  render(page, root)
}

// ── 선 아이콘 ─────────────────────────────────────────
// naru-app origin/main src/design-system/icons/LineIcon.tsx 의 그림 그대로(24 칸 · 선 1.7 · 둥근 끝 · 채움 없음 · 색은 글자색 — admin.css .icon)
const ICON_PATHS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'm6 6 12 12M18 6 6 18',
  next: 'm9 5 7 7-7 7',
  back: 'm14 5-7 7 7 7',
  down: 'm6 9 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  signOut: 'M4 3h9v18H4zM4 8h9M4 13h9M8.5 3v18M15.5 12H21M18.5 9.5 21 12l-2.5 2.5',
} as const
export type IconName = keyof typeof ICON_PATHS | 'error'

export function Icon({ name, small = false }: { name: IconName; small?: boolean }) {
  return <svg class={small ? 'icon sm' : 'icon'} viewBox="0 0 24 24" aria-hidden="true">
    {name === 'error'
      ? <><circle cx="12" cy="12" r="9" /><path d="M12 7.5V13M12 16.5h.01" /></>
      : <path d={ICON_PATHS[name]} />}
  </svg>
}

// ── 화면 틀 ───────────────────────────────────────────
export type Menu = 'index' | 'pending' | 'events' | 'banners' | 'spots' | 'collect' | 'members' | 'changes'
const MENUS: [Menu, string][] = [
  ['index', '메인'], ['pending', '확인 대기'], ['events', '전체 행사'], ['banners', '홈 배너'],
  ['spots', '계절 명소'], ['collect', '수집 현황'], ['members', '회원 통계'], ['changes', '변경 이력'],
]

function MenuList({ active, pending }: { active: Menu; pending: number | null }) {
  return <ul class="menu">{MENUS.map(([key, label]) => <li>
    <a href={go(`./${key}.html`)} class={key === active ? 'on' : undefined} aria-current={key === active ? 'page' : undefined}>
      {label}{key === 'pending' && pending ? <span class="count">{pending}</span> : null}
    </a>
  </li>)}</ul>
}

// 나루 로고 + 이름(폰 폭은 머리 줄 · 넓으면 왼쪽 메뉴 맨 위 — admin.css)
function Brand() {
  return <a class="brand" href={go('./index.html')}><img class="logo" src="./naru-logo.png" alt="" width="32" height="32" />나루 어드민</a>
}

export function Shell({ active, title, children }: { active: Menu; title: string; children: ComponentChildren }) {
  const [drawer, setDrawer] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [who, setWho] = useState<string | null>(null)
  const [pending, setPending] = useState<number | null>(null)
  useEffect(() => { document.title = `${title} · 나루 어드민` }, [title])
  // 누가 들어와 있나(세션 확인 겸 — 끝났으면 401 → 로그인) · LNB 확인 대기 건수
  useEffect(() => {
    api.me().then(data => setWho(data.operator.login)).catch(() => undefined)
    api.review(null, 1).then(data => setPending(data.total)).catch(() => undefined)
  }, [])
  useEffect(() => {
    if (!drawer) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setDrawer(false) }
    addEventListener('keydown', close)
    return () => removeEventListener('keydown', close)
  }, [drawer])
  const logout = async () => {
    try {
      await api.logout()
      location.href = go('./login.html')
    } catch (error) {
      setNotice(`로그아웃하지 못했어요 · ${errorText(error)}`)
    }
  }
  return <div class="shell">
    <header class="top">
      <button class="icon-btn burger" type="button" aria-label="메뉴 열기" aria-expanded={drawer} aria-controls="drawer" onClick={() => setDrawer(true)}><Icon name="menu" /></button>
      <Brand />
      <span class="sp"></span>
      {who ? <span class="who">{who}</span> : null}
      <button class="btn quiet small top-logout" type="button" onClick={logout}>로그아웃</button>
    </header>
    <nav class="lnb" aria-label="메뉴"><Brand /><MenuList active={active} pending={pending} /></nav>
    <div class={drawer ? 'drawer open' : 'drawer'} id="drawer" hidden={!drawer}>
      <div class="drawer-back" onClick={() => setDrawer(false)}></div>
      <nav class="drawer-panel" aria-label="메뉴">
        <div class="drawer-head"><button class="icon-btn" type="button" aria-label="메뉴 닫기" onClick={() => setDrawer(false)}><Icon name="close" /></button><b class="brand"><img class="logo" src="./naru-logo.png" alt="" width="32" height="32" />나루 어드민</b></div>
        <MenuList active={active} pending={pending} />
        <button class="drawer-logout" type="button" onClick={logout}><Icon name="signOut" />로그아웃</button>
      </nav>
    </div>
    <main class="page">
      {preview.demo ? <p class="demo-bar">미리보기 — 예시 값이에요. 실제 데이터가 아니고, 바꾼 것은 이 탭 안에서만 남아요.</p> : null}
      {notice ? <ErrorBar text={notice} onClose={() => setNotice(null)} /> : null}
      {children}
    </main>
  </div>
}

// ── 불러오기 ──────────────────────────────────────────
export type Load<T> = { phase: 'loading' } | { phase: 'error'; error: unknown } | { phase: 'ready'; data: T }

// fetcher 를 deps 가 바뀔 때마다 부른다 · reload 는 같은 요청을 다시(저장 뒤 · 다시 시도)
// 늦게 온 앞 요청의 답은 버린다(필터를 빨리 바꿀 때)
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[]): { load: Load<T>; reload: (quiet?: boolean) => void } {
  const [load, setLoad] = useState<Load<T>>({ phase: 'loading' })
  const [tick, setTick] = useState(0)
  const quietRef = useRef(false)
  useEffect(() => {
    let live = true
    if (!quietRef.current) setLoad({ phase: 'loading' })
    quietRef.current = false
    fetcher().then(data => { if (live) setLoad({ phase: 'ready', data }) }, (error: unknown) => { if (live) setLoad({ phase: 'error', error }) })
    return () => { live = false }
  }, [...deps, tick])
  // quiet: 저장 뒤 다시 불러올 때는 스켈레톤 없이 그 자리에서 바꾼다
  const reload = (quiet = false) => { quietRef.current = quiet; setTick(value => value + 1) }
  return { load, reload }
}

// 불러오기 상태에 따라 그린다 — ready 일 때만 children(data) · 찾지 못함(404)은 notFound 로
export function Loaded<T>({ load, retry, skeleton = 5, notFound, children }: { load: Load<T>; retry: () => void; skeleton?: number; notFound?: ComponentChildren; children: (data: T) => ComponentChildren }) {
  if (load.phase === 'loading') return <Skeleton rows={skeleton} />
  if (load.phase === 'error') {
    if (notFound && load.error instanceof ApiError && load.error.status === 404) return <>{notFound}</>
    return <LoadFail error={load.error} onRetry={retry} />
  }
  return <>{children(load.data)}</>
}

// M-24 스켈레톤
export function Skeleton({ rows = 5 }: { rows?: number }) {
  return <div class="skeleton" aria-busy="true" aria-label="불러오는 중">{Array.from({ length: rows }, (_, index) => <div class="sk-row" key={index}><i></i><i></i><i></i></div>)}</div>
}

// M-23 불러오기 실패 — 무엇 때문인지 한 줄
export function LoadFail({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return <section class="box fail" role="alert">
    <Icon name="error" /><span class="grow"><b>불러오지 못했어요</b><br /><span class="muted small">{errorText(error)}</span></span>
    <button class="btn quiet small" type="button" onClick={onRetry}>다시 시도</button>
  </section>
}

// 빈 화면(M-21 등)
export function Empty({ text, action }: { text: string; action?: ComponentChildren }) {
  return <section class="box empty"><p>{text}</p>{action}</section>
}

// ── 저장 · 토스트 ─────────────────────────────────────
export function ErrorBar({ text, onRetry, onClose }: { text: string; onRetry?: () => void; onClose?: () => void }) {
  return <div class="error-bar" role="alert">
    <Icon name="error" /><span class="grow">{text}</span>
    {onRetry ? <button class="btn quiet small" type="button" onClick={onRetry}>다시 시도</button> : null}
    {onClose ? <button class="icon-btn" type="button" aria-label="닫기" onClick={onClose}><Icon name="close" /></button> : null}
  </div>
}

// 저장(공개 · 숨기기 · 저장 버튼) — 서버가 받으면 토스트, 못 받으면 M-22 저장 실패 줄
// M-22: 입력은 그대로 · [다시 시도] → 같은 요청 · 연결 실패가 두 번이면 "서버 연결을 확인해 주세요"
// 되돌리기는 두지 않는다 — 공개 ↔ 숨김이 대칭이 아니라서(숨김은 이유를 받는다). 고친 것은 변경 이력에 남는다
export function useSave() {
  const [failed, setFailed] = useState<{ text: string; retry: (() => void) | null } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const attempts = useRef(0)
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])
  // 성공하면 after(이동 · 다시 불러오기 · 저장 값 반영) · 실패하면 줄을 띄우고 onError(예: 배너 순서 409 면 다시 불러오기).
  // [다시 시도]로 성공해도 같은 after 가 돈다 — 호출부가 결과를 기다려 후속을 하면 다시 시도 뒤에는 안 돌아 같은 POST 가 또 나간다
  async function run(action: () => Promise<unknown>, done: string, after?: () => void, onError?: (error: unknown) => void): Promise<boolean> {
    setBusy(true)
    try {
      await action()
      attempts.current = 0
      setFailed(null)
      setToast(done)
      after?.()
      return true
    } catch (error) {
      const network = error instanceof ApiError && (error.status === 0 || error.code === 'NOT_API')
      attempts.current = network ? attempts.current + 1 : 0
      let text = errorText(error)
      if (network) text = attempts.current >= 2 ? '저장하지 못했어요 · 서버 연결을 확인해 주세요' : '저장하지 못했어요 · 입력은 그대로 있어요'
      // 다시 시도는 연결 실패 · 서버 오류일 때만(입력 · 규칙 오류는 고쳐야 한다)
      const retryable = network || (error instanceof ApiError && error.status >= 500)
      setFailed({ text, retry: retryable ? () => { void run(action, done, after, onError) } : null })
      onError?.(error)
      return false
    } finally {
      setBusy(false)
    }
  }
  const bar = failed ? <ErrorBar text={failed.text} onRetry={failed.retry ?? undefined} onClose={() => setFailed(null)} /> : null
  const toastView = toast ? <div class="toast" role="status"><span>{toast}</span></div> : null
  return { run, busy, bar, toast: toastView }
}

// ── 모달 · 바텀시트 ───────────────────────────────────
// 넓은 폭은 가운데 모달, 폰 폭(800px 아래)은 바텀시트(admin.css)
export function Sheet({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ComponentChildren; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  return <dialog ref={ref} class={wide ? 'sheet wide' : 'sheet'} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose() }}
    onClick={(event) => { if (event.target === ref.current) onClose() }}>
    <div class="sheet-in">
      <div class="sheet-head"><h2>{title}</h2><button class="icon-btn" type="button" aria-label="닫기" onClick={onClose}><Icon name="close" /></button></div>
      {children}
    </div>
  </dialog>
}

// 앱 미리보기 폰 틀(M-08 · M-12 · M-15) — 탭해도 움직이지 않는다 · 언어 토글
// lang 을 안 주면 언어 토글 없이(배너처럼 언어별 글이 없는 것)
export function PhonePreview({ title, note, lang, onLang, onClose, children }: { title: string; note?: string; lang?: Lang; onLang?: (lang: Lang) => void; onClose: () => void; children: ComponentChildren }) {
  return <Sheet title={title} onClose={onClose} wide>
    <div class="pv-head">
      <span class="muted">{note ?? '앱에 보일 모양이에요'}</span>
      {lang && onLang ? <div class="seg" role="group" aria-label="언어">{LANGS.map(item => <button type="button" class={item === lang ? 'on' : undefined} aria-pressed={item === lang} onClick={() => onLang(item)}>{LANG_LABEL[item]}</button>)}</div> : null}
    </div>
    <div class="phone" inert>{children}</div>
    <div class="sheet-foot"><button class="btn" type="button" onClick={onClose}>닫기</button></div>
  </Sheet>
}

// ── 작은 것 ───────────────────────────────────────────
export function StatusTag({ status }: { status: EventState }) {
  return <span class={`tag ${status}`}>{status === 'hidden' ? <span aria-hidden="true">⊘</span> : null}{STATE_LABEL[status]}</span>
}

export function Pager({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (page: number) => void }) {
  if (pages <= 1) return <p class="pager muted">총 {total.toLocaleString('ko-KR')}건</p>
  return <nav class="pager" aria-label="쪽">
    <button class="btn quiet small" type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>이전</button>
    <span>{page} / {pages} · 총 {total.toLocaleString('ko-KR')}건</span>
    <button class="btn quiet small" type="button" disabled={page >= pages} onClick={() => onPage(page + 1)}>다음</button>
  </nav>
}

export function PeriodTabs({ days, onDays }: { days: 7 | 30; onDays: (days: 7 | 30) => void }) {
  return <div class="seg" role="group" aria-label="기간">{([7, 30] as const).map(item =>
    <button type="button" class={item === days ? 'on' : undefined} aria-pressed={item === days} onClick={() => onDays(item)}>{item}일</button>)}</div>
}
