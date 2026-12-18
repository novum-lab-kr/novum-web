// 수집 현황 — M-16(보기만). GET /admin/collect-runs?days=7|30(계약 7절).
// 돌린 차례마다 한 줄(시작 시각 · 상태 · 행사 수 · 새로 · 바뀜 · 사라짐 — 셈 전 수집이면 그 한 줄) → 출처별 펼침(실패는 오류 코드 그대로)
// · API 사용량(날짜별 · 한도 값이 없으면 "한도 모름"). 폰 폭은 같은 줄이 접힌다.
import { useState } from 'preact/hooks'
import { Empty, Icon, Loaded, PeriodTabs, Shell, mount, useApi } from './parts.tsx'
import { api } from './api.mts'
import { Bars, ChartCard, Donut, Legend } from './charts.tsx'
import type { Tone } from './charts.tsx'
import { RUN_STATUS_LABEL, changeLine, kstTime, monthDay, num, sourceLabel } from './data.mts'
import type { CollectRuns, RunStatus } from './contract.mts'

const BAD: RunStatus[] = ['partial', 'failed']
const sourceStatus = (status: string): string => RUN_STATUS_LABEL[status as RunStatus] ?? status
function statusClass(status: RunStatus): string | undefined {
  if (BAD.includes(status)) return 'bad'
  return status === 'success' ? 'ok' : undefined
}

// 그래프 줄 — 차례별 새로 · 바뀜 · 사라짐(셈 전 차례는 빈칸) · 상태 비율 · 날짜별 API 사용 합계(출처별은 아래 표)
const STATUS_TONE: Record<RunStatus, Tone> = { success: 'c3', partial: 'c4', failed: 'c2', running: 'c1' }
function CollectCharts({ runs, apiCalls }: CollectRuns) {
  const oldFirst = [...runs].reverse()
  const runLabels = oldFirst.map(run => kstTime(run.startedAt).split(' ')[0] ?? '')
  const changeSeries = [
    { name: '새로', tone: 'c1' as const, values: oldFirst.map(run => run.changes?.new ?? null) },
    { name: '바뀜', tone: 'c4' as const, values: oldFirst.map(run => run.changes?.changed ?? null) },
    { name: '사라짐', tone: 'c2' as const, values: oldFirst.map(run => run.changes ? run.changes.goneEnded + run.changes.goneOther : null) },
  ]
  const statuses = (Object.keys(STATUS_TONE) as RunStatus[])
    .map(status => ({ label: RUN_STATUS_LABEL[status], value: runs.filter(run => run.status === status).length, tone: STATUS_TONE[status] }))
    .filter(part => part.value > 0)
  const callSeries = [{ name: '부름', tone: 'c1' as const, values: apiCalls.map(day => day.sources.reduce((sum, source) => sum + source.calls, 0)) }]
  return <div class="charts">
    <ChartCard title="차례별 변화" note="빈칸은 서버가 세기 시작하기 전 수집이에요.">
      <Bars labels={runLabels} series={changeSeries} label="수집 차례별 새로 · 바뀜 · 사라짐" />
      <Legend items={[...changeSeries.map(item => ({ label: item.name, tone: item.tone })), { label: '셈 전', tone: 'not-yet' as const }]} />
    </ChartCard>
    <ChartCard title="수집 상태">
      <div class="donut-row">
        <Donut parts={statuses} center={`${num(runs.length)}번`} sub="돌린 차례" label={`수집 ${runs.length}번 상태별`} />
        <Legend items={statuses.map(part => ({ label: part.label, value: num(part.value), tone: part.tone }))} />
      </div>
    </ChartCard>
    {apiCalls.length ? <ChartCard title="날짜별 API 사용" note="모든 출처를 더한 부름 수 · 출처별은 아래 표에 있어요.">
      <Bars labels={apiCalls.map(day => monthDay(day.day))} series={callSeries} label="날짜별 API 부름 수(모든 출처 합계)" />
    </ChartCard> : null}
  </div>
}

function CollectPage() {
  const [days, setDays] = useState<7 | 30>(7)
  const { load, reload } = useApi(() => api.collect(days), [days])
  const [open, setOpen] = useState<number | null>(null)
  return <Shell active="collect" title="수집 현황">
    <div class="title-row"><h1>수집 현황</h1><PeriodTabs days={days} onDays={setDays} /></div>
    <Loaded load={load} retry={() => reload()}>{data => {
      const { runs, apiCalls: calls } = data
      if (!runs.length) return <Empty text="수집 기록이 없어요" />
      // 서버는 날짜 오름차순으로 준다 — 최신이 앞에 오게 뒤집어 쓴다(YYYY-MM-DD 라 문자열 비교로 된다)
      const apiCalls = [...calls].sort((left, right) => right.day.localeCompare(left.day))
      const latest = apiCalls[0]
      return <>
        <CollectCharts {...data} />
        <section class="box">
          <h2>돌린 차례</h2>
          <div class="day-list">{runs.map(run => <div class="day">
            <button class="day-head" type="button" aria-expanded={open === run.id} onClick={() => setOpen(open === run.id ? null : run.id)}>
              <b>{kstTime(run.startedAt)}</b>
              <span class={statusClass(run.status)}>{RUN_STATUS_LABEL[run.status]}</span>
              <span>행사 {num(run.events)}</span>
              <span class="muted">{changeLine(run.changes)}</span>
              <span class="sp"></span><span aria-hidden="true">{open === run.id ? '▾' : '▸'}</span>
            </button>
            {open === run.id ? <ul class="sources">{run.sources.map(source => <li class={source.errorCode ? 'bad' : undefined}>
              <b>{sourceLabel(source.source)}</b> 받음 {num(source.fetched)} · 부름 {num(source.calls)}{' '}
              {source.errorCode ? <span class="bad"><Icon name="error" small />실패 · {source.errorCode}</span> : <span class="muted">{sourceStatus(source.status)}</span>}
            </li>)}
              {run.details.map(detail => <li class={detail.failed ? 'bad' : undefined}>
                <b>{sourceLabel(detail.source)} 상세</b> 부름 {num(detail.calls)} · 실패 {num(detail.failed)}{detail.stoppedBy ? ` · 멈춤 ${detail.stoppedBy}` : ''}
              </li>)}
            </ul> : null}
          </div>)}</div>
          <p class="muted small">새로 · 바뀜 · 사라짐 수는 서버가 세기 시작한 뒤 수집부터 보여요.</p>
        </section>
        {latest ? <section class="box">
          <h2>API 사용량 · {monthDay(latest.day)}</h2>
          <table class="list"><thead><tr><th>출처</th><th class="n">사용 / 한도</th></tr></thead>
            <tbody>{latest.sources.map(source => <tr><td>{sourceLabel(source.source)}</td><td class="n">{num(source.calls)} / {source.dailyLimit == null ? '한도 모름' : num(source.dailyLimit)}</td></tr>)}</tbody></table>
          {apiCalls.length > 1 ? <details><summary class="muted small">지난 날짜 {apiCalls.length - 1}일</summary>
            <table class="list"><thead><tr><th>날짜</th><th>출처</th><th class="n">사용</th></tr></thead>
              <tbody>{apiCalls.slice(1).flatMap(day => day.sources.map(source => <tr><td>{monthDay(day.day)}</td><td>{sourceLabel(source.source)}</td><td class="n">{num(source.calls)}</td></tr>))}</tbody></table>
          </details> : null}
        </section> : null}
      </>
    }}</Loaded>
  </Shell>
}

mount(<CollectPage />)
