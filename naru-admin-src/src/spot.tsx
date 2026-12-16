// 계절 명소 소개 글 편집 — M-14 · 앱 미리보기 M-15. 주소 ?id=<명소>. GET /admin/season-spots/:id(계약 6절).
// 언어 탭(한 · EN · 日 — 자동 번역 없음) · 본문 · 참고한 곳(이름 + 링크 · 1~10 · legal 12/16) · 글 출처(직접 씀 · 공공누리 1 · 3유형).
// 저장 = 그 언어만 PUT(저장하면 공개) · 지우기 = DELETE. 한국어가 3유형이면 영 · 일을 쓸 수 없다(서버 409 ADMIN_TEXT_KOGL3).
// 확인 대기(AI 초안 · 사용자 결정 12-16): 고치지 않았으면 [공개] = POST …/publish · 고쳤으면 [고쳐서 공개] = PUT.
// 사진 = 서버가 넣은 TourAPI 관광지 사진 후보(공공누리 1 · 3유형 · 2장까지) — [공개] · [지우기](지운 초안은 다시 안 만든다).
// 고친 뒤 나가려 하면 화면 안에서 "저장하지 않고 나갈까요?" 확인.
import { useRef, useState } from 'preact/hooks'
import { Empty, Icon, Loaded, PhonePreview, Sheet, Shell, go, mount, useApi, useSave } from './parts.tsx'
import { ApiError, api } from './api.mts'
import { BODY_MAX, LANG_LABEL, LANG_NAME, REFS_MAX, SPOT_STATUS_LABEL, TEXT_LICENSE_LABEL, appText, imageLicense, langLocked, period, shown, textAction, textErrors, webUrl } from './data.mts'
import type { TextForm } from './data.mts'
import { LANGS, TEXT_LICENSES } from './contract.mts'
import type { Lang, SeasonSpot, SpotDetail, SpotImage, SpotText, SpotTextInput } from './contract.mts'

const spotId = new URLSearchParams(location.search).get('id') ?? ''
type Forms = Record<Lang, TextForm>
type Saved = Record<Lang, SpotText | null>

const blank = (): TextForm => ({ body: '', refs: [{ name: '', url: '' }], license: 'own' })
const toForm = (text: SpotTextInput | null): TextForm => text ? { body: text.body, refs: text.refs.length ? text.refs : [{ name: '', url: '' }], license: text.license } : blank()
const formsOf = (texts: Saved): Forms => ({ ko: toForm(texts.ko), en: toForm(texts.en), ja: toForm(texts.ja) })
// 보낼 모양 — 빈 참고 줄은 빼고 앞뒤 공백을 지운다
const toText = (form: TextForm): SpotTextInput => ({ body: form.body.trim(), refs: form.refs.filter(ref => ref.name.trim() || ref.url.trim()).map(ref => ({ name: ref.name.trim(), url: ref.url.trim() })), license: form.license })
const TITLE_KEY = { en: 'titleEn', ja: 'titleJa' } as const
// 상태 글자 — 확인 대기면 AI 초안인지도
const tabState = (text: SpotText | null): string => {
  if (!text) return '아직'
  return text.status === 'draft' ? SPOT_STATUS_LABEL.draft : '✓'
}
// 기본 버튼 글자 — 안 고친 초안은 공개 · 고친 초안은 고쳐서 공개 · 그 밖은 저장
const saveLabelOf = (lang: Lang, action: 'publish' | 'save', status: SpotText['status'] | null): string => {
  if (action === 'publish') return `${LANG_LABEL[lang]} 공개`
  if (status === 'draft') return `${LANG_LABEL[lang]} 고쳐서 공개`
  return `${LANG_LABEL[lang]} 저장`
}
const titleIn = (spot: SeasonSpot, lang: Lang): string => (lang === 'ko' ? null : spot[TITLE_KEY[lang]]) ?? spot.title

