// 관리 화면 '버그 신고'(admin/bug-reports.html 의 <main>): 날짜 고르기 · 그날 신고 목록(쪽) · 상세(글 · 앱 정보 · 사건 표 · 회원 상세로) · 지우기.
// 셈은 admin/bug_reports_data.mts. 모양은 '회원'(members.tsx)을 따른다 — 날짜 · 쪽 · 고른 신고는 모듈 변수, 화면 상태는 view 하나.
// 신고를 열면(GET /bug-reports/<번호>) 서버가 관리 기록에 남긴다 — 좌표 · 회원번호가 담겨 있어서.
import { createRef, render } from 'preact';
import type { TargetedEvent } from 'preact';
import { when } from './members_data.mts';
import { STALE, appText, dayText, eventRows, facts, latestOnly, memberText, pageInfo } from './bug_reports_data.mts';
import type { ReportDetail, ReportPage } from './bug_reports_data.mts';

interface Msg { text:string; ok:boolean | null }
interface View {
  login:boolean;
  day:string; days:string[];
  pager:{ text:string; prev:boolean; next:boolean };
  rows:{ reports:ReportPage['reports'] } | { error:string } | null; on:string | null;
  shown:boolean; title:string; report:ReportDetail | null; confirm:string; msg:Msg; deleted:boolean;
}

let day = '', page = 1, picked:string | null = null;
let view:View = {
  login: false, day: '', days: [], pager: { text: '', prev: false, next: false }, rows: null, on: null,
  shown: false, title: '신고', report: null, confirm: '', msg: { text: '', ok: null }, deleted: false,
};
const main = document.querySelector('main')!;
const detailRef = createRef<HTMLElement>();
function set(patch:Partial<View>) { view = { ...view, ...patch }; render(<BugReportsPage />, main) }
const say = (text:string, ok = false) => set({ msg: { text, ok } });

// 바꾸는 요청(GET 말고)은 서버가 X-Requested-With: syung 을 본다
async function api<T>(path:string, options:RequestInit = {}):Promise<T | null> {
  const init:RequestInit = { credentials: 'same-origin', ...options };
  if (options.method && options.method !== 'GET') init.headers = { 'X-Requested-With': 'syung' };
  const response = await fetch('/api/admin' + path, init);
  if (response.status === 401) { set({ login: true }); throw new Error('로그인이 필요해요') }
  set({ login: false });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error?.message || `요청 실패(${response.status})`);
  return body as T;
}
const message = (error:unknown) => (error as Error).message;

// ---- 목록 ----
async function loadList() {
  try {
    const body = (await api<ReportPage>(`/bug-reports?day=${encodeURIComponent(day)}&page=${page}`))!;
    day = body.day;
    set({ day: body.day, days: body.days, pager: pageInfo(body), rows: { reports: body.reports }, on: picked });
  } catch (error) { set({ rows: { error: message(error) } }) }
}
const pickDay = (event:TargetedEvent<HTMLSelectElement>) => { day = event.currentTarget.value; page = 1; loadList() };
const pickRow = (target:EventTarget | null) => {
  const row = (target as Element).closest<HTMLElement>('tr[data-id]');
  if (row?.dataset.id) openReport(row.dataset.id);
};

