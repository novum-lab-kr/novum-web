// 확인 대기 리스트 — M-04 · 0건이면 M-21. GET /admin/events/review?reason=&page= (오래된 것부터 · 한 쪽 20줄 · 계약 4절).
// 줄 끝 빠른 [공개] [숨기기]. 폰 폭은 한 건씩 카드 · 아래 고정 [숨기기] [공개] · "3/7"(제안 · 12/16 pm 제안대로)
// — 넓은 폭 표와 같은 데이터를 admin.css 가 폭에 따라 하나만 보인다. "상세 빈" 줄은 빠른 공개 없이 검토에서만(제안).
import { useEffect, useState } from 'preact/hooks'
import { Empty, Loaded, Pager, Shell, go, mount, useApi, useSave } from './parts.tsx'
import { HideSheet } from './event_parts.tsx'
import { api } from './api.mts'
import { REASON_LABEL, kstTime, nextCardIndex, pages, period, quickPublish, shown, sourceLabel } from './data.mts'
import { REVIEW_REASONS } from './contract.mts'
import type { EventListItem, ReviewReason } from './contract.mts'

const reasonParam = new URLSearchParams(location.search).get('reason')
const startReason: ReviewReason | null = REVIEW_REASONS.find(reason => reason === reasonParam) ?? null

const Reasons = ({ row }: { row: EventListItem }) => <>{row.reasons.map(reason => <span class="tag pending">{REASON_LABEL[reason]}</span>)}</>
const queued = (row: EventListItem): string => row.queuedAt ? kstTime(row.queuedAt).split(' ')[0] ?? '' : '—'