function SpotPreview({ spot, forms, saved, onClose }: { spot: SeasonSpot; forms: Forms; saved: Saved; onClose: () => void }) {
  const [lang, setLang] = useState<Lang>('ko')
  const text = appText({ ko: forms.ko.body, en: forms.en.body, ja: forms.ja.body }, lang)
  const refs = toText(text.fallback ? forms.ko : forms[lang]).refs
  const draft = saved[text.fallback ? 'ko' : lang]?.status === 'draft'
  const notes = [text.fallback ? '그 언어 글이 없어 한국어 글이 보여요' : null, draft ? '확인 대기 글이라 공개해야 앱에 나가요' : null].filter(Boolean)
  return <PhonePreview title="앱 미리보기 — 계절 명소" lang={lang} onLang={setLang} onClose={onClose} note={notes.length ? notes.join(' · ') : undefined}>
    <div class="app-photo">사진</div>
    <div class="app-body">
      <span class="app-kind">계절 명소 · {period(spot.startDate, spot.endDate)}</span>
      <h3>{titleIn(spot, lang)}</h3>
      <h4>소개</h4><p class="pre">{text.text ?? <span class="muted">소개 글이 없어요</span>}</p>
      {refs.length ? <><h4>참고한 곳</h4>{refs.map(ref => <p class="small">{ref.name}</p>)}</> : null}
    </div>
  </PhonePreview>
}

// 사진 후보(AI 초안) · 공개 사진 — 같은 곳인지 관광지 이름을 보고 공개한다
function Photos({ images, busy, onPublish, onDelete }: { images: SpotImage[]; busy: boolean; onPublish: (image: SpotImage) => void; onDelete: (image: SpotImage) => void }) {
  return <section class="box">
    <h2>사진</h2>
    {!images.length ? <p class="muted">사진이 없어요</p> : <ul class="spot-photos">{images.map(image => <li>
      <img class="thumb" src={image.thumbnailUrl ?? image.url} alt={`${image.placeName} 사진`} referrerpolicy="no-referrer" />
      <span class="grow"><b>{image.placeName}</b><br /><span class="muted small">TourAPI · {imageLicense(image) ?? '이용 조건 확인 필요'}</span></span>
      <span class={image.status === 'draft' ? 'tag pending' : 'tag public'}>{SPOT_STATUS_LABEL[image.status]}</span>
      <span class="row">
        {image.status === 'draft' ? <button class="btn primary small" type="button" disabled={busy} onClick={() => onPublish(image)}>공개</button> : null}
        <button class="btn quiet small danger-text" type="button" disabled={busy} onClick={() => onDelete(image)}>{image.status === 'draft' ? '버리기' : '내리기'}</button>
      </span>
    </li>)}</ul>}
    <p class="muted small">명소에서 2km 안 가장 가까운 관광지(TourAPI)의 공공누리 1 · 3유형 사진이에요. 같은 곳인지 보고 공개해 주세요.</p>
  </section>
}

