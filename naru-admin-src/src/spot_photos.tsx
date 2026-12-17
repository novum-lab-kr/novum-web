// 계절 명소 사진 후보 — M-14 의 「사진」 칸(사용자 12-18 「어드민에 다 노출시키고 공개로 클릭한것만 노출」).
// 서버가 준 후보를 서버 순서 그대로 모두 보인다 — AI 판정(check)은 고르기를 돕는 표시일 뿐 숨기거나 막지 않는다.
// 수백 장 · 포토코리아는 작은 사진이 없어 원본(약 3.7MB)을 불러오므로 쪽으로 나누고 화면에 보일 때만 불러온다 · 사진은 자르지 않는다.
// 여러 장 공개(POST …/images/publish)는 새 서버일 때만(data.mts canPublishMany) — 옛 서버에서는 한 장 공개 · 내리기 · 버리기만.
// 저장 상태를 글과 따로 둔다 — 실패 줄이 사진 칸 위에 붙어 있어 목록 아래쪽에서 눌러도 보인다.
import { useEffect, useRef, useState } from 'preact/hooks'
import { Pager, Sheet, useSave } from './parts.tsx'
import { ApiError, api } from './api.mts'
import { PHOTOS_PER_PAGE, PUBLISH_MAX, SPOT_STATUS_LABEL, canPublishMany, checkLabels, imageLicense, num, pages, photoSourceLabel, pickedDrafts, publishManyError, shotLabel } from './data.mts'
import type { SpotImage } from './contract.mts'

// 화면에 들어올 때 한 번 src 를 넣는다(브라우저의 loading="lazy" 는 화면 한참 아래까지 미리 불러와 원본 사진에는 무겁다)
function LazyPhoto({ image }: { image: SpotImage }) {
  const ref = useRef<HTMLImageElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const target = ref.current
    if (!target) return
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      setSeen(true)
      observer.disconnect()
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  return <img ref={ref} class="spot-photo" alt={`${image.placeName} 사진`} referrerpolicy="no-referrer" decoding="async" src={seen ? image.thumbnailUrl ?? image.url : undefined} />
}

interface CardProps {
  image: SpotImage; order: number; images: SpotImage[]; many: boolean; picked: boolean; full: boolean; busy: boolean
  onPick: () => void; onPublish: () => void; onDrop: () => void
}
function PhotoCard({ image, order, images, many, picked, full, busy, onPick, onPublish, onDrop }: CardProps) {
  const draft = image.status === 'draft'
  const facts = [photoSourceLabel(image.source), imageLicense(image) ?? '이용 조건 확인 필요', image.photographer ? `촬영 ${image.photographer}` : null, shotLabel(image.shotMonth)].filter(Boolean)
  return <li class={draft ? undefined : 'public'}>
    <LazyPhoto image={image} />
    <div class="photo-state">
      <span class="muted small">{order}번</span>
      <span class={draft ? 'tag pending' : 'tag public'}>{SPOT_STATUS_LABEL[image.status]}</span>
      {many && draft ? <label class="check"><input type="checkbox" checked={picked} disabled={busy || (full && !picked)} aria-label={`${order}번 ${image.placeName} 고르기`} onChange={onPick} />고르기</label> : null}
    </div>
    <b>{image.placeName}</b>
    <span class="muted small">{facts.join(' · ')}</span>
    {image.check === undefined ? null : <span class="small">{checkLabels(image.check, images).join(' · ')}</span>}
    {image.check?.reason ? <span class="muted small">{image.check.reason}</span> : null}
    <div class="row">
      {draft ? <button class="btn small" type="button" disabled={busy} onClick={onPublish}>공개</button> : null}
      <button class="btn quiet small danger-text" type="button" disabled={busy} onClick={onDrop}>{draft ? '버리기' : '내리기'}</button>
    </div>
  </li>
}