function PendingPage() {
  const [reason, setReason] = useState<ReviewReason | null>(startReason)
  const [page, setPage] = useState(1)
  const { load, reload } = useApi(() => api.review(reason, page), [reason, page])
  const { run, busy, bar, toast } = useSave()
  const [card, setCard] = useState(0)
  const [hiding, setHiding] = useState<EventListItem | null>(null)
  const [allTotal, setAllTotal] = useState<number | null>(null)
  // 전체 건수는 사유를 안 골랐을 때의 total(사유 칸 합은 한 행사에 사유가 여럿이면 겹친다)
  useEffect(() => { if (load.phase === 'ready' && reason === null) setAllTotal(load.data.total) }, [load])
  // 마지막 쪽의 마지막 건을 처리하면 그 쪽이 비어 Pager 도 없다 — 남은 마지막 쪽으로 옮긴다
  useEffect(() => {
    if (load.phase !== 'ready' || page === 1) return
    const last = Math.max(1, pages(load.data.total, load.data.pageSize))
    if (page > last) setPage(last)
  }, [load])
  const pick = (next: ReviewReason | null) => { setReason(next); setPage(1); setCard(0) }

  // 처리하면 서버 목록에서 빠진다 — 그 자리에서 다시 불러오고 카드는 같은 자리(마지막이면 앞)로
  const after = (shownCount: number) => { setCard(nextCardIndex(card, shownCount - 1)); reload(true) }
  const publish = async (row: EventListItem, shownCount: number) => {
    await run(() => api.publish(row.id), `공개했어요 — ${row.title}`, () => after(shownCount))
  }

  return <Shell active="pending" title="확인 대기">
    {bar}
    <Loaded load={load} retry={() => reload()}>{data => {
      const sum = REVIEW_REASONS.reduce((total, item) => total + data.counts[item], 0)
      if (reason === null && !data.total) return <><h1>확인 대기</h1><Empty text="오늘 확인할 행사가 없어요" action={<a class="btn quiet" href={go('./events.html')}>전체 행사 보기</a>} /></>
      const items = data.items
      const at = Math.min(card, items.length - 1)
      const cardRow = items[at]
      return <>
        <h1>확인 대기 {allTotal != null ? <span class="muted">{allTotal}건</span> : null}</h1>
        <div class="tabs" role="tablist" aria-label="사유">
          <button role="tab" type="button" aria-selected={reason === null} onClick={() => pick(null)}>전체{allTotal != null ? ` ${allTotal}` : ''}</button>
          {REVIEW_REASONS.map(item => <button role="tab" type="button" aria-selected={reason === item} onClick={() => pick(item)}>{REASON_LABEL[item]} {data.counts[item]}</button>)}
        </div>
        {sum > (allTotal ?? sum) ? <p class="muted small">한 행사에 사유가 둘 이상이면 사유마다 셉니다.</p> : null}
        {!items.length ? <Empty text="이 사유로 확인할 행사가 없어요" /> : <>
          {/* 넓은 폭: 표 */}
          <div class="box wide-only"><table class="list">
            <thead><tr><th>사유</th><th>이름</th><th>기간</th><th>장소</th><th>출처</th><th>들어온 날</th><th class="act-col"><span class="sr">처리</span></th></tr></thead>
            <tbody>{items.map(row => <tr>
              <td><Reasons row={row} /></td>
              <td class="name"><a href={go('./review.html', { id: row.id })}>{row.title}</a></td>
              <td>{period(row.startDate, row.endDate)}</td><td class="ellipsis">{shown(row.place)}</td><td>{sourceLabel(row.source)}</td><td>{queued(row)}</td>
              <td class="act-col">
                {quickPublish(row) ? <button class="btn primary small" type="button" disabled={busy} onClick={() => publish(row, items.length)}>공개</button> : <a class="btn quiet small" href={go('./review.html', { id: row.id })}>검토</a>}
                <button class="btn quiet small" type="button" onClick={() => setHiding(row)}>숨기기</button>
              </td>
            </tr>)}</tbody>
          </table>
          <Pager page={data.page} pages={pages(data.total, data.pageSize)} total={data.total} onPage={next => { setPage(next); setCard(0) }} /></div>
          {/* 폰 폭: 한 건씩 카드 */}
          {cardRow ? <div class="phone-only one-card">
            <p class="muted">{(data.page - 1) * data.pageSize + at + 1}/{data.total}</p>
            <a class="box event-card" href={go('./review.html', { id: cardRow.id })}>
              <div class="card-photo">{cardRow.hasImage ? '사진 있음' : '사진 없음'}</div>
              <span class="tags"><Reasons row={cardRow} /></span>
              <h2>{cardRow.title}</h2>
              <p>{period(cardRow.startDate, cardRow.endDate)} · {shown(cardRow.place)}</p>
              <p class="muted">{sourceLabel(cardRow.source)} · {queued(cardRow)} 들어옴</p>
            </a>
            <div class="card-nav">
              <button class="btn quiet small" type="button" disabled={at <= 0 && data.page <= 1} onClick={() => at > 0 ? setCard(at - 1) : (setPage(data.page - 1), setCard(data.pageSize - 1))}>이전</button>
              <button class="btn quiet small" type="button" disabled={at >= items.length - 1 && data.page >= pages(data.total, data.pageSize)} onClick={() => at < items.length - 1 ? setCard(at + 1) : (setPage(data.page + 1), setCard(0))}>다음</button>
            </div>
            <div class="sticky-cta">
              <button class="btn quiet" type="button" onClick={() => setHiding(cardRow)}>숨기기</button>
              {quickPublish(cardRow) ? <button class="btn primary" type="button" disabled={busy} onClick={() => publish(cardRow, items.length)}>공개</button>
                : <a class="btn primary" href={go('./review.html', { id: cardRow.id })}>검토하기</a>}
            </div>
          </div> : null}
        </>}
        {hiding ? <HideSheet row={hiding} busy={busy} onClose={() => setHiding(null)} onHide={async (hideReason, note) => {
          // 시트를 먼저 닫는다 — 실패 줄(M-22)이 시트 뒤에 가리지 않게
          const row = hiding
          setHiding(null)
          await run(() => api.hide(row.id, hideReason, note), `숨겼어요 — ${row.title}`, () => after(items.length))
        }} /> : null}
      </>
    }}</Loaded>
    {toast}
  </Shell>
}

mount(<PendingPage />)
