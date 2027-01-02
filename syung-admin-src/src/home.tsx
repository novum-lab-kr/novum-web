// 관리 화면 '홈'(첫 화면): 서버 문제 · 새 버그 신고 · 오늘 쓴 회원 · 길찾기와 승차권 · 가입과 탈퇴 · 학습 오차 · 바깥 API 한도를 한눈에.
// 칸마다 따로 받는다 — 하나를 못 받아도 나머지는 보인다. 60초마다(탭이 보일 때) 다시 받는다. 셈은 home_data.mts
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { api, errorText, readLearning } from './api.mts';
import { rowNote } from './bug_reports_data.mts';
import type { ReportRow } from './bug_reports_data.mts';
import { Bars, Lines, Track, vars } from './charts.tsx';
import { barHeights } from './charts_data.mts';
import { mount, useShell } from './frame.tsx';
import { changeText, count, errorDays, lineErrors, totals } from './home_data.mts';
import type { Overview } from './home_data.mts';
import { lineColor } from './learning_data.mts';
import type { Learning } from './learning_data.mts';
import type { MemberStats } from './members_data.mts';
import { callLines } from './status_data.mts';
import type { StatusBody } from './status_data.mts';
import { dayLabel } from './time.mts';

interface Recent { total:number; unseen:number; reports:(ReportRow & { seenAt:number | null })[] }
interface Summary { total:number; unseen:number; daily:{ day:string; count:number }[] }
type Loaded<T> = { body:T | null; error:string | null };

// 주소 하나를 받아 둔다. 다시 받다 실패하면 앞서 받은 값은 두고 오류 줄만 더한다
function useLoad<T>(read:() => Promise<T>):Loaded<T> {
  const shell = useShell();
  const [loaded, setLoaded] = useState<Loaded<T>>({ body: null, error: null });
  useEffect(() => {
    const load = () => read().then(body => setLoaded({ body, error: null }), error => { if (!shell.failed(error)) setLoaded(prev => ({ ...prev, error: errorText(error) })) });
    load();
    const timer = setInterval(() => { if (!document.hidden) load() }, 60000);
    return () => clearInterval(timer);
  }, []);
  return loaded;
}

function Card({ title, link, loaded, children }:{ title:string; link?:[string, string]; loaded:Loaded<unknown>; children:ComponentChildren }) {
  return <section class="paper">
    <div class="hd"><h2>{title}</h2>{link ? <a class="sub" href={link[0]}>{link[1]}</a> : null}</div>
    {loaded.error ? <p class="bad" role="alert">{loaded.error}</p> : null}
    {loaded.body ? children : loaded.error ? null : <p class="sub">불러오는 중</p>}
  </section>;
}

const Axis = ({ from, to }:{ from:string; to:string }) => <div class="axis"><span>{from}</span><span>{to}</span></div>;

function Problems({ status }:{ status:Loaded<StatusBody> }) {
  const problems = status.body?.problems ?? [];
  let title = '서버 상태';
  if (status.body) title = problems.length ? `서버 문제 ${problems.length}건` : '서버 문제 없음';
  return <Card title={title} link={['/admin/status', '서버 상태 보기']} loaded={status}>
    {problems.length ? <ul class="rows">{problems.map(problem => <li key={problem.key}><a href="/admin/status"><b class="bad">{problem.text}</b></a></li>)}</ul> : null}
  </Card>;
}

