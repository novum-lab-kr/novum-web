// 나루 어드민 메인(대시보드) — M-02 "오늘 할 일" · GET /admin/dashboard 하나로 그린다.
// 카드 순서 = 할 일 순서(운영자 1명 · 하루 30분 — admin-plan 4절): 확인 대기(사유별) → 어제 수집 → 계절 명소 영·일 "아직" → 홈 배너.
// 확인 대기 0 · 소개 글 빈 곳 0 · 계절 명소 확인 대기(AI 초안 글 · 사진) 0 이면 "오늘 할 일 없음"(계약 3절).
import { Icon, Shell, Loaded, useApi, go, mount } from './parts.tsx'
import { ChartCard, Donut, Legend, Meters, TONES } from './charts.tsx'
import { api } from './api.mts'
import { REASON_LABEL, RUN_STATUS_LABEL, changeLine, kstTime, num } from './data.mts'
import { LANGS, REVIEW_REASONS } from './contract.mts'
import type { Dashboard } from './contract.mts'

function PendingCard({ review }: { review: Dashboard['review'] }) {
  if (!review.total) return <section class="box card done"><h2>확인 대기</h2><p>오늘 확인할 행사가 없어요</p></section>
  return <section class="box card todo">
    <h2>확인 대기 <b class="big">{review.total}건</b></h2>
    <p class="chips">{REVIEW_REASONS.filter(reason => review.byReason[reason]).map(reason =>
      <a class="chip" href={go('./pending.html', { reason })}>{REASON_LABEL[reason]} {review.byReason[reason]}</a>)}</p>
    <a class="btn primary cta" href={go('./pending.html')}>확인 대기 처리</a>
  </section>
}

function CollectCard({ last }: { last: Dashboard['lastCollect'] }) {
  return <a class="box card link" href={go('./collect.html')}>
    <h2>어제 수집</h2>
    {last ? <>
      <p>{kstTime(last.startedAt)} · {RUN_STATUS_LABEL[last.status]}</p>
      <p class="muted">{changeLine(last.changes)}</p>
      {last.status === 'failed' || last.status === 'partial' ? <p class="bad"><Icon name="error" small />실패한 출처가 있어요</p> : null}
    </> : <p class="muted">수집 기록이 없어요</p>}
  </a>
}

function SpotCard({ spots }: { spots: Dashboard['seasonSpots'] }) {
  const drafts = spots.drafts.texts + spots.drafts.images
  // 모두 채우고 확인 대기도 없으면 카드 숨김
  if (!drafts && !LANGS.some(lang => spots.missing[lang])) return null
  return <section class="box card">
    <h2>계절 명소 소개 글</h2>
    <p class="chips">
      {drafts ? <a class="chip" href={go('./spots.html', { draft: '1' })}>확인 대기 글 {spots.drafts.texts} · 사진 {spots.drafts.images}</a> : null}
      {spots.missing.ko ? <a class="chip" href={go('./spots.html', { missing: 'ko' })}>한국어 아직 {spots.missing.ko}곳</a> : null}
      {spots.missing.en ? <a class="chip" href={go('./spots.html', { missing: 'en' })}>영어 아직 {spots.missing.en}곳</a> : null}
      {spots.missing.ja ? <a class="chip" href={go('./spots.html', { missing: 'ja' })}>일본어 아직 {spots.missing.ja}곳</a> : null}
    </p>
  </section>
}

function BannerCard({ banners }: { banners: Dashboard['banners'] }) {
  return <a class="box card link" href={go('./banners.html')}>
    <h2>홈 배너</h2>
    {banners.live ? <p>노출 중 {banners.live}/{banners.limit}</p> : <p class="muted">앱 홈에 배너가 없어요</p>}
  </a>
}

// 그래프 줄 — 같은 GET /admin/dashboard 값으로(더 부르지 않는다)
function DashCharts({ data }: { data: Dashboard }) {
  const reasons = REVIEW_REASONS.map((reason, index) => ({ label: REASON_LABEL[reason], value: data.review.byReason[reason], tone: TONES[index % TONES.length] ?? 'c1' }))
  const changes = data.lastCollect?.changes ?? null
  const { live, limit } = data.banners
  return <div class="charts">
    <ChartCard title="확인 대기 사유">
      <div class="donut-row">
        <Donut parts={reasons} center={`${num(data.review.total)}건`} sub="확인 대기" label={`확인 대기 ${data.review.total}건 사유별`} />
        <Legend items={reasons.map(part => ({ label: part.label, value: num(part.value), tone: part.tone }))} />
      </div>
    </ChartCard>
    <ChartCard title="어제 수집 변화" note={changes ? `행사 ${num(changes.previous)} → ${num(changes.current)}` : undefined}>
      {changes ? <Meters parts={[
        { label: '새로', value: changes.new, tone: 'c1' },
        { label: '바뀜', value: changes.changed, tone: 'c4' },
        { label: '사라짐', value: changes.goneEnded + changes.goneOther, tone: 'c2' },
      ]} /> : <p class="muted">{data.lastCollect ? changeLine(null) : '수집 기록이 없어요'}</p>}
    </ChartCard>
    <ChartCard title="홈 배너 노출">
      <div class="donut-row">
        <Donut parts={[{ label: '노출 중', value: live, tone: 'c3' }]} total={limit} center={`${live}/${limit}`} sub="노출 중" label={`홈 배너 노출 ${live}/${limit}`} />
        <Legend items={[{ label: '노출 중', value: num(live), tone: 'c3' }, { label: '빈 자리', value: num(Math.max(limit - live, 0)), tone: 'not-yet' }]} />
      </div>
    </ChartCard>
  </div>
}

function MainPage() {
  const { load, reload } = useApi(() => api.dashboard(), [])
  return <Shell active="index" title="메인">
    <h1>오늘 할 일</h1>
    <Loaded load={load} retry={() => reload()} skeleton={4}>{data => {
      const { missing, drafts } = data.seasonSpots
      const nothing = !data.review.total && !LANGS.some(lang => missing[lang]) && !drafts.texts && !drafts.images
      return <>
        <div class="cards">
          {nothing ? <p class="all-done">오늘 할 일 없음</p> : null}
          <PendingCard review={data.review} />
          <CollectCard last={data.lastCollect} />
          <SpotCard spots={data.seasonSpots} />
          <BannerCard banners={data.banners} />
        </div>
        <DashCharts data={data} />
      </>
    }}</Loaded>
  </Shell>
}

mount(<MainPage />)