function Editor({ detail, onSaved }: { detail: SpotDetail; onSaved: () => void }) {
  const { spot } = detail
  const { run, busy, bar, toast } = useSave()
  const [saved, setSaved] = useState<Saved>(detail.texts)
  const [images, setImages] = useState<SpotImage[]>(detail.images)
  const [dropping, setDropping] = useState<SpotImage | null>(null)
  const [forms, setForms] = useState<Forms>(() => formsOf(detail.texts))
  const [lang, setLang] = useState<Lang>('ko')
  const [tried, setTried] = useState(false)
  const [sheet, setSheet] = useState<'preview' | 'leave' | 'delete' | null>(null)
  const form = forms[lang]
  const base = formsOf(saved)
  const dirtyIn = (item: Lang) => JSON.stringify(toText(forms[item])) !== JSON.stringify(toText(base[item]))
  const dirty = LANGS.some(dirtyIn)
  // [다시 시도]는 처음 누른 요청을 그대로 다시 보낸다 — 그 사이 초안을 고쳤으면 고치기 전 글이 공개되지 않게 그때 값을 본다
  const dirtyNow = useRef(dirtyIn)
  dirtyNow.current = dirtyIn
  const locked = langLocked(saved.ko?.license ?? null, lang)
  const current = saved[lang]
  const action = textAction(current?.status ?? null, dirtyIn(lang))
  const errors = textErrors(form, lang, Boolean(saved.en || saved.ja))
  const set = (change: Partial<TextForm>) => setForms({ ...forms, [lang]: { ...form, ...change } })
  const setRef = (index: number, change: Partial<TextForm['refs'][number]>) => set({ refs: form.refs.map((ref, at) => at === index ? { ...ref, ...change } : ref) })
  const submit = async () => {
    const at = lang
    // 확인 대기 초안을 고치지 않았으면 그대로 공개(입력 검사 없이 — 서버가 넣은 글 그대로)
    if (action === 'publish') {
      if (busy) return
      const publish = () => dirtyNow.current(at)
        ? Promise.reject(new ApiError(409, 'TEXT_EDITED', '초안을 고쳤어요 · [고쳐서 공개]를 눌러 주세요'))
        : api.publishText(spot.id, at)
      await run(publish, `${LANG_NAME[at]} 글을 공개했어요`, () => {
        setSaved(state => { const text = state[at]; return text ? { ...state, [at]: { ...text, status: 'public' } } : state })
      })
      return
    }
    setTried(true)
    if (errors.length || busy) return
    const text = toText(form)
    const draft = current?.status === 'draft'
    await run(() => api.putText(spot.id, at, text), draft ? `${LANG_NAME[at]} 글을 고쳐 공개했어요` : `${LANG_NAME[at]} 글을 저장했어요`, () => {
      setSaved(state => ({ ...state, [at]: { ...text, status: 'public', author: 'operator', updatedAt: new Date().toISOString() } }))
      setForms(current => ({ ...current, [at]: toForm(text) }))
      setTried(false)
      onSaved()
    })
  }
  const remove = async () => {
    setSheet(null)
    const at = lang
    await run(() => api.deleteText(spot.id, at), `${LANG_NAME[at]} 글을 지웠어요`, () => {
      setSaved(state => ({ ...state, [at]: null }))
      setForms(current => ({ ...current, [at]: blank() }))
    })
  }
  const publishImage = (image: SpotImage) => run(() => api.publishImage(spot.id, image.id), `사진을 공개했어요 · ${image.placeName}`, () => {
    setImages(list => list.map(item => item.id === image.id ? { ...item, status: 'public' } : item))
  })
  const dropImage = async () => {
    const image = dropping
    setDropping(null)
    if (!image) return
    await run(() => api.deleteImage(spot.id, image.id), image.status === 'draft' ? '사진 후보를 버렸어요' : '사진을 내렸어요', () => {
      setImages(list => list.filter(item => item.id !== image.id))
    })
  }
  const source = webUrl(spot.sourceUrl)
  const saveLabel = saveLabelOf(lang, action, current?.status ?? null)
  return <>
    {bar}
    <div class="crumb"><a href={go('./spots.html')} onClick={event => { if (dirty) { event.preventDefault(); setSheet('leave') } }}>← 계절 명소</a></div>
    <h1>{spot.title} <span class="muted">{period(spot.startDate, spot.endDate)}</span></h1>
    <p class="muted small">{[spot.region, spot.place].filter(Boolean).join(' · ') || '—'} · 날짜 출처 {source ? <a href={source} target="_blank" rel="noopener noreferrer">{shown(spot.sourceName)}</a> : shown(spot.sourceName)}</p>
    <div class="tabs" role="tablist" aria-label="언어">{LANGS.map(item => <button role="tab" type="button" aria-selected={lang === item} onClick={() => { setLang(item); setTried(false) }}>
      {LANG_LABEL[item]} {tabState(saved[item])}{dirtyIn(item) ? ' ·' : ''}</button>)}</div>
    <section class="box">
      {current?.status === 'draft' ? <p class="warn" role="status">{current.author === 'ai' ? 'AI 가 쓴 초안이에요' : '확인 대기 글이에요'} · 앱에 아직 안 나가요. 읽어 보고 그대로 공개하거나 고쳐서 공개해 주세요.</p> : null}
      {locked ? <p class="warn" role="status">한국어 글이 공공누리 3유형이라 번역해 올릴 수 없어요</p> : null}
      <label class="field"><span>{LANG_NAME[lang]} 소개 글 <span class="muted small">{[...form.body].length.toLocaleString('ko-KR')}/{BODY_MAX.toLocaleString('ko-KR')}</span></span>
        <textarea rows={8} disabled={locked} value={form.body} placeholder="공식 자료를 참고해 자기 말로 써 주세요" onInput={event => set({ body: event.currentTarget.value })} />
      </label>
      {lang !== 'ko' && !saved[lang] ? <p class="muted small">비워 두면 앱에 한국어 글이 보여요.</p> : null}
    </section>
    <section class="box">
      <h2>참고한 곳 (필수 · {REFS_MAX}개까지)</h2>
      {form.refs.map((ref, index) => <div class="row ref-row">
        <input type="text" value={ref.name} maxLength={100} placeholder="이름(예: 창원시청)" aria-label={`참고한 곳 ${index + 1} 이름`} disabled={locked} onInput={event => setRef(index, { name: event.currentTarget.value })} />
        <input class="grow" type="url" value={ref.url} maxLength={500} placeholder="https://" aria-label={`참고한 곳 ${index + 1} 링크`} disabled={locked} onInput={event => setRef(index, { url: event.currentTarget.value })} />
        <button class="icon-btn" type="button" aria-label={`참고한 곳 ${index + 1} 빼기`} disabled={locked || form.refs.length === 1} onClick={() => set({ refs: form.refs.filter((_, at) => at !== index) })}><Icon name="close" /></button>
      </div>)}
      <button class="btn quiet small" type="button" disabled={locked || form.refs.length >= REFS_MAX} onClick={() => set({ refs: [...form.refs, { name: '', url: '' }] })}>+ 참고한 곳</button>
      <h2>글 출처</h2>
      <select value={form.license} aria-label="글 출처" disabled={locked} onChange={event => set({ license: TEXT_LICENSES.find(item => item === event.currentTarget.value) ?? 'own' })}>
        {TEXT_LICENSES.map(item => <option value={item}>{TEXT_LICENSE_LABEL[item]}</option>)}
      </select>
      <p class="muted small">공공누리 4유형 · 블로그 · 위키 글은 옮기지 않아요. 3유형은 한국어로만 올릴 수 있어요.</p>
    </section>
    <Photos images={images} busy={busy} onPublish={image => { void publishImage(image) }} onDelete={setDropping} />
    {tried && errors.length ? <ul class="errors" role="alert">{errors.map(error => <li>{error}</li>)}</ul> : null}
    <div class="sticky-cta">
      <button class="btn quiet" type="button" onClick={() => setSheet('preview')}>앱 미리보기</button>
      <span class="sp"></span>
      {saved[lang] ? <button class="btn quiet danger-text" type="button" disabled={busy} onClick={() => setSheet('delete')}>{LANG_LABEL[lang]} 글 지우기</button> : null}
      <button class="btn primary" type="button" disabled={busy || locked} onClick={submit}>{saveLabel}</button>
    </div>
    {sheet === 'preview' ? <SpotPreview spot={spot} forms={forms} saved={saved} onClose={() => setSheet(null)} /> : null}
    {sheet === 'leave' ? <Sheet title="저장하지 않고 나갈까요?" onClose={() => setSheet(null)}>
      <p>고친 글이 저장되지 않아요.</p>
      <div class="sheet-foot"><button class="btn quiet" type="button" onClick={() => setSheet(null)}>계속 쓰기</button><a class="btn danger" href={go('./spots.html')}>나가기</a></div>
    </Sheet> : null}
    {sheet === 'delete' ? <Sheet title={`${LANG_NAME[lang]} 글을 지울까요?`} onClose={() => setSheet(null)}>
      <p>{lang === 'ko' ? '한국어 글이 없으면 앱에 소개가 나가지 않아요.' : '앱에는 한국어 글이 보여요.'}{saved[lang]?.author === 'ai' ? ' 지운 AI 초안은 다시 만들지 않아요.' : ''}</p>
      <div class="sheet-foot"><button class="btn quiet" type="button" onClick={() => setSheet(null)}>그대로 두기</button><button class="btn danger" type="button" onClick={remove}>지우기</button></div>
    </Sheet> : null}
    {dropping ? <Sheet title={dropping.status === 'draft' ? '사진 후보를 버릴까요?' : '사진을 내릴까요?'} onClose={() => setDropping(null)}>
      <p>{dropping.placeName} 사진을 지워요. 지운 사진은 AI 가 다시 넣지 않아요.</p>
      <div class="sheet-foot"><button class="btn quiet" type="button" onClick={() => setDropping(null)}>그대로 두기</button><button class="btn danger" type="button" onClick={dropImage}>{dropping.status === 'draft' ? '버리기' : '내리기'}</button></div>
    </Sheet> : null}
    {toast}
  </>
}

function SpotPage() {
  const { load, reload } = useApi(() => api.spot(spotId), [])
  const missing = <Empty text="계절 명소를 찾지 못했어요" action={<a class="btn quiet" href={go('./spots.html')}>계절 명소로</a>} />
  return <Shell active="spots" title="소개 글 편집">
    {spotId ? <Loaded load={load} retry={() => reload()} notFound={missing}>{detail => <Editor detail={detail} onSaved={() => undefined} />}</Loaded> : missing}
  </Shell>
}

mount(<SpotPage />)
