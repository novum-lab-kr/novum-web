// 회원 통계 — M-17(보기만 · 숫자만). GET /admin/members/stats?days=7|30(계약 7절 · 날짜 오래된 순으로 온다 → 최근부터 보인다).
// 가입 · 계정 삭제 · 내 여행 담기를 날짜 묶음으로만 — 회원 한 명씩 보기는 만들지 않는다(legal 12/16).
// 서버가 세기 시작한 날(countingSince) 앞은 0 이 아니라 「세기 전」 · 합계도 센 날만.
import { useState } from 'preact/hooks'
import { Empty, Loaded, PeriodTabs, Shell, mount, useApi } from './parts.tsx'
import { api } from './api.mts'
import { counted, monthDay, num } from './data.mts'
import { Bars, ChartCard, Legend, Line } from './charts.tsx'

function MembersPage() {
  const [days, setDays] = useState<7 | 30>(7)
  const { load, reload } = useApi(() => api.members(days), [days])
  return <Shell active="members" title="회원 통계">
    <div class="title-row"><h1>회원 통계</h1><PeriodTabs days={days} onDays={setDays} /></div>
    <Loaded load={load} retry={() => reload()} skeleton={3}>{stats => {
      if (!stats.days.length) return <Empty text="아직 숫자가 없어요" />
      const list = [...stats.days].reverse()
      const real = list.filter(day => counted(day.day, stats.countingSince))
      const sum = (pick: (day: typeof list[number]) => number) => real.reduce((total, day) => total + pick(day), 0)
      // 그래프는 오래된 날부터(서버 순서 그대로) · 세기 전 날은 null → 빈칸
      const oldFirst = stats.days
      const labels = oldFirst.map(day => monthDay(day.day))
      const known = (day: typeof list[number], value: number): number | null => counted(day.day, stats.countingSince) ? value : null
      const cell = (day: typeof list[number], value: number) => counted(day.day, stats.countingSince) ? num(value) : <span class="muted">세기 전</span>
      return <>
        <section class="stats">
          <div class="box stat"><small>지금 회원</small><b>{num(stats.members)}</b></div>
          <div class="box stat"><small>가입 · {days}일</small><b>{real.length ? num(sum(day => day.signups)) : '—'}</b></div>
          <div class="box stat"><small>계정 삭제 · {days}일</small><b>{real.length ? num(sum(day => day.deletions)) : '—'}</b></div>
          <div class="box stat"><small>내 여행 담기 · {days}일</small><b>{real.length ? num(sum(day => day.tripAdds)) : '—'}</b></div>
        </section>
        <div class="charts">
          <ChartCard title="날짜별 가입 · 삭제">
            <Bars labels={labels} series={[{ name: '가입', tone: 'c1', values: oldFirst.map(day => known(day, day.signups)) }, { name: '삭제', tone: 'c2', values: oldFirst.map(day => known(day, day.deletions)) }]} label={`${days}일 날짜별 가입 · 계정 삭제`} />
            <Legend items={[{ label: '가입', tone: 'c1' }, { label: '삭제', tone: 'c2' }, { label: '세기 전', tone: 'not-yet' }]} />
          </ChartCard>
          <ChartCard title="날짜별 내 여행 담기">
            <Line labels={labels} values={oldFirst.map(day => known(day, day.tripAdds))} tone="c3" name="담기" label={`${days}일 날짜별 내 여행 담기`} />
            <Legend items={[{ label: '담기', tone: 'c3' }, { label: '세기 전', tone: 'not-yet' }]} />
          </ChartCard>
        </div>
        <section class="box"><table class="list">
          <thead><tr><th>날짜</th><th class="n">가입</th><th class="n">삭제</th><th class="n">담기</th></tr></thead>
          <tbody>{list.map(day => <tr><td>{monthDay(day.day)}</td><td class="n">{cell(day, day.signups)}</td><td class="n">{cell(day, day.deletions)}</td><td class="n">{cell(day, day.tripAdds)}</td></tr>)}</tbody>
        </table></section>
        <p class="muted small">회원 한 명씩은 보지 않아요 — 날짜별 숫자만 있어요.{stats.countingSince ? ` ${monthDay(stats.countingSince)}부터 셌어요.` : ' 아직 세기 전이에요.'}</p>
      </>
    }}</Loaded>
  </Shell>
}

mount(<MembersPage />)
