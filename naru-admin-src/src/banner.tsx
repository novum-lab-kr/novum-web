// 배너 등록 · 수정 — M-11 · 앱 미리보기 M-12. 주소 ?id=<배너 번호>(없으면 새 배너). 계약 5절.
// 배너 = 연결 대상(행사 · 계절 명소) + 노출 기간뿐(사용자 결정 12-16 — 사진 · 제목은 대상 것을 앱이 쓴다 · 사진이 없으면 종류 그림).
// 새 배너: 대상 고르기(행사는 이름 검색 GET /events?search · 명소는 목록) → 기간 → POST. 수정: 기간만 PUT · [내리기] POST take-down.
// 단건 조회가 없어 목록(GET /banners)에서 찾는다.
import { useEffect, useState } from 'preact/hooks'
import { Empty, Loaded, PhonePreview, Shell, StatusTag, go, mount, useApi, useSave } from './parts.tsx'
import { api } from './api.mts'
import { kstToday, period, periodErrors } from './data.mts'
import type { Banner, BannerTargetKind, EventListItem, SpotListItem } from './contract.mts'

const idParam = new URLSearchParams(location.search).get('id')
const bannerId = idParam && /^\d+$/.test(idParam) ? Number(idParam) : null

interface Edit { banner: Banner | null; live: Banner[]; spots: SpotListItem[]; missing: boolean; today: string }
async function fetchEdit(): Promise<Edit> {
  const [list, spots] = await Promise.all([api.banners(), api.spots()])
  const banner = bannerId == null ? null : [...list.active, ...list.ended].find(item => item.id === bannerId) ?? null
  return { banner, live: list.active.filter(item => item.status === 'live' && item.id !== bannerId), spots: spots.items, missing: Boolean(idParam) && !banner, today: kstToday() }
}

interface Target { kind: BannerTargetKind; id: string; title: string; note: string | null }

// 행사 찾기 — 이름 일부로 서버 검색(끝난 행사 빼고 · 한 쪽 50)
function EventPicker({ onPick }: { onPick: (target: Target) => void }) {
  const [typed, setTyped] = useState('')
  const [found, setFound] = useState<EventListItem[] | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    const search = typed.trim()
    if (!search) { setFound(null); return }
    let live = true
    const timer = setTimeout(() => {
      api.events({ search }).then(data => { if (live) { setFound(data.items); setError(false) } }, () => { if (live) setError(true) })
    }, 300)
    return () => { live = false; clearTimeout(timer) }
  }, [typed])
  return <>
    <input type="search" class="pick-search" placeholder="행사 이름으로 찾기" aria-label="행사 이름으로 찾기" value={typed} onInput={event => setTyped(event.currentTarget.value)} />
    {error ? <p class="bad small">찾지 못했어요 · 잠시 뒤 다시</p> : null}
    {found?.length ? <ul class="pick-list">{found.map(row => <li><button type="button" onClick={() => onPick({ kind: 'event', id: row.id, title: row.title, note: row.state === 'public' ? null : '공개 상태가 아니라 앱에 안 나가요' })}>
      <b>{row.title}</b> <StatusTag status={row.state} /> <span class="muted small">{period(row.startDate, row.endDate)}</span>
    </button></li>)}</ul> : null}
    {found && !found.length ? <p class="muted small">맞는 행사가 없어요</p> : null}
  </>
}

function SpotPicker({ spots, today, onPick }: { spots: SpotListItem[]; today: string; onPick: (target: Target) => void }) {
  const [typed, setTyped] = useState('')
  const list = spots.filter(spot => spot.endDate >= today && spot.title.includes(typed.trim()))
  return <>
    <input type="search" class="pick-search" placeholder="명소 이름으로 거르기" aria-label="명소 이름으로 거르기" value={typed} onInput={event => setTyped(event.currentTarget.value)} />
    <ul class="pick-list">{list.slice(0, 30).map(spot => <li><button type="button" onClick={() => onPick({ kind: 'season_spot', id: spot.id, title: spot.title, note: null })}>
      <b>{spot.title}</b> <span class="muted small">{spot.region ?? ''} · {period(spot.startDate, spot.endDate)}</span>
    </button></li>)}</ul>
    {list.length > 30 ? <p class="muted small">{list.length - 30}곳 더 있어요 · 이름으로 거르세요</p> : null}
  </>
}

// M-12 — 앱 홈 메인 배너(캐러셀) 꼴 · 노출 중 배너 뒤에 이 배너 · 사진이 없으면 종류 그림 자리
function BannerPreview({ title, image, live, onClose }: { title: string; image: string | null; live: Banner[]; onClose: () => void }) {
  const slides = [...live.map(banner => ({ title: banner.target?.title ?? banner.targetId, image: banner.target?.image?.thumbnailUrl ?? banner.target?.image?.url ?? null })), { title, image }]
  const [at, setAt] = useState(slides.length - 1)
  const slide = slides[at] ?? { title, image }
  return <PhonePreview title="앱 미리보기 — 홈 메인 배너" onClose={onClose}>
    <div class="app-banner">{slide.image ? <img class="app-photo contain" src={slide.image} alt="" referrerpolicy="no-referrer" /> : <div class="app-photo contain">종류 그림</div>}<b>{slide.title}</b></div>
    <div class="dots" aria-label={`${at + 1}/${slides.length}`}>{slides.map((_, index) => <i class={index === at ? 'on' : undefined}></i>)} <span class="muted">{at + 1}/{slides.length}</span></div>
    <div class="card-nav"><button class="btn quiet small" type="button" onClick={() => setAt(Math.max(0, at - 1))}>←</button><button class="btn quiet small" type="button" onClick={() => setAt(Math.min(slides.length - 1, at + 1))}>→</button></div>
  </PhonePreview>
}

