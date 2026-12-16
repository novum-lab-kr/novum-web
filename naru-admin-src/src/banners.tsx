// 홈 배너 리스트 — M-10 · 5개 다 참 M-25. GET /admin/banners(살아 있는 것 순서대로 · 끝난 것 최근 50 · 계약 5절).
// 순서 = 앱 홈 메인 배너(캐러셀) 순서 · ↑ ↓ 로 바꾸면 살아 있는 id 전부를 바로 보낸다(PUT /order · 제안 · 12/16 pm 제안대로).
// 그 사이 바뀌어 409 ADMIN_BANNER_ORDER 면 다시 불러온다. 앱에 안 나가는 배너는 까닭을 한 줄(대상 없음 · 비공개 행사 · 끝난 명소).
// 끝난 배너는 접어 둔다(기간이 끝나면 저절로 내려간다) · 줄 → 배너 수정.
import { useState } from 'preact/hooks'
import { Empty, Icon, Loaded, Shell, go, mount, useApi, useSave } from './parts.tsx'
import { api } from './api.mts'
import { kstToday, move, notShown, period } from './data.mts'
import type { Banner, BannerList, BannerStatus } from './contract.mts'

const STATUS_LABEL: Record<BannerStatus, string> = { live: '노출 중', scheduled: '예정', ended: '끝남' }

interface Data { list: BannerList; spotEnds: Map<string, string>; today: string }
async function fetchData(): Promise<Data> {
  // 계절 명소 끝 날짜는 '안 나가는 까닭'에만 쓴다 — 못 불러오면 그 까닭만 빠진다
  const [list, spots] = await Promise.all([api.banners(), api.spots().catch(() => null)])
  return { list, spotEnds: new Map((spots?.items ?? []).map(spot => [spot.id, spot.endDate])), today: kstToday() }
}

function Row({ banner, why, index, count, busy, onMove }: { banner: Banner; why: string | null; index: number; count: number; busy?: boolean; onMove?: (delta: -1 | 1) => void }) {
  const title = banner.target?.title ?? banner.targetId
  const thumb = banner.target?.image
  return <li class="banner-row">
    {onMove ? <span class="order">{index + 1}</span> : null}
    {thumb ? <img class="thumb" src={thumb.thumbnailUrl ?? thumb.url} alt="" referrerpolicy="no-referrer" /> : <span class="thumb" aria-hidden="true">—</span>}
    <a class="banner-main" href={go('./banner.html', { id: String(banner.id) })}>
      <b class="ellipsis">{title}</b>
      <span class="muted ellipsis">{banner.targetKind === 'season_spot' ? '계절 명소' : '행사'} · {period(banner.startDate, banner.endDate)}{banner.takenDownAt ? ' · 내림' : ''}</span>
      {why && banner.status !== 'ended' ? <span class="bad small"><Icon name="error" small />앱에 안 나가요 — {why}</span> : null}
    </a>
    <span class={`tag ${banner.status}`}>{STATUS_LABEL[banner.status]}</span>
    {onMove ? <span class="arrows">
      <button class="icon-btn" type="button" aria-label={`${title} 위로`} disabled={busy || index === 0} onClick={() => onMove(-1)}><Icon name="up" /></button>
      <button class="icon-btn" type="button" aria-label={`${title} 아래로`} disabled={busy || index === count - 1} onClick={() => onMove(1)}><Icon name="down" /></button>
    </span> : null}
  </li>
}

function BannersPage() {
  const { load, reload } = useApi(fetchData, [])
  const { run, busy, bar, toast } = useSave()
  const [showEnded, setShowEnded] = useState(false)
  return <Shell active="banners" title="홈 배너">
    {bar}
    <Loaded load={load} retry={() => reload()}>{({ list, spotEnds, today }) => {
      const { active, ended, limit } = list
      const live = active.filter(banner => banner.status === 'live').length
      const full = active.length >= limit
      const reorder = async (index: number, delta: -1 | 1) => {
        const ids = move(active, index, delta).map(banner => banner.id)
        // 성공이든 409(그 사이 바뀜)든 서버 값으로 다시 그린다
        await run(() => api.order(ids), '순서를 바꿨어요', () => reload(true), () => reload(true))
      }
      return <>
        <div class="title-row">
          <h1>홈 배너 <span class="muted">노출 중 {live} · 예정 포함 {active.length}/{limit}</span></h1>
          {full ? <button class="btn primary" type="button" disabled aria-describedby="full-note">+ 배너</button> : <a class="btn primary" href={go('./banner.html')}>+ 배너</a>}
        </div>
        {full ? <p class="warn" id="full-note">배너는 {limit}개까지예요(예정 포함) · 배너를 내리거나 끝나면 넣을 수 있어요</p> : null}
        {!active.length ? <Empty text="앱 홈에 배너가 없어요" action={<a class="btn quiet" href={go('./banner.html')}>+ 배너</a>} />
          : <section class="box"><ul class="banner-list">{active.map((banner, index) => <Row banner={banner} why={notShown(banner, spotEnds, today)} index={index} count={active.length} busy={busy} onMove={delta => reorder(index, delta)} />)}</ul>
            <p class="muted small">위에서부터 앱 홈 메인 배너에 나오는 순서예요. 위 · 아래 화살표를 누르면 바로 저장돼요. 사진이 없는 배너는 앱이 종류 그림으로 보여요.</p></section>}
        {ended.length ? <section class="box">
          <button class="fold" type="button" aria-expanded={showEnded} onClick={() => setShowEnded(!showEnded)}>끝난 배너 {ended.length} {showEnded ? '▾' : '▸'}</button>
          {showEnded ? <ul class="banner-list">{ended.map((banner, index) => <Row banner={banner} why={null} index={index} count={ended.length} />)}</ul> : null}
        </section> : null}
      </>
    }}</Loaded>
    {toast}
  </Shell>
}

mount(<BannersPage />)
