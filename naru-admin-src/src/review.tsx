// 행사 검토(상세) — M-05. 주소 ?id=<행사>. GET /admin/events/:id(계약 4절).
// 날짜 · 장소가 바뀌어 확인 대기면 지난 값(previous) | 지금 값 비교(바뀐 칸 강조) · 아니면 지금 값만.
// 출처(sources · 홈페이지만 링크) · 사진(detail.images) · [공개] [숨기기] [종류 고치기] [앱 미리보기].
// 수집 값 칸 직접 고치기 없음(첫 판 · 제안). 결정은 출처 열쇠에 붙어 다음 수집에도 덧씌운다(서버 몫).
// 확인 대기면 첫 쪽 대기 목록에서 앞뒤 건으로 · 처리 뒤 다음 건으로.
import { useState } from 'preact/hooks'
import { Empty, Loaded, Shell, StatusTag, go, mount, useApi, useSave } from './parts.tsx'
import { CategorySheet, EventPreview, HideSheet } from './event_parts.tsx'
import { api } from './api.mts'
import { CATEGORY_LABEL, HIDE_REASON_LABEL, REASON_LABEL, REASON_NOTE, changed, compareRows, imageLicense, kstTime, shown, sourceLabel, webUrl } from './data.mts'
import type { CompareRow } from './data.mts'
import type { EventDetail, EventListItem } from './contract.mts'

const id = new URLSearchParams(location.search).get('id') ?? ''

interface Review { event: EventDetail; queue: EventListItem[] }
async function fetchReview(): Promise<Review> {
  const event = await api.event(id)
  // 대기 목록은 앞뒤 이동에만 쓴다 — 못 불러와도 검토는 된다
  const queue = waiting(event) ? await api.review(null, 1).then(data => data.items, () => []) : []
  return { event, queue }
}

// 확인 대기 = 사유가 있는 행사(계약 08c25d8 — 날짜 · 장소가 바뀐 공개 행사도 상태는 공개인 채 대기에 오른다)
function waiting(event: EventDetail): boolean { return event.reasons.length > 0 }

// 비교가 없을 때 보일 지금 값
function currentRows(event: EventDetail): CompareRow[] {
  const detail = event.detail
  const rows: [string, string | null][] = [
    ['이름', event.title], ['영문 이름', event.titleEn], ['기간', `${event.startDate} ~ ${event.endDate}`], ['장소', event.place], ['주소', event.address],
    ['지역', event.region], ['종류', CATEGORY_LABEL[event.category]], ['시간', detail?.playtime ?? null], ['가격', detail?.price ?? null],
    ['관람 나이', detail?.ageLimit ?? null], ['주최', detail?.organizer ?? null], ['주관', detail?.host ?? null], ['연락처', detail?.phone ?? null],
  ]
  return rows.map(([label, value]) => ({ label, before: value, after: value }))
}

function Photos({ event }: { event: EventDetail }) {
  const [at, setAt] = useState(0)
  const fallback = event.image ? [event.image] : []
  const images = event.detail?.images.length ? event.detail.images : fallback
  const image = images[Math.min(at, images.length - 1)]
  if (!image) return <p class="muted">쓸 수 있는 사진이 없어요</p>
  const license = imageLicense(image)
  return <>
    <div class="photo-pager">
      <button class="icon-btn" type="button" aria-label="앞 사진" disabled={at <= 0} onClick={() => setAt(at - 1)}>←</button>
      <img class="photo-box" src={image.thumbnailUrl ?? image.url} alt={`사진 ${at + 1}`} referrerpolicy="no-referrer" />
      <button class="icon-btn" type="button" aria-label="다음 사진" disabled={at >= images.length - 1} onClick={() => setAt(at + 1)}>→</button>
    </div>
    <p class="small"><span class="muted">{at + 1}/{images.length} · {sourceLabel(image.source)} · </span><span class={license ? 'muted' : 'warn-text'}>{license ?? '이용 조건 확인 필요'}</span></p>
  </>
}

