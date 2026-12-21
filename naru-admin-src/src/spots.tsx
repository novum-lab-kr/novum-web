// 계절 명소 리스트 — M-13. GET /admin/season-spots(57곳 · 시작일 순 · 언어마다 글 상태 · 아직 수 · 확인 대기 수 · 계약 6절).
// 공개된 한국어 글이 없으면 앱에 소개가 안 나간다 · 영 · 일이 없으면 앱이 한국어를 보인다.
// 확인 대기 = 서버가 넣은 AI 초안(글 · TourAPI 사진) — 운영자가 공개해야 앱에 나간다.
// 거른 명소를 계절(봄 · 여름 · 가을 · 겨울 · 서버 season 칸)마다 묶어 따로 표로 보인다 — 명소가 없는 계절은 그리지 않는다.
// 이름 검색 칸은 거르기(전체 · 확인 대기 · 언어 아직)와 함께 걸린다(화면에서만 거른다 — 목록은 한 번에 다 온다).
// 주소 ?missing=ko|en|ja 면 그 언어 "아직" 거르기로 · ?draft=1 이면 확인 대기 거르기로(메인 계절 명소 카드에서 옴).
import { useState } from 'preact/hooks'
import { Empty, Loaded, Shell, go, mount, useApi } from './parts.tsx'
import { api } from './api.mts'
import { LANG_LABEL, LANG_NAME, SEASON_NAME, bySeason, hasDraft, koShown, nameMatches, period, shown } from './data.mts'
import { LANGS } from './contract.mts'
import type { Lang, SpotListItem } from './contract.mts'

type Filter = Lang | 'all' | 'draft'
const params = new URLSearchParams(location.search)
const missingParam = params.get('missing')
const startFilter: Filter = params.get('draft') === '1' ? 'draft' : LANGS.find(lang => lang === missingParam) ?? 'all'

const shownIn = (spot: SpotListItem, filter: Filter): boolean => {
  if (filter === 'all') return true
  if (filter === 'draft') return hasDraft(spot)
  return !spot.texts[filter]
}

// 언어 한 칸 — 공개 ✓ · 확인 대기(AI 초안) · 아직
function LangCell({ status }: { status: SpotListItem['textStatus'][Lang] }) {
  if (status === 'public') return <span class="ok">✓</span>
  if (status === 'draft') return <span class="tag pending">확인 대기</span>
  return <span class="tag">아직</span>
}

// 보일 명소가 없을 때 — 이름 검색 중이면 검색 때문, 아니면 거르기 때문
const emptyText = (filter: Filter, typed: string): string => {
  if (typed.trim()) return `「${typed.trim()}」 이름의 명소가 없어요`
  if (filter === 'draft') return '확인 대기 글 · 사진이 없어요'
  return '이 언어 글은 모두 채웠어요'
}

function SpotsPage() {
  const { load, reload } = useApi(() => api.spots(), [])
  const [filter, setFilter] = useState<Filter>(startFilter)
  const [typed, setTyped] = useState('')
  return <Shell active="spots" title="계절 명소">
    <h1>계절 명소 소개 글</h1>
    <Loaded load={load} retry={() => reload()}>{({ items, missing }) => {
      if (!items.length) return <Empty text="계절 명소가 없어요" />
      const list = items.filter(spot => shownIn(spot, filter) && nameMatches(spot, typed))
      return <>
        <div class="toolbar">
          <input type="search" class="grow" placeholder="명소 이름으로 찾기" aria-label="명소 이름으로 찾기" value={typed} onInput={event => setTyped(event.currentTarget.value)} />
        </div>
        <div class="tabs" role="tablist" aria-label="거르기">
          <button role="tab" type="button" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>전체 {items.length}</button>
          <button role="tab" type="button" aria-selected={filter === 'draft'} onClick={() => setFilter('draft')}>확인 대기 {items.filter(hasDraft).length}</button>
          {LANGS.map(lang => <button role="tab" type="button" aria-selected={filter === lang} onClick={() => setFilter(lang)}>{LANG_NAME[lang]} 아직 {missing[lang]}</button>)}
        </div>
        {!list.length ? <Empty text={emptyText(filter, typed)} /> : bySeason(list).map(group => <section class="box">
          <h2 class="list-head">{group.season ? SEASON_NAME[group.season] : '계절 모름'} <span class="muted">{group.spots.length}</span></h2>
          <table class="list">
          <thead><tr><th>이름</th><th class="wide-cell">지역</th><th>기간</th>{LANGS.map(lang => <th>{LANG_LABEL[lang]}</th>)}<th>사진</th></tr></thead>
          <tbody>{group.spots.map(spot => <tr>
            <td class="name"><a href={go('./spot.html', { id: spot.id })}>{spot.title}</a>{koShown(spot) ? null : <span class="bad small"> · 앱에 소개 없음</span>}</td>
            <td class="wide-cell">{shown(spot.region)}</td>
            <td class="nowrap">{period(spot.startDate, spot.endDate)}</td>
            {LANGS.map(lang => <td><LangCell status={spot.textStatus[lang]} /></td>)}
            <td class="nowrap">{spot.images.public ? <span>{spot.images.public}장 </span> : null}{spot.images.draft ? <span class="tag pending">확인 대기 {spot.images.draft}</span> : null}{spot.images.public || spot.images.draft ? null : <span class="muted">—</span>}</td>
          </tr>)}</tbody>
        </table></section>)}
      </>
    }}</Loaded>
  </Shell>
}

mount(<SpotsPage />)