function Form({ edit }: { edit: Edit }) {
  const { run, busy, bar, toast } = useSave()
  const banner = edit.banner
  const [kind, setKind] = useState<BannerTargetKind>('event')
  const [target, setTarget] = useState<Target | null>(banner ? { kind: banner.targetKind, id: banner.targetId, title: banner.target?.title ?? banner.targetId, note: banner.target ? null : '대상이 사라졌어요' } : null)
  const [start, setStart] = useState(banner?.startDate ?? edit.today)
  const [end, setEnd] = useState(banner?.endDate ?? '')
  const [tried, setTried] = useState(false)
  const [preview, setPreview] = useState(false)
  const errors = [...(target ? [] : ['연결할 행사나 계절 명소를 골라 주세요']), ...periodErrors(start, end, edit.today)]
  const taken = Boolean(banner?.takenDownAt)
  const back = () => setTimeout(() => { location.href = go('./banners.html') }, 700)
  const submit = async (event: Event) => {
    event.preventDefault()
    setTried(true)
    if (errors.length || !target || busy) return
    if (banner) await run(() => api.editBanner(banner.id, start, end), '기간을 바꿨어요', back)
    else await run(() => api.addBanner(target.kind, target.id, start, end), '배너를 넣었어요', back)
  }
  const takeDown = async () => { if (banner) await run(() => api.takeDown(banner.id), '내렸어요', back) }
  const image = banner?.target?.image
  return <form onSubmit={submit} noValidate>
    {bar}
    {taken ? <p class="warn">내린 배너예요 · 기간을 바꿀 수 없어요. 다시 내보내려면 새 배너로 넣어 주세요.</p> : null}
    <div class="form-grid">
      <section class="box">
        <h2>연결 대상</h2>
        {target ? <div class="row">
          <span class="grow"><span class="muted small">{target.kind === 'season_spot' ? '계절 명소' : '행사'}</span><br /><b>{target.title}</b></span>
          {!banner ? <button class="btn quiet small" type="button" onClick={() => setTarget(null)}>다시 고르기</button> : null}
        </div> : <>
          <div class="seg" role="group" aria-label="대상 종류">
            <button type="button" class={kind === 'event' ? 'on' : undefined} aria-pressed={kind === 'event'} onClick={() => setKind('event')}>행사</button>
            <button type="button" class={kind === 'season_spot' ? 'on' : undefined} aria-pressed={kind === 'season_spot'} onClick={() => setKind('season_spot')}>계절 명소</button>
          </div>
          {kind === 'event' ? <EventPicker onPick={setTarget} /> : <SpotPicker spots={edit.spots} today={edit.today} onPick={setTarget} />}
        </>}
        {target?.note ? <p class="bad small">{target.note}</p> : null}
        {banner ? <p class="muted small">대상은 바꿀 수 없어요 · 다른 대상이면 이 배너를 내리고 새로 넣어 주세요.</p> : null}
        <p class="muted small">사진 · 제목은 대상의 것을 앱이 그대로 써요. 사진이 없으면 종류 그림으로 보여요.</p>
      </section>
      <section class="box">
        <h2>노출 기간</h2>
        <div class="row">
          <input type="date" aria-label="시작" value={start} disabled={taken} onInput={event => setStart(event.currentTarget.value)} /> ~
          <input type="date" aria-label="끝" value={end} min={edit.today} disabled={taken} onInput={event => setEnd(event.currentTarget.value)} />
        </div>
        <p class="muted small">끝나는 날이 지나면 저절로 내려가요.</p>
      </section>
    </div>
    {tried && errors.length ? <ul class="errors" role="alert">{errors.map(error => <li>{error}</li>)}</ul> : null}
    <div class="sticky-cta">
      <button class="btn quiet" type="button" disabled={!target} onClick={() => setPreview(true)}>앱 미리보기</button>
      <span class="sp"></span>
      {banner && !taken ? <button class="btn quiet danger-text" type="button" disabled={busy} onClick={takeDown}>내리기</button> : null}
      {!taken ? <button class="btn primary" type="submit" disabled={busy}>저장</button> : null}
    </div>
    {preview && target ? <BannerPreview title={target.title} image={image?.thumbnailUrl ?? image?.url ?? null} live={edit.live} onClose={() => setPreview(false)} /> : null}
    {toast}
  </form>
}

function BannerPage() {
  const { load, reload } = useApi(fetchEdit, [])
  return <Shell active="banners" title={idParam ? '배너 수정' : '배너 등록'}>
    <div class="crumb"><a href={go('./banners.html')}>← 홈 배너</a></div>
    <h1>{idParam ? '배너 수정' : '배너 등록'}</h1>
    <Loaded load={load} retry={() => reload()}>{edit => edit.missing ? <Empty text="배너를 찾지 못했어요" action={<a class="btn quiet" href={go('./banners.html')}>홈 배너로</a>} /> : <Form edit={edit} />}</Loaded>
  </Shell>
}

mount(<BannerPage />)
