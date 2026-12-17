// 전체 행사 리스트 — M-09. GET /admin/events?state=&category=&source=&search=&from=&to=&includeEnded=&page= (계약 4절).
// 거르기는 칸마다 하나씩(서버 쿼리) · 이름 검색(제목 일부) · 끝난 행사 기본 제외(제안) · 시작일 가까운 순 · 한 쪽 50줄.
// 줄마다 [숨기기](→ M-07) / 숨김 줄은 [다시 공개]. 폰 폭은 거르기를 바텀시트로 · 줄 = 상태 · 이름 · 기간.
import { useEffect, useState } from 'preact/hooks'
import { Empty, Loaded, Pager, Sheet, Shell, StatusTag, go, mount, useApi, useSave } from './parts.tsx'
import { HideSheet } from './event_parts.tsx'
import { api } from './api.mts'
import type { EventQuery } from './api.mts'
import { CATEGORY_LABEL, STATE_LABEL, PERIOD_LABEL, kstToday, pages, period, periodStatus, shown, sourceLabel } from './data.mts'
import { CATEGORIES, EVENT_SOURCES } from './contract.mts'
import type { Category, EventListItem, EventSource, EventState } from './contract.mts'

const STATES: EventState[] = ['public', 'hidden', 'pending']
type Filter = Required<Omit<EventQuery, 'page'>>
const EMPTY: Filter = { state: '', category: '', source: '', search: '', from: '', to: '', includeEnded: false }
const pickOf = <T extends string,>(list: readonly T[], value: string): T | '' => list.find(item => item === value) ?? ''

function Filters({ filter, onChange }: { filter: Filter; onChange: (filter: Filter) => void }) {
  return <div class="filters">
    <label class="field"><span>상태</span><select value={filter.state} onChange={event => onChange({ ...filter, state: pickOf(STATES, event.currentTarget.value) })}>
      <option value="">전체</option>{STATES.map(state => <option value={state}>{STATE_LABEL[state]}</option>)}</select></label>
    <label class="field"><span>종류</span><select value={filter.category} onChange={event => onChange({ ...filter, category: pickOf<Category>(CATEGORIES, event.currentTarget.value) })}>
      <option value="">전체</option>{CATEGORIES.map(category => <option value={category}>{CATEGORY_LABEL[category]}</option>)}</select></label>
    <label class="field"><span>출처</span><select value={filter.source} onChange={event => onChange({ ...filter, source: pickOf<EventSource>(EVENT_SOURCES, event.currentTarget.value) })}>
      <option value="">전체</option>{EVENT_SOURCES.map(source => <option value={source}>{sourceLabel(source)}</option>)}</select></label>
    <fieldset><legend>기간</legend>
      <input type="date" aria-label="기간 시작" value={filter.from} onInput={event => onChange({ ...filter, from: event.currentTarget.value })} /> ~
      <input type="date" aria-label="기간 끝" value={filter.to} onInput={event => onChange({ ...filter, to: event.currentTarget.value })} />
      <label class="check"><input type="checkbox" checked={filter.includeEnded} onChange={() => onChange({ ...filter, includeEnded: !filter.includeEnded })} />끝난 행사도</label>
    </fieldset>
  </div>
}

// 기간 표시 — 「상태」 열(검토 상태)의 채운 태그와 헷갈리지 않게 테두리만 있는 꼴
function PeriodTag({ start, end }: { start: string; end: string }) {
  const status = periodStatus(start, end, kstToday())
  return <span class={`tag period ${status}`}>{PERIOD_LABEL[status]}</span>
}

