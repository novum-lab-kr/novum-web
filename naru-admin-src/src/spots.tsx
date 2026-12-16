// 계절 명소 리스트 — M-13. GET /admin/season-spots(57곳 · 시작일 순 · 언어마다 글 있음 · 아직 수 · 계약 6절).
// 한국어 글이 없으면 앱에 소개가 안 나간다 · 영 · 일이 없으면 앱이 한국어를 보인다.
// 주소 ?missing=ko|en|ja 면 그 언어 "아직" 거르기로(메인 계절 명소 카드에서 옴).
import { useState } from 'preact/hooks'
import { Empty, Loaded, Shell, go, mount, useApi } from './parts.tsx'
import { api } from './api.mts'
import { LANG_LABEL, LANG_NAME, period, shown } from './data.mts'
import { LANGS } from './contract.mts'
import type { Lang } from './contract.mts'

const missingParam = new URLSearchParams(location.search).get('missing')
const startFilter: Lang | 'all' = LANGS.find(lang => lang === missingParam) ?? 'all'

function SpotsPage() {
  const { load, reload } = useApi(() => api.spots(), [])
  const [filter, setFilter] = useState<Lang | 'all'>(startFilter)
  return <Shell active="spots" title="계절 명소">
    <h1>계절 명소 소개 글</h1>
    <Loaded load={load} retry={() => reload()}>{({ items, missing }) => {
      if (!items.length) return <Empty text="계절 명소가 없어요" />
      const list = items.filter(spot => filter === 'all' || !spot.texts[filter])
      return <>
        <div class="tabs" role="tablist" aria-label="언어 거르기">
          <button role="tab" type="button" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>전체 {items.length}</button>
          {LANGS.map(lang => <button role="tab" type="button" aria-selected={filter === lang} onClick={() => setFilter(lang)}>{LANG_NAME[lang]} 아직 {missing[lang]}</button>)}
        </div>
        {!list.length ? <Empty text="이 언어 글은 모두 채웠어요" /> : <section class="box"><table class="list">
          <thead><tr><th>이름</th><th class="wide-cell">지역</th><th>기간</th>{LANGS.map(lang => <th>{LANG_LABEL[lang]}</th>)}</tr></thead>
          <tbody>{list.map(spot => <tr>
            <td class="name"><a href={go('./spot.html', { id: spot.id })}>{spot.title}</a>{spot.texts.ko ? null : <span class="bad small"> · 앱에 소개 없음</span>}</td>
            <td class="wide-cell">{shown(spot.region)}</td>
            <td class="nowrap">{period(spot.startDate, spot.endDate)}</td>
            {LANGS.map(lang => <td>{spot.texts[lang] ? <span class="ok">✓</span> : <span class="tag pending">아직</span>}</td>)}
          </tr>)}</tbody>
        </table></section>}
      </>
    }}</Loaded>
  </Shell>
}

mount(<SpotsPage />)
