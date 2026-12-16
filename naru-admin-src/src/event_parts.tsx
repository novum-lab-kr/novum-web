// 행사 화면들(확인 대기 · 행사 검토 · 전체 행사)이 같이 쓰는 모달 — M-06 종류 고치기 · M-07 숨기기 이유 · M-08 앱 미리보기(행사 상세).
import { useState } from 'preact/hooks'
import { PhonePreview, Sheet } from './parts.tsx'
import { CATEGORY_LABEL, HIDE_REASON_LABEL, NOTE_MAX, appText, hideError, period, shown } from './data.mts'
import { CATEGORIES, HIDE_REASONS } from './contract.mts'
import type { Category, EventDetail, EventListItem, HideReason, Lang } from './contract.mts'

// M-06 — 종류 넷(계약 4절) · 같은 값이면 저장 비활성
export function CategorySheet({ row, busy, onSave, onClose }: { row: EventListItem; busy: boolean; onSave: (category: Category) => void; onClose: () => void }) {
  const [pick, setPick] = useState<Category>(row.category)
  return <Sheet title={`종류 고치기 — ${row.title}`} onClose={onClose}>
    <fieldset class="radios"><legend class="muted">지금: {CATEGORY_LABEL[row.category]}{row.categoryOverridden ? ' (고친 값)' : ''}</legend>
      {CATEGORIES.map(category => <label><input type="radio" name="category" checked={pick === category} onChange={() => setPick(category)} />{CATEGORY_LABEL[category]}</label>)}
    </fieldset>
    <div class="sheet-foot">
      <button class="btn quiet" type="button" onClick={onClose}>취소</button>
      <button class="btn primary" type="button" disabled={pick === row.category || busy} onClick={() => onSave(pick)}>저장</button>
    </div>
  </Sheet>
}

// M-07 — 이유 넷 · 기타면 한 줄 필수 · 50자 · 회원 정보 넣지 않음(legal 12/16)
export function HideSheet({ row, busy, onHide, onClose }: { row: EventListItem; busy: boolean; onHide: (reason: HideReason, note: string | null) => void; onClose: () => void }) {
  const [reason, setReason] = useState<HideReason | null>(null)
  const [note, setNote] = useState('')
  const error = hideError(reason, note)
  const tooLong = [...note.trim()].length > NOTE_MAX
  return <Sheet title={`숨기기 — ${row.title}`} onClose={onClose}>
    <fieldset class="radios"><legend class="muted">숨기면 앱에서 바로 빠져요. 전체 행사에서 언제든 다시 공개할 수 있어요.</legend>
      {HIDE_REASONS.map(item => <label><input type="radio" name="hide" checked={reason === item} onChange={() => setReason(item)} />{HIDE_REASON_LABEL[item]}</label>)}
    </fieldset>
    <label class="field"><span>한 줄{reason === 'other' ? ' (필수)' : ''}</span>
      <input value={note} maxLength={NOTE_MAX + 10} placeholder="예: 같은 행사가 두 출처에서 들어옴" aria-invalid={tooLong} onInput={event => setNote(event.currentTarget.value)} />
    </label>
    {tooLong ? <p class="bad small" role="alert">{NOTE_MAX}자까지 쓸 수 있어요</p> : null}
    <div class="sheet-foot">
      <button class="btn quiet" type="button" onClick={onClose}>취소</button>
      <button class="btn danger" type="button" disabled={Boolean(error) || busy} onClick={() => reason && onHide(reason, note.trim() || null)}>숨기기</button>
    </div>
  </Sheet>
}

// M-08 — 앱 행사 상세(A-07) 꼴. 행사는 한국어 소개 글만 있다(영문은 이름만 · 계약 4절) — 영 · 일은 이름만 바꾸고 글은 한국어
export function EventPreview({ event, onClose }: { event: EventDetail; onClose: () => void }) {
  const [lang, setLang] = useState<Lang>('ko')
  const text = appText({ ko: event.detail?.overview ?? '' }, lang)
  const photo = event.detail?.images[0] ?? event.image
  const title = lang === 'en' && event.titleEn ? event.titleEn : event.title
  return <PhonePreview title="앱 미리보기 — 행사 상세" lang={lang} onLang={setLang} onClose={onClose}
    note={text.fallback ? '그 언어 글이 없어 한국어 글이 보여요' : undefined}>
    {photo ? <img class="app-photo" src={photo.thumbnailUrl ?? photo.url} alt="" referrerpolicy="no-referrer" /> : <div class="app-photo">사진 없음 · 종류 그림</div>}
    <div class="app-body">
      <span class="app-kind">{CATEGORY_LABEL[event.category]}</span>
      <h3>{title}</h3>
      <p>{period(event.startDate, event.endDate)} · {shown(event.place)}</p>
      <h4>가는 법</h4><p class="muted">앱이 공연장 기준으로 채워요</p>
      <h4>소개</h4><p>{text.text ?? <span class="muted">소개 글이 없어요</span>}</p>
    </div>
  </PhonePreview>
}
