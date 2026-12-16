// 변경 이력 — M-18(보기만). GET /admin/changes?targetKind=&page=(계약 7절 · 최근 먼저 · 한 쪽 50).
// 언제 · 누가 · 무엇 · 전 → 후 · 이유 — 덧붙이기만 · 지우지 않음 · 회원 정보 넣지 않음(tech · legal 12/16).
// 대상 이름 → 그 편집 화면(행사 검토 · 배너 수정 · 소개 글 편집 · 배너 순서는 배너 리스트). 거르기는 대상 종류만(계약에 기간 거르기 없음).
import { useState } from 'preact/hooks'
import { Empty, Loaded, Pager, Shell, go, mount, useApi } from './parts.tsx'
import { api } from './api.mts'
import { changeReason, changeValue, fieldLabel, kstTime, pages } from './data.mts'
import type { ChangeItem, ChangeTargetKind } from './contract.mts'

const KINDS: ChangeTargetKind[] = ['event', 'banner', 'season_spot_text', 'season_spot_image']
const KIND_LABEL: Record<ChangeTargetKind, string> = { event: '행사', banner: '배너', season_spot_text: '소개 글', season_spot_image: '명소 사진' }

// 사진 기록은 targetId 가 사진 id 라(계약 7절) 명소로 갈 주소가 없다 — 이름만 보인다
function targetHref(change: ChangeItem): string | null {
  if (change.targetKind === 'season_spot_image') return null
  if (change.targetKind === 'event') return go('./review.html', { id: change.targetId })
  if (change.targetKind === 'season_spot_text') return go('./spot.html', { id: change.targetId })
  return change.field === 'order' ? go('./banners.html') : go('./banner.html', { id: change.targetId })
}

function TargetName({ change }: { change: ChangeItem }) {
  const href = targetHref(change)
  return href ? <a href={href}>{change.targetName}</a> : <span>{change.targetName}</span>
}

function ChangesPage() {
  const [kind, setKind] = useState<ChangeTargetKind | null>(null)
  const [page, setPage] = useState(1)
  const { load, reload } = useApi(() => api.changes(kind, page), [kind, page])
  const pick = (next: ChangeTargetKind | null) => { setKind(next); setPage(1) }
  return <Shell active="changes" title="변경 이력">
    <h1>변경 이력</h1>
    <div class="tabs" role="tablist" aria-label="대상">
      <button role="tab" type="button" aria-selected={kind === null} onClick={() => pick(null)}>전체</button>
      {KINDS.map(item => <button role="tab" type="button" aria-selected={kind === item} onClick={() => pick(item)}>{KIND_LABEL[item]}</button>)}
    </div>
    <Loaded load={load} retry={() => reload()}>{data => {
      if (!data.items.length) return <Empty text="고친 기록이 없어요" />
      return <section class="box"><ul class="change-list">{data.items.map(change => <li>
        <span class="muted">{kstTime(change.at)}</span>
        <span class="wide-cell muted">{change.operator.login}</span>
        <span><b>{fieldLabel(change.field)}</b> · <TargetName change={change} /></span>
        <span>{changeValue(change, change.before)} → {changeValue(change, change.after)}</span>
        <span class="muted">{change.reason ? `이유: ${changeReason(change.reason)}` : ''}</span>
      </li>)}</ul>
      <Pager page={data.page} pages={pages(data.total, data.pageSize)} total={data.total} onPage={setPage} />
      <p class="muted small">기록은 지우지 않아요.</p></section>
    }}</Loaded>
  </Shell>
}

mount(<ChangesPage />)
