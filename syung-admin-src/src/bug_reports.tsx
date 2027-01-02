// 관리 화면 '버그 신고': 최근 14일 · 앱 버전별 수, 신고 목록(모든 날짜 · 날짜별), 상세(글 · 앱 정보 · 실패 · 사용 기록 · 좌표), 지우기.
// 신고를 열면 서버가 관리 기록에 남기고(좌표 · 회원번호가 있어서), 화면이 「봤음」(/seen)을 표시한다 — 그래서 저절로 열지 않는다.
// 주소 ?id=<신고 번호> 로 오면 그 신고를 연다(홈의 신고 줄). 셈은 bug_reports_data.mts · 틀은 frame.tsx
import { useEffect, useRef, useState } from 'preact/hooks';
import { api, errorText } from './api.mts';
import { STALE, dayText, eventRows, facts, latestOnly, memberText, pageInfo, rowNote, terms } from './bug_reports_data.mts';
import type { EventRow, ReportDetail, ReportPage, ReportRow, ReportSummary } from './bug_reports_data.mts';
import { Bars, Track } from './charts.tsx';
import { mount, useShell } from './frame.tsx';
import { Say, useSend } from './send.tsx';
import { dayLabel, moment } from './time.mts';

const FIRST_EVENTS = 5;
type List = Pick<ReportPage, 'total' | 'page' | 'pageSize' | 'reports'>;

function Counts({ summary }:{ summary:ReportSummary }) {
  const { daily, versions } = summary, most = Math.max(1, ...versions.map(item => item.count)), today = daily.at(-1);
  return <div class="half tight">
    {today ? <div><p class="sub">최근 {daily.length}일</p>
      <Bars height={72} values={daily.map(item => item.count)} titles={daily.map(item => `${dayLabel(item.day)} ${item.count}건`)} label={`최근 ${daily.length}일 버그 신고, 오늘 ${today.count}건`} />
      <div class="axis"><span>{dayLabel(daily[0]!.day)}</span><span>오늘 {today.count}건</span></div></div> : null}
    {versions.length ? <div><p class="sub">앱 버전별</p><div class="meters">{versions.slice(0, 3).map(item => <div class="meter" key={item.version}>
      <span>{item.version ?? '기록 없음'}</span><Track share={item.count / most} /><span>{item.count.toLocaleString('ko-KR')}건</span></div>)}</div></div> : null}
  </div>;
}

const Facts = ({ rows }:{ rows:[string, string][] }) => <>{rows.map(([name, value]) => <tr key={name}><th scope="row" class="sub" style={{ width: '34%' }}>{name}</th><td class="l" style={{ width: '66%' }}>{value}</td></tr>)}</>;

const Events = ({ rows }:{ rows:EventRow[] }) => <table><tbody>{rows.map((row, index) => <tr key={index}>
  <td class={row.failed ? 'l bad' : 'l'} style={{ width: '34%' }}>{row.time}</td>
  <td class={row.failed ? 'l bad' : 'l'} style={{ width: '66%' }}>{[row.kind, row.text, row.count].filter(Boolean).join(' ')}{row.stack ? <pre class="stack">{row.stack}</pre> : null}</td></tr>)}</tbody></table>;

function Remove({ id, removed }:{ id:string; removed:() => void }) {
  const { busy, message, send } = useSend();
  const [typed, setTyped] = useState('');
  return <details><summary>신고 지우기</summary>
    <form onSubmit={event => {
      event.preventDefault();
      send(typed.trim() === id ? '' : '신고 번호가 맞지 않아요', async () => { await api(`/bug-reports/${encodeURIComponent(id)}`, 'DELETE'); removed(); return '지웠어요' });
    }}>
      <p class="sub">글과 앱 사용 기록이 서버에서 지워지고 되돌릴 수 없어요</p>
      <label class="sub" for="again">지우려면 신고 번호를 다시 입력</label><input id="again" autocomplete="off" value={typed} onInput={event => setTyped(event.currentTarget.value)} />
      <Say message={message} />
      <div class="acts"><button class="soft bad" type="submit" disabled={busy}>신고 지우기</button></div>
    </form></details>;
}

function Detail({ report, removed }:{ report:ReportDetail; removed:() => void }) {
  const [all, setAll] = useState(false);
  const rows = eventRows(report.log), failed = rows.filter(row => row.failed), latest = rows.toReversed();   // 사용 기록은 최근 것 먼저
  const places = rows.filter(row => row.place), shown = all ? latest : latest.slice(0, FIRST_EVENTS);
  return <>
    <div class="hd"><h2>신고 {report.id}</h2><span class="sub">{moment(report.at)}</span></div>
    <p class="said">{report.text}</p>
    <table><tbody>
      <Facts rows={facts(report)} />
      <tr><th scope="row" class="sub">회원</th><td class="l">{report.memberId == null ? memberText(null) : <a href={`/admin/members?id=${report.memberId}`}>{memberText(report.memberId)} 회원 상세 보기</a>}</td></tr>
    </tbody></table>
    {failed.length ? <><h3 style={{ paddingTop: 14 }}>신고 전 실패 {failed.length.toLocaleString('ko-KR')}건</h3><Events rows={failed.slice(-FIRST_EVENTS).reverse()} /></> : null}
    <details><summary>앱 사용 기록 {rows.length.toLocaleString('ko-KR')}건</summary>
      {rows.length ? <Events rows={shown} /> : <p class="sub">기록이 없어요</p>}
      {shown.length < rows.length ? <div class="acts"><button class="soft" type="button" onClick={() => setAll(true)}>{(rows.length - shown.length).toLocaleString('ko-KR')}건 더 보기</button></div> : null}
    </details>
    <details><summary>좌표와 약관 판</summary><table><tbody>
      <Facts rows={terms(report)} />
      {places.map((row, index) => <tr key={index}><th scope="row" class="sub">{row.time}</th><td class="l">{row.place}</td></tr>)}
      {places.length ? null : <tr><th scope="row" class="sub">좌표</th><td class="l">기록 없음</td></tr>}
    </tbody></table></details>
    <Remove id={report.id} removed={removed} />
  </>;
}