export function Photos({ spotId, initial }: { spotId: string; initial: SpotImage[] }) {
  const { run, busy: saving, bar, toast } = useSave()
  const [images, setImages] = useState(initial)
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set())
  const [page, setPage] = useState(1)
  const [dropping, setDropping] = useState<SpotImage | null>(null)
  const [rereading, setRereading] = useState(false)
  const top = useRef<HTMLElement>(null)
  const busy = saving || rereading
  const many = canPublishMany(images)
  const picked = pickedDrafts(images, chosen)
  // [다시 시도]가 처음 고른 것을 그대로 보내지 않게 — 그 사이 뺀 사진이 공개되지 않도록 보낼 때 고른 것을 본다
  const pickedNow = useRef(picked)
  pickedNow.current = picked
  const total = pages(images.length, PHOTOS_PER_PAGE)
  const at = Math.min(page, total)
  const start = (at - 1) * PHOTOS_PER_PAGE
  const publicCount = images.filter(image => image.status === 'public').length

  const pick = (image: SpotImage) => setChosen(state => {
    const next = new Set(state)
    if (!next.delete(image.id)) next.add(image.id)
    return next
  })
  const turn = (next: number) => {
    setPage(next)
    top.current?.scrollIntoView()
  }
  const markPublic = (ids: number[]) => setImages(list => list.map(item => ids.includes(item.id) ? { ...item, status: 'public' } : item))
  const reread = async () => {
    setRereading(true)
    try {
      setImages((await api.spot(spotId)).images)
    } catch {
      // 못 읽으면 보던 목록 그대로 — 실패 줄은 이미 떠 있다
    } finally {
      setRereading(false)
    }
  }
  const publishOne = (image: SpotImage) => run(() => api.publishImage(spotId, image.id), `사진을 공개했어요 · ${image.placeName}`, () => markPublic([image.id]))
  const publishPicked = () => {
    let sent: number[] = []
    const publish = async () => {
      sent = pickedNow.current
      if (!sent.length) throw new ApiError(400, 'NOTHING_PICKED', '고른 사진이 없어요')
      try {
        await api.publishImages(spotId, sent)
      } catch (error) {
        throw publishManyError(error)
      }
    }
    return run(publish, '고른 사진을 공개했어요', () => markPublic(sent), error => {
      if (error instanceof ApiError && error.code === 'IMAGES_MISSING') void reread()
    })
  }
  const drop = async () => {
    const image = dropping
    setDropping(null)
    if (!image) return
    await run(() => api.deleteImage(spotId, image.id), image.status === 'draft' ? '사진 후보를 버렸어요' : '사진을 내렸어요', () => {
      setImages(list => list.filter(item => item.id !== image.id))
    })
  }

  return <section class="box photos" ref={top}>
    <div class="photos-head">
      <div class="row">
        <h2>사진</h2>
        {images.length ? <span class="muted small">공개 {num(publicCount)}장 · 확인 대기 {num(images.length - publicCount)}장</span> : null}
        <span class="sp"></span>
        {many ? <span class="muted small" role="status">{picked.length >= PUBLISH_MAX ? `한 번에 ${PUBLISH_MAX}장까지 고를 수 있어요` : `${picked.length}장 고름`}</span> : null}
        {many ? <button class="btn primary small" type="button" disabled={busy || !picked.length} onClick={() => { void publishPicked() }}>고른 사진 공개</button> : null}
      </div>
      {bar}
    </div>
    {images.length ? <ul class="spot-photos">{images.slice(start, start + PHOTOS_PER_PAGE).map((image, index) => <PhotoCard key={image.id} image={image} order={start + index + 1} images={images} many={many}
      picked={chosen.has(image.id)} full={picked.length >= PUBLISH_MAX} busy={busy} onPick={() => pick(image)} onPublish={() => { void publishOne(image) }} onDrop={() => setDropping(image)} />)}</ul> : <p class="muted">사진이 없어요</p>}
    {images.length > PHOTOS_PER_PAGE ? <Pager page={at} pages={total} total={images.length} onPage={turn} /> : null}
    <p class="muted small">같은 곳인지 보고 공개해 주세요. 공개한 사진만 앱에 나가요.{many ? ' AI 표시는 참고용이에요.' : ''}</p>
    {dropping ? <Sheet title={dropping.status === 'draft' ? '사진 후보를 버릴까요?' : '사진을 내릴까요?'} onClose={() => setDropping(null)}>
      <p>{dropping.placeName} 사진을 지워요. 지운 사진은 AI 가 다시 넣지 않아요.</p>
      <div class="sheet-foot"><button class="btn quiet" type="button" onClick={() => setDropping(null)}>그대로 두기</button><button class="btn danger" type="button" onClick={() => { void drop() }}>{dropping.status === 'draft' ? '버리기' : '내리기'}</button></div>
    </Sheet> : null}
    {toast}
  </section>
}