function Reports({ recent, summary }:{ recent:Loaded<Recent>; summary:Loaded<Summary> }) {
  const unseen = recent.body?.unseen ?? 0, fresh = (recent.body?.reports ?? []).filter(report => !report.seenAt).slice(0, 5);
  const daily = summary.body?.daily ?? [];
  let title = '버그 신고';
  if (recent.body) title = unseen ? `새 버그 신고 ${count(unseen)}건` : '새 버그 신고 없음';
  return <Card title={title} link={['/admin/bug-reports', '신고 보기']} loaded={recent}>
    <ul class="rows">{fresh.map((report, index) => <li key={report.id} class={index > 1 ? 'pc' : ''}><a href={`/admin/bug-reports?id=${encodeURIComponent(report.id)}`}>
      <b>{report.text.slice(0, 80)}</b><span class="sub">{rowNote({ ...report, seenAt: report.at })}</span></a></li>)}</ul>
    {summary.error ? <p class="bad">{summary.error}</p> : null}
    {daily.length ? <>
      <h3 style={{ paddingTop: 16 }}>최근 {daily.length}일 신고</h3>
      <Bars height={112} values={daily.map(item => item.count)} titles={daily.map(item => `${dayLabel(item.day)} ${item.count}건`)} label={`최근 ${daily.length}일 버그 신고, 오늘 ${daily.at(-1)!.count}건`} />
      <Axis from={dayLabel(daily[0]!.day)} to={`오늘 ${count(daily.at(-1)!.count)}건`} />
    </> : null}
  </Card>;
}

function Usage({ overview }:{ overview:Loaded<Overview> }) {
  const usage = overview.body?.usage ?? [], today = usage.at(-1), days = usage.slice(-14), week = usage.slice(-7);
  return <div class="half">
    <Card title={today ? `오늘 쓴 회원 ${count(today.members)}명` : '오늘 쓴 회원'} loaded={overview}>
      <p class="sub">로그인한 회원만 셈</p>
      {days.length ? <><Bars values={days.map(item => item.members)} titles={days.map(item => `${dayLabel(item.day)} ${count(item.members)}명`)} label={`최근 ${days.length}일 날마다 쓴 회원, 오늘 ${today!.members}명`} />
        <Axis from={dayLabel(days[0]!.day)} to="오늘" /></> : null}
    </Card>
    <Card title={today ? `길찾기 ${count(today.routes)}번, 승차권 ${count(today.tickets)}번` : '길찾기와 승차권'} loaded={overview}>
      <p class="sub">오늘 로그인한 회원만</p>
      {week.length ? <><Lines label={`최근 ${week.length}일 길찾기와 승차권 횟수`} lines={[
        { name: '길찾기', color: 'var(--ink)', values: week.map(item => item.routes) }, { name: '승차권', color: '#ef7c1c', values: week.map(item => item.tickets) }]} />
        <Axis from={dayLabel(week[0]!.day)} to="오늘" /></> : null}
    </Card>
  </div>;
}

function Members({ stats }:{ stats:Loaded<MemberStats> }) {
  const body = stats.body, joined = (body?.daily ?? []).slice(-14);
  const left = new Map((body?.withdraw.daily ?? []).map(item => [item.day, item.count]));
  const leaves = joined.map(item => left.get(item.day) ?? 0);
  const tall = barHeights(joined.map(item => item.count)), deep = barHeights(leaves);
  return <Card title={body ? `회원 ${count(body.total)}명` : '회원'} link={['/admin/members', '회원 보기']} loaded={stats}>
    {body ? <><p class="sub">오늘 가입 {count(body.today)}명, 탈퇴 {count(body.withdraw.today)}명. 30일 가입 {count(body.month)}명, 탈퇴 {count(body.withdraw.month)}명</p>
      <div class="pair" role="img" aria-label={`최근 ${joined.length}일 가입은 위 막대, 탈퇴는 아래 막대`}>{joined.map((item, index) =>
        <span key={item.day} title={`${dayLabel(item.day)} 가입 ${item.count}명, 탈퇴 ${leaves[index]}명`}><u style={vars({ '--i': tall[index]! })}></u><s style={vars({ '--o': leaves[index] ? deep[index]! : 0 })}></s></span>)}</div>
      <Axis from="위 가입, 아래 탈퇴" to="오늘" /></> : null}
  </Card>;
}