// ---- 상세 · 지우기 ----
const opening = latestOnly();
async function openReport(id:string) {
  picked = id;
  set({ on: id, confirm: '', msg: { text: '', ok: null }, deleted: false, report: null });
  try {
    const report = await opening(id, () => api<ReportDetail>(`/bug-reports/${encodeURIComponent(id)}`));
    if (report === STALE) return;   // 그사이 다른 신고를 골랐다
    set({ shown: true, title: `신고 ${report!.id}`, report });
  } catch (error) { set({ shown: true, title: message(error) }); return }
  detailRef.current!.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function removeReport() {
  const id = picked;
  if (!id || view.confirm.trim() !== id) return say('확인용 신고 번호가 맞지 않아요');
  try {
    await api(`/bug-reports/${encodeURIComponent(id)}`, { method: 'DELETE' });
    say('지웠어요', true);
    set({ title: `신고 ${id} · 지워짐`, deleted: true, confirm: '' });
    picked = null; loadList();
  } catch (error) { say(message(error)) }
}

// ---- 그리기 ----
function ReportList() {
  const { rows } = view;
  if (!rows) return <tr><td colSpan={6}>불러오는 중</td></tr>;
  if ('error' in rows) return <tr><td colSpan={6}>{rows.error}</td></tr>;
  if (!rows.reports.length) return <tr><td colSpan={6}>이날 받은 신고가 없어요</td></tr>;
  return <>{rows.reports.map(report => <tr tabIndex={0} data-id={report.id} class={report.id === view.on ? 'on' : undefined}>
    <td>{when(report.at)}</td><td class="clip">{report.text}</td><td>{appText(report.app)}</td>
    <td class="n">{report.events.toLocaleString('ko-KR')}</td><td>{report.location ? '예' : '아니오'}</td><td>{memberText(report.memberId)}</td>
  </tr>)}</>;
}

function Message() {
  const { text, ok } = view.msg;
  let cls = 'msg';
  if (ok != null) cls = ok ? 'msg ok' : 'msg err';
  return <div class={cls} id="delMsg" role="status">{text}</div>;
}

function Detail() {
  const { report } = view;
  const rows = report ? eventRows(report.log) : [];
  return <section class="box" id="detail" aria-label="신고 상세" hidden={!view.shown} ref={detailRef}>
    <h2 id="dTitle">{view.title}</h2>
    {report && <>
      <dl class="facts" id="dFacts">{facts(report).map(([label, value]) => <div><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {report.memberId != null && <p class="note"><a href={`/admin/members?id=${report.memberId}`}>{report.memberId}번 회원 상세 보기</a></p>}

      <h3>사용자가 쓴 글</h3>
      <div class="said" id="dText">{report.text}</div>

      <h3>앱 사용 기록 · 폰 시각 차례</h3>
      <div class="tw"><table class="events">
        <thead><tr><th>폰 시각</th><th>종류</th><th>내용</th><th>좌표</th><th class="n">되풀이</th></tr></thead>
        <tbody id="dEvents">{rows.length
          ? rows.map(row => <tr>
            <td>{row.time}</td><td>{row.kind}</td>
            <td>{row.text}{row.stack && <pre class="stack">{row.stack}</pre>}</td>
            <td>{row.place}</td><td class="n">{row.count}</td>
          </tr>)
          : <tr><td colSpan={5}>기록이 없어요</td></tr>}</tbody>
      </table></div>

      <h3>지우기</h3>
      <div class="act danger">
        <p>이 신고(글 · 앱 사용 기록)가 서버에서 지워지고 되돌릴 수 없어요. 확인을 위해 신고 번호를 한 번 더 적어 주세요.</p>
        <div class="row">
          <input id="delConfirm" placeholder="신고 번호 다시 입력" aria-label="확인용 신고 번호" value={view.confirm}
            onInput={(event:TargetedEvent<HTMLInputElement>) => set({ confirm: event.currentTarget.value })} disabled={view.deleted} />
          <button class="btn danger" type="button" id="delBtn" disabled={view.deleted} onClick={removeReport}>지우기</button>
        </div>
        <Message />
      </div>
    </>}
  </section>;
}

function BugReportsPage() {
  return <>
    <p class="login" id="login" hidden={!view.login}>로그인이 풀렸어요. <a href="/admin/login.html?next=/admin/bug-reports">다시 로그인</a></p>

    <section class="box" aria-label="신고 목록">
      <h2>버그 신고</h2>
      <div class="search">
        <select id="day" aria-label="받은 날" value={view.day} onChange={pickDay}>
          {view.days.map(item => <option value={item}>{dayText(item)}</option>)}
        </select>
        <button class="btn quiet" type="button" id="reload" onClick={loadList}>다시 보기</button>
      </div>
      <div class="tw"><table>
        <thead><tr><th>받은 때</th><th>글(앞부분)</th><th>앱</th><th class="n">사건</th><th>위치</th><th>회원</th></tr></thead>
        <tbody class="pick" id="list" onClick={event => pickRow(event.target)} onKeyDown={event => { if (event.key === 'Enter') pickRow(event.target) }}><ReportList /></tbody>
      </table></div>
      <div class="pager"><span id="pageText">{view.pager.text}</span>
        <button class="btn quiet" type="button" id="prev" disabled={!view.pager.prev} onClick={() => { page -= 1; loadList() }}>이전</button>
        <button class="btn quiet" type="button" id="next" disabled={!view.pager.next} onClick={() => { page += 1; loadList() }}>다음</button></div>
      <p class="note">신고를 열면 좌표 · 회원번호가 보여서 볼 때마다 관리 기록에 남아요. 신고는 받은 날부터 90일 뒤 지워져요.</p>
    </section>

    <Detail />
  </>;
}

// HTML 에 있던 첫 그림을 비우고 그 자리에 그린다
main.textContent = '';
set({});
loadList();