function ReviewPage() {
  const { load, reload } = useApi(fetchReview, [])
  const { run, busy, bar, toast } = useSave()
  const [sheet, setSheet] = useState<'category' | 'hide' | 'preview' | null>(null)
  return <Shell active="pending" title="행사 검토">
    {bar}
    <Loaded load={load} retry={() => reload()} skeleton={8}
      notFound={<Empty text="행사를 찾지 못했어요" action={<a class="btn quiet" href={go('./pending.html')}>확인 대기로</a>} />}>{({ event, queue }) => {
      const at = queue.findIndex(item => item.id === event.id)
      const prev = at > 0 ? queue[at - 1] : undefined
      const next = at >= 0 ? queue[at + 1] : undefined
      // 대기 건을 처리하면 다음 건(없으면 리스트) · 아니면 그 자리에서 다시 불러온다
      const afterDecision = () => {
        if (at >= 0) setTimeout(() => { location.href = next ? go('./review.html', { id: next.id }) : go('./pending.html') }, 700)
        else reload(true)
      }
      const publish = () => run(() => api.publish(event.id), event.state === 'hidden' ? '다시 공개했어요' : '공개했어요', afterDecision)
      const rows = compareRows(event)
      const homepage = webUrl(event.detail?.homepage)
      return <>
        <div class="crumb">
          <a href={go(waiting(event) || at >= 0 ? './pending.html' : './events.html')}>{waiting(event) || at >= 0 ? '← 확인 대기' : '← 전체 행사'}</a>
          {at >= 0 ? <><span class="muted">{at + 1}/{queue.length}</span>
            <span class="sp"></span>
            {prev ? <a class="btn quiet small" href={go('./review.html', { id: prev.id })}>이전</a> : <button class="btn quiet small" type="button" disabled>이전</button>}
            {next ? <a class="btn quiet small" href={go('./review.html', { id: next.id })}>다음</a> : <button class="btn quiet small" type="button" disabled>다음</button>}
          </> : null}
        </div>
        <h1>{event.title} <StatusTag status={event.state} /></h1>
        {waiting(event) ? event.reasons.map(reason => <p class="reason-band"><b>{REASON_LABEL[reason]}</b> — {REASON_NOTE[reason]}</p>) : null}
        {event.state === 'hidden' && event.hideReason ? <p class="reason-band"><b>숨긴 이유</b> — {HIDE_REASON_LABEL[event.hideReason]}{event.hideNote ? ` · ${event.hideNote}` : ''}{event.decidedAt ? ` · ${kstTime(event.decidedAt)}` : ''}</p> : null}
        <div class="review-grid">
          <section class="box">
            <h2>수집 값</h2>
            {rows ? <table class="compare">
              <thead><tr><th>칸</th><th>지난 값</th><th>지금 값</th></tr></thead>
              <tbody>{rows.map(row => <tr class={changed(row) ? 'changed' : undefined}>
                <th scope="row">{row.label}{changed(row) ? <span class="sr"> (바뀜)</span> : null}</th>
                <td data-label="지난 값">{shown(row.before)}</td><td data-label="지금 값">{shown(row.after)}</td>
              </tr>)}</tbody>
            </table> : <table class="compare">
              <tbody>{currentRows(event).map(row => <tr><th scope="row">{row.label}</th><td>{shown(row.after)}</td></tr>)}</tbody>
            </table>}
            <p class="muted small">종류(지금): {CATEGORY_LABEL[event.category]}{event.categoryOverridden ? ' · 운영자가 고친 값' : ''} · 만든 때 {kstTime(event.builtAt)}</p>
            <h2>소개 글</h2>
            <p class="pre">{event.detail?.overview ? event.detail.overview : <span class="muted">소개 글이 없어요</span>}</p>
          </section>
          <aside class="side">
            <section class="box">
              <h2>출처</h2>
              <ul class="plain">{event.sources.map(source => <li>{sourceLabel(source.source)} <span class="muted">· {source.id}</span></li>)}</ul>
              {homepage ? <p><a href={homepage} target="_blank" rel="noopener noreferrer">홈페이지 ↗</a></p> : null}
            </section>
            <section class="box">
              <h2>사진</h2>
              <Photos event={event} />
            </section>
          </aside>
        </div>
        <div class="sticky-cta">
          <button class="btn quiet" type="button" onClick={() => setSheet('preview')}>앱 미리보기</button>
          <button class="btn quiet" type="button" onClick={() => setSheet('category')}>종류 고치기</button>
          <span class="sp"></span>
          {event.state !== 'hidden' ? <button class="btn quiet danger-text" type="button" onClick={() => setSheet('hide')}>숨기기</button> : null}
          {event.state !== 'public' || waiting(event) ? <button class="btn primary" type="button" disabled={busy} onClick={publish}>{event.state === 'hidden' ? '다시 공개' : '공개'}</button> : null}
        </div>
        {sheet === 'category' ? <CategorySheet row={event} busy={busy} onClose={() => setSheet(null)} onSave={async category => {
          setSheet(null)
          await run(() => api.category(event.id, category), '종류를 고쳤어요', () => reload(true))
        }} /> : null}
        {sheet === 'hide' ? <HideSheet row={event} busy={busy} onClose={() => setSheet(null)} onHide={async (reason, note) => {
          setSheet(null)
          await run(() => api.hide(event.id, reason, note), '숨겼어요', afterDecision)
        }} /> : null}
        {sheet === 'preview' ? <EventPreview event={event} onClose={() => setSheet(null)} /> : null}
      </>
    }}</Loaded>
    {toast}
  </Shell>
}

mount(<ReviewPage />)