function LearningCards({ learning, status }:{ learning:Loaded<Learning>; status:Loaded<StatusBody> }) {
  const days = errorDays(learning.body?.history), last = days.at(-1), errors = lineErrors(learning.body?.replay);
  const low = Math.min(...days.map(item => item.seconds)), calls = callLines(status.body?.calls ?? []).slice(0, 3);
  return { learning: <Card title={last ? `학습 오차 ${last.seconds}초` : '학습 오차'} link={['/admin/learning', '학습 보기']} loaded={learning}>
    {last ? <><p class="sub">{changeText(days)}</p>
      <Lines floor={Math.max(0, low - 2)} label={`최근 ${days.length}번 학습 오차 평균, ${days[0]!.seconds}초에서 ${last.seconds}초`} lines={[{ name: `${last.seconds}초`, color: '#00a84d', values: days.map(item => item.seconds) }]} />
      <Axis from={`${dayLabel(days[0]!.day)} ${days[0]!.seconds}초`} to={dayLabel(last.day)} /></> : <p class="sub">채점 기록 없음</p>}
  </Card>, lines: <section class="paper">
    <div class="hd"><h2>노선별 오차</h2>{errors ? <span class="sub">{errors.total}칸 중 {errors.passed}칸 통과</span> : null}</div>
    {errors ? <><div class="meters">{errors.lines.map(item => <div class="meter" key={item.line + item.window}>
      <span><span class="line" style={vars({ '--c': lineColor(item.line) })}>{item.line}</span><small class="sub block">{item.window}</small></span>
      <Track share={item.share} color={lineColor(item.line)} goal={item.goal} /><span class={item.passed ? 'good' : 'warn'}>{item.text}</span></div>)}</div>
      <p class="sub" style={{ paddingTop: 14 }}>열차 90%의 도착 오차. 점선이 기준 {errors.goal}초</p></> : <p class="sub">{learning.error ?? (learning.body ? '채점 기록 없음' : '불러오는 중')}</p>}
  </section>, calls: <Card title="바깥 API 하루 한도" link={['/admin/status', '서버 상태 보기']} loaded={status}>
    <div class="meters api">{calls.map(line => <div class="meter" key={line.key}><span>{line.label}</span><Track share={line.share ?? 0} color={line.level === 'bad' ? '#b3261e' : undefined} />
      <b class={line.level === 'bad' ? 'bad' : ''}>{line.share == null ? '기록 없음' : `${Math.round(line.share * 100)}%`}</b></div>)}</div>
  </Card> };
}

function HomePage() {
  const shell = useShell();
  const status = useLoad(() => api<StatusBody>('/status')), recent = useLoad(() => api<Recent>('/bug-reports/recent?page=1'));
  const summary = useLoad(() => api<Summary>('/bug-reports/summary')), overview = useLoad(() => api<Overview>('/overview'));
  const stats = useLoad(() => api<MemberStats>('/members/stats')), learning = useLoad(readLearning);
  useEffect(() => { if (status.body) shell.count('problems', status.body.problems.length) }, [status.body]);
  useEffect(() => { if (recent.body) shell.count('reports', recent.body.unseen) }, [recent.body]);
  const cards = LearningCards({ learning, status });
  return <>
    <h1 class="away">홈</h1>
    <div class="two">
      <div class="col">
        <Problems status={status} />
        <Reports recent={recent} summary={summary} />
      </div>
      <div class="col">
        <Usage overview={overview} />
        <div class="half"><Members stats={stats} />{cards.learning}</div>
        <div class="half">{cards.lines}{cards.calls}</div>
      </div>
    </div>
    <Card title="지금까지 쌓인 수" loaded={overview}>
      {overview.body ? <ul class="rows totals">{totals(overview.body).map(item => <li key={item.name}><b>{item.name} {item.value}</b><span class="sub">{item.note}</span></li>)}</ul> : null}
    </Card>
  </>;
}

mount('home', <HomePage />);