function EventsPage() {
  const [filter, setFilter] = useState<Filter>(EMPTY)
  const [typed, setTyped] = useState('')
  const [page, setPage] = useState(1)
  // 검색은 치는 동안 매번 부르지 않게 0.3초 쉬었다가
  useEffect(() => {
    const timer = setTimeout(() => { if (typed.trim() !== filter.search) { setFilter({ ...filter, search: typed.trim() }); setPage(1) } }, 300)
    return () => clearTimeout(timer)
  }, [typed])
  const { load, reload } = useApi(() => api.events({ ...filter, page }), [JSON.stringify(filter), page])
  // 마지막 쪽의 마지막 건을 처리하면 그 쪽이 비어 Pager 도 없다 — 남은 마지막 쪽으로 옮긴다
  useEffect(() => {
    if (load.phase !== 'ready' || page === 1) return
    const last = Math.max(1, pages(load.data.total, load.data.pageSize))
    if (page > last) setPage(last)
  }, [load])
  const { run, busy, bar, toast } = useSave()
  const [sheet, setSheet] = useState(false)
  const [hiding, setHiding] = useState<EventListItem | null>(null)
  const change = (next: Filter) => { setFilter(next); setPage(1) }
  const clear = () => { setTyped(''); change(EMPTY) }
  const filtered = JSON.stringify(filter) !== JSON.stringify(EMPTY)
  const clearAction = filtered ? <button class="btn quiet" type="button" onClick={clear}>거르기 지우기</button> : undefined
  return <Shell active="events" title="전체 행사">
    {bar}
    <h1>전체 행사</h1>
    <div class="toolbar">
      <input type="search" class="grow" placeholder="이름으로 찾기" aria-label="이름으로 찾기" value={typed} onInput={event => setTyped(event.currentTarget.value)} />
      <button class="btn quiet phone-only" type="button" onClick={() => setSheet(true)}>거르기{filtered ? ' ·' : ''}</button>
    </div>
    <div class="box wide-only"><Filters filter={filter} onChange={change} /></div>
    <Loaded load={load} retry={() => reload()}>{data => <>
      {!data.items.length ? <Empty text="조건에 맞는 행사가 없어요" action={clearAction} /> : <div class="box">
        <table class="list stack">
          <thead><tr><th>상태</th><th>이름</th><th>기간</th><th class="wide-cell">장소</th><th class="wide-cell">종류</th><th class="wide-cell">출처</th><th class="act-col"><span class="sr">처리</span></th></tr></thead>
          <tbody>{data.items.map(row => <tr>
            <td><StatusTag status={row.state} /></td>
            <td class="name"><a href={go('./review.html', { id: row.id })}>{row.title}</a></td>
            <td><span class="period-cell">{period(row.startDate, row.endDate)}<PeriodTag start={row.startDate} end={row.endDate} /></span></td>
            <td class="wide-cell ellipsis">{shown(row.place)}</td><td class="wide-cell">{CATEGORY_LABEL[row.category]}</td><td class="wide-cell">{sourceLabel(row.source)}</td>
            <td class="act-col">{row.state === 'hidden'
              ? <button class="btn quiet small" type="button" disabled={busy} onClick={() => run(() => api.publish(row.id), `다시 공개했어요 — ${row.title}`, () => reload(true))}>다시 공개</button>
              : <button class="btn quiet small" type="button" onClick={() => setHiding(row)}>숨기기</button>}</td>
          </tr>)}</tbody>
        </table>
        <Pager page={data.page} pages={pages(data.total, data.pageSize)} total={data.total} onPage={setPage} />
      </div>}
    </>}</Loaded>
    {/* 거르기 시트는 다시 불러오는 동안에도 열려 있게 Loaded 밖에 */}
    {sheet ? <Sheet title="거르기" onClose={() => setSheet(false)}>
      <Filters filter={filter} onChange={change} />
      <div class="sheet-foot"><button class="btn quiet" type="button" onClick={clear}>지우기</button><button class="btn primary" type="button" onClick={() => setSheet(false)}>{load.phase === 'ready' ? `${load.data.total}건 보기` : '보기'}</button></div>
    </Sheet> : null}
    {hiding ? <HideSheet row={hiding} busy={busy} onClose={() => setHiding(null)} onHide={async (reason, note) => {
      const row = hiding
      setHiding(null)
      await run(() => api.hide(row.id, reason, note), `숨겼어요 — ${row.title}`, () => reload(true))
    }} /> : null}
    {toast}
  </Shell>
}

mount(<EventsPage />)
