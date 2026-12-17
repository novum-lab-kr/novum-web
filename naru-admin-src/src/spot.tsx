// 계절 명소 소개 글 편집 — M-14 · 앱 미리보기 M-15. 주소 ?id=<명소>. GET /admin/season-spots/:id(계약 6절).
// 언어 탭(한 · EN · 日 — 자동 번역 없음) · 본문 · 참고한 곳(이름 + 링크 · 1~10 · legal 12/16) · 글 출처(직접 씀 · 공공누리 1 · 3유형).
// 저장 = 그 언어만 PUT(저장하면 공개) · 지우기 = DELETE. 한국어가 3유형이면 영 · 일을 쓸 수 없다(서버 409 ADMIN_TEXT_KOGL3).
// 확인 대기(AI 초안 · 사용자 결정 12-16): [글 모두 공개] = 명소마다 한 번 POST …/texts/publish(12-18) · 고친 초안은 그 언어 [고쳐서 공개] = PUT.
// 사진 = 서버가 넣은 TourAPI 관광지 사진 후보(공공누리 1 · 3유형 · 2장까지) — [공개] · [지우기](지운 초안은 다시 안 만든다).
// 고친 뒤 나가려 하면 화면 안에서 "저장하지 않고 나갈까요?" 확인.
import { useRef, useState } from 'preact/hooks'
import { Empty, Icon, Loaded, PhonePreview, Sheet, Shell, go, mount, useApi, useSave } from './parts.tsx'
import { ApiError, api } from './api.mts'
import { BODY_MAX, LANG_LABEL, LANG_NAME, REFS_MAX, SPOT_STATUS_LABEL, TEXT_LICENSE_LABEL, appText, changedLangs, draftLangs, hiddenTexts, imageLicense, langLocked, period, publishedTexts, putText, seenAt, shown, textAction, textErrors, webUrl } from './data.mts'
import type { HiddenTexts, TextForm } from './data.mts'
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
// 언어별 저장 버튼 글자 — 고친 초안은 고쳐서 공개 · 그 밖은 저장(안 고친 초안은 묶음 버튼으로 공개)
const saveLabelOf = (lang: Lang, status: SpotText['status'] | null): string => {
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
  const savedNow = useRef(saved)
  savedNow.current = saved
  const [rereading, setRereading] = useState(false)
  const [hidden, setHidden] = useState<HiddenTexts>({})
  const unhide = (item: Lang) => setHidden(state => { const next = { ...state }; delete next[item]; return next })
  const locked = langLocked(saved.ko?.license ?? null, lang)
  const current = saved[lang]
  const action = textAction(current?.status ?? null, dirtyIn(lang))
  const errors = textErrors(form, lang, Boolean(saved.en || saved.ja))
  const set = (change: Partial<TextForm>) => setForms({ ...forms, [lang]: { ...form, ...change } })
  const setRef = (index: number, change: Partial<TextForm['refs'][number]>) => set({ refs: form.refs.map((ref, at) => at === index ? { ...ref, ...change } : ref) })
  // 409 뒤 — 다시 읽어 바뀐 글을 보여 준다(다시 공개는 사용자가 누른다). 고치던 언어의 입력은 그대로 둔다
  const reread = async () => {
    setRereading(true)
    try {
      const fresh = await api.spot(spot.id)
      const before = savedNow.current
      const old = formsOf(before)
      const server = formsOf(fresh.texts)
      const keep = (item: Lang, form: TextForm) => JSON.stringify(toText(form)) === JSON.stringify(toText(old[item])) ? server[item] : form
      setForms(state => ({ ko: keep('ko', state.ko), en: keep('en', state.en), ja: keep('ja', state.ja) }))
      const dirtyThen = dirtyNow.current
      setHidden(state => hiddenTexts(state, before, fresh.texts, dirtyThen))
      setSaved(fresh.texts)
      const first = changedLangs(before, fresh.texts)[0]
      if (first) setLang(first)
    } catch {
      // 못 읽으면 본 값이 그대로라 다시 눌러도 409 — 오류 줄은 이미 떠 있다
    } finally {
      setRereading(false)
    }
  }
  const publishAll = async () => {
    if (busy || rereading) return
    const drafts = draftLangs(saved)
    const seen = seenAt(saved)
    // 고치던 초안이 있으면 고치기 전 글이 공개되지 않게 막는다
    const publish = () => {
      const edited = drafts.find(item => dirtyNow.current(item))
      return edited
        ? Promise.reject(new ApiError(409, 'TEXT_EDITED', `${LANG_NAME[edited]} 초안을 고쳤어요 · [${LANG_LABEL[edited]} 고쳐서 공개]를 먼저 눌러 주세요`))
        : api.publishTexts(spot.id, seen)
    }
    await run(publish, '글을 모두 공개했어요', () => {
      setSaved(state => publishedTexts(state, seen))
    }, error => {
      if (error instanceof ApiError && error.code === 'ADMIN_TEXT_CHANGED') void reread()
    })
  }
  const submit = async () => {
    const at = lang
    setTried(true)
    if (errors.length || busy || rereading) return
    const text = toText(form)
    const draft = current?.status === 'draft'
    let fresh: SpotText | null = null
    const put = async () => {
      await api.putText(spot.id, at, text)
      // 다음 묶음 공개에 보낼 updatedAt — 못 읽어도 저장은 된 것
      fresh = await api.spot(spot.id).then(latest => latest.texts[at], () => null)
    }
    await run(put, draft ? `${LANG_NAME[at]} 글을 고쳐 공개했어요` : `${LANG_NAME[at]} 글을 저장했어요`, () => {
      setSaved(state => ({ ...state, [at]: putText(text, fresh, new Date().toISOString()) }))
      setForms(current => ({ ...current, [at]: toForm(text) }))
      unhide(at)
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
      unhide(at)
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
  const serverText = hidden[lang]
  const saveLabel = saveLabelOf(lang, current?.status ?? null)
  return <>
    {bar}
    <div class="crumb"><a href={go('./spots.html')} onClick={event => { if (dirty) { event.preventDefault(); setSheet('leave') } }}>← 계절 명소</a></div>
    <h1>{spot.title} <span class="muted">{period(spot.startDate, spot.endDate)}</span></h1>
    <p class="muted small">{[spot.region, spot.place].filter(Boolean).join(' · ') || '—'} · 날짜 출처 {source ? <a href={source} target="_blank" rel="noopener noreferrer">{shown(spot.sourceName)}</a> : shown(spot.sourceName)}</p>
    <div class="tabs" role="tablist" aria-label="언어">{LANGS.map(item => <button role="tab" type="button" aria-selected={lang === item} onClick={() => { setLang(item); setTried(false) }}>
      {LANG_LABEL[item]} {tabState(saved[item])}{dirtyIn(item) ? ' ·' : ''}</button>)}</div>
    <section class="box">
      {current?.status === 'draft' ? <p class="warn" role="status">{current.author === 'ai' ? 'AI 가 쓴 초안이에요' : '확인 대기 글이에요'} · 앱에 아직 안 나가요. 읽어 보고 그대로 공개하거나 고쳐서 공개해 주세요.</p> : null}
      {serverText === null ? <p class="warn" role="status">고치는 동안 이 글이 지워졌어요 · 저장하면 다시 생겨요</p> : null}
      {serverText ? <div class="warn" role="status">
        <b>고치는 동안 이 글이 바뀌었어요 · 저장하면 아래 글을 덮어요</b>
        <p class="pre">{serverText.body}</p>
        {serverText.refs.map(ref => <p class="small">{ref.name} · {ref.url}</p>)}
        <p class="small">글 출처 · {TEXT_LICENSE_LABEL[serverText.license]}</p>
      </div> : null}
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
      {draftLangs(saved).length ? <button class={action === 'publish' ? 'btn primary' : 'btn quiet'} type="button" disabled={busy || rereading} onClick={publishAll}>글 모두 공개</button> : null}
      {action === 'save' ? <button class="btn primary" type="button" disabled={busy || rereading || locked} onClick={submit}>{saveLabel}</button> : null}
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