function ReportsPage() {
  const shell = useShell();
  const [summary, setSummary] = useState<ReportSummary | null>(null), [days, setDays] = useState<string[]>([]);
  const [day, setDay] = useState(''), [list, setList] = useState<List | null>(null), [listError, setListError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null), [report, setReport] = useState<ReportDetail | null>(null), [detailError, setDetailError] = useState<string | null>(null);
  const opening = useRef(latestOnly()).current, listing = useRef(latestOnly()).current;

  const loadSummary = () => {
    api<ReportSummary>('/bug-reports/summary').then(body => { setSummary(body); shell.count('reports', body.unseen) }, shell.failed);   // 그래프는 덤 — 못 받으면 안 보인다
    api<ReportPage>('/bug-reports?page=1').then(body => setDays(body.days), shell.failed);
  };
  // wanted: '' 는 모든 날짜
  async function loadList(wanted:string, page:number) {
    try {
      const path = wanted ? `/bug-reports?day=${encodeURIComponent(wanted)}&page=${page}` : `/bug-reports/recent?page=${page}`;
      const body = await listing(path, () => api<List>(path));
      if (body !== STALE) { setList(body); setListError(null) }
    } catch (error) { if (!shell.failed(error)) setListError(errorText(error)) }
  }
  async function markSeen(id:string) {
    try {
      const seen = await api<Pick<ReportRow, 'id' | 'seenAt' | 'seenBy'>>(`/bug-reports/${encodeURIComponent(id)}/seen`, 'POST');
      setList(prev => prev && { ...prev, reports: prev.reports.map(row => row.id === id ? { ...row, ...seen } : row) });
      loadSummary();
    } catch (error) { if (!shell.failed(error)) setDetailError(`봤음으로 표시하지 못했어요. ${errorText(error)}`) }
  }
  async function open(id:string) {
    setPicked(id); setReport(null); setDetailError(null);
    try {
      const body = await opening(id, () => api<ReportDetail>(`/bug-reports/${encodeURIComponent(id)}`));
      if (body === STALE) return;   // 그사이 다른 신고를 골랐다
      setReport(body);
      markSeen(id);
    } catch (error) { if (!shell.failed(error)) setDetailError(errorText(error)) }
  }
  const close = () => { setPicked(null); setReport(null); setDetailError(null) };
  const refresh = () => { loadSummary(); loadList(day, list?.page ?? 1) };

  useEffect(() => {
    loadSummary(); loadList('', 1);
    const asked = new URLSearchParams(location.search).get('id');
    if (asked) open(asked);
  }, []);
  // 폰은 목록과 상세를 번갈아 보인다(admin.css .app[data-open])
  useEffect(() => { document.querySelector<HTMLElement>('#app')!.dataset.open = picked ? 'yes' : 'no'; if (picked && innerWidth <= 760) scrollTo(0, 0) }, [picked]);

  const pager = list && pageInfo(list), thisYear = days[0]?.slice(0, 4);
  return <div class="member">
    <section class="paper list">
      <div class="hd"><h1>버그 신고</h1><button class="soft" type="button" onClick={refresh}>다시 보기</button></div>
      {summary ? <Counts summary={summary} /> : null}
      <label class="sub" for="day">날짜</label>
      <select id="day" value={day} onChange={event => { const wanted = event.currentTarget.value; setDay(wanted); loadList(wanted, 1) }}>
        <option value="">모든 날짜</option>{days.map(item => <option key={item} value={item}>{dayText(item, thisYear)}</option>)}
      </select>
      {listError ? <p class="bad" role="alert">{listError}</p> : null}
      {list ? <ul class="rows">{list.reports.map(row => <li key={row.id}><a class={row.id === picked ? 'on' : ''} href={`/admin/bug-reports?id=${encodeURIComponent(row.id)}`}
        onClick={event => { if (event.metaKey || event.ctrlKey || event.shiftKey) return; event.preventDefault(); open(row.id) }}><b>{row.text}</b><span class="sub">{rowNote(row)}</span></a></li>)}</ul>
        : listError ? null : <p class="sub">불러오는 중</p>}
      {list && !list.reports.length ? <p class="note">받은 신고가 없어요</p> : null}
      {pager && (pager.prev || pager.next) ? <div class="pager"><span class="sub">{pager.text}</span>
        <button class="soft" type="button" disabled={!pager.prev} onClick={() => loadList(day, list.page - 1)}>이전</button>
        <button class="soft" type="button" disabled={!pager.next} onClick={() => loadList(day, list.page + 1)}>다음</button></div> : null}
    </section>
    <section class="paper detail" aria-label="신고 상세">
      {picked ? <button class="soft back" type="button" onClick={close}>목록</button> : null}
      {detailError ? <p class="bad" role="alert">{detailError}</p> : null}
      {report ? <Detail key={report.id} report={report} removed={() => { close(); refresh() }} /> : null}
      {picked && !report && !detailError ? <p class="sub">불러오는 중</p> : null}
      {picked ? null : <p class="sub">목록에서 신고를 고르세요</p>}
      <p class="sub" style={{ paddingTop: 10 }}>열면 관리 기록에 남고, 받은 지 90일 뒤 지워짐</p>
    </section>
  </div>;
}

mount('bug-reports', <ReportsPage />);
