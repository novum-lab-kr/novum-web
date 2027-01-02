// 관리 화면 '관리자 계정': 계정 목록 · 지우기(이름을 다시 입력) · 추가(내 지금 비밀번호 확인) · 내 비밀번호 바꾸기 · 관리 기록.
// 내 비밀번호를 바꾸면 이 브라우저의 로그인도 풀려 로그인 화면으로 보낸다. 셈은 admins_data.mts · 틀은 frame.tsx
import type { TargetedEvent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { addProblem, loginText, logRow, passwordProblem } from './admins_data.mts';
import type { Admin, LogPage, LogRow } from './admins_data.mts';
import { api, errorText } from './api.mts';
import { mount, useShell } from './frame.tsx';
import { Say, useSend } from './send.tsx';

type Submitted = TargetedEvent<HTMLFormElement, Event>;
const read = (form:HTMLFormElement, name:string):string => String(new FormData(form).get(name) ?? '');

function Remove({ admin, done, cancel }:{ admin:Admin; done:() => void; cancel:() => void }) {
  const { busy, message, send } = useSend();
  const [typed, setTyped] = useState('');
  const submit = (event:Submitted) => {
    event.preventDefault();
    send(typed === admin.name ? '' : '지울 계정의 이름을 똑같이 적어 주세요', async () => { await api(`/admins/${encodeURIComponent(admin.name)}`, 'DELETE'); done(); return '지웠어요' });
  };
  return <form class="sure" aria-label={`${admin.name} 지우기 확인`} onSubmit={submit}>
    <p><b>{admin.name} 계정을 지울까요?</b></p><p class="sub">이 계정은 모든 기기에서 바로 로그아웃되고 더 로그인할 수 없어요. 한 일의 기록은 남아요.</p>
    <label class="sub" for="typed">지우려면 이름을 다시 입력</label><input id="typed" autocomplete="off" value={typed} onInput={event => setTyped(event.currentTarget.value)} />
    <Say message={message} />
    <div class="acts"><button class="soft bad" type="submit" disabled={busy}>{admin.name} 지우기</button><button class="soft" type="button" onClick={cancel}>취소</button></div>
  </form>;
}

function Accounts({ admins, changed }:{ admins:Admin[]; changed:() => void }) {
  const [asked, setAsked] = useState<string | null>(null), only = admins.length === 1;
  return <ul class="who">{admins.map(admin => <li key={admin.name}>
    <p><b>{admin.name}</b> {admin.me ? <span class="sub">나</span> : null}</p><span class="sub">{loginText(admin)}</span>
    {admin.me ? <span class={only ? 'warn no' : 'sub no'}>{only ? '한 명뿐이라 지울 수 없음' : '나는 지울 수 없음'}</span>
      : <button class="soft bad" type="button" aria-label={`${admin.name} 지우기`} aria-expanded={asked === admin.name} onClick={() => setAsked(admin.name)}>지우기</button>}
    {asked === admin.name ? <Remove admin={admin} cancel={() => setAsked(null)} done={() => { setAsked(null); changed() }} /> : null}
  </li>)}</ul>;
}

function Add({ changed }:{ changed:() => void }) {
  const { busy, message, send } = useSend();
  const submit = (event:Submitted) => {
    event.preventDefault();
    const form = event.currentTarget, name = read(form, 'name').trim(), password = read(form, 'password'), current = read(form, 'current');
    send(addProblem(name, password, current), async () => { const added = await api<{ name:string }>('/admins', 'POST', { name, password, current }); form.reset(); changed(); return `${added.name} 계정을 추가했어요` });
  };
  return <form class="paper" onSubmit={submit}>
    <h2>관리자 추가</h2><p class="sub">모두 같은 일을 할 수 있어요</p>
    <label class="sub" for="new-name">로그인할 이름</label><input id="new-name" name="name" autocomplete="off" maxlength={20} />
    <label class="sub" for="new-pw">첫 비밀번호 (8자 이상)</label><input id="new-pw" name="password" type="password" autocomplete="new-password" />
    <label class="sub" for="my-now">내 지금 비밀번호</label><input id="my-now" name="current" type="password" autocomplete="current-password" />
    <Say message={message} />
    <div class="acts" style={{ paddingBottom: 3 }}><button class="go" type="submit" disabled={busy}>관리자 추가</button></div>
  </form>;
}

function Password() {
  const { busy, message, send } = useSend();
  const submit = (event:Submitted) => {
    event.preventDefault();
    const form = event.currentTarget, current = read(form, 'current'), password = read(form, 'password');
    send(passwordProblem(current, password, read(form, 'again')), async () => {
      await api('/me/password', 'POST', { current, password });
      location.href = '/admin/login.html?next=/admin/admins';
      return '바꿨어요. 새 비밀번호로 다시 로그인해 주세요';
    });
  };
  return <form class="paper" onSubmit={submit}>
    <h2>내 비밀번호 바꾸기</h2>
    <label class="sub" for="old-pw">지금 비밀번호</label><input id="old-pw" name="current" type="password" autocomplete="current-password" />
    <label class="sub" for="my-pw">새 비밀번호 (8자 이상)</label><input id="my-pw" name="password" type="password" autocomplete="new-password" />
    <label class="sub" for="my-pw2">새 비밀번호 한 번 더</label><input id="my-pw2" name="again" type="password" autocomplete="new-password" />
    <p class="note">바꾸면 내 모든 기기에서 로그아웃돼요</p>
    <Say message={message} />
    <div class="acts" style={{ paddingBottom: 0 }}><button class="soft" type="submit" disabled={busy}>비밀번호 바꾸기</button></div>
  </form>;
}

function AdminsPage() {
  const shell = useShell();
  const [admins, setAdmins] = useState<Admin[] | null>(null), [error, setError] = useState<string | null>(null);
  const [log, setLog] = useState<LogRow[]>([]), [total, setTotal] = useState(0), [page, setPage] = useState(0), [logError, setLogError] = useState<string | null>(null);
  const loadLog = (wanted:number) => api<LogPage>(`/log?page=${wanted}`).then(body => {
    setLog(prev => wanted === 1 ? body.log : [...prev, ...body.log]); setTotal(body.total); setPage(wanted); setLogError(null);
  }, cause => { if (!shell.failed(cause)) setLogError(errorText(cause)) });
  const load = () => {
    api<{ admins:Admin[] }>('/admins').then(body => { setAdmins(body.admins); setError(null) }, cause => { if (!shell.failed(cause)) setError(errorText(cause)) });
    loadLog(1);
  };
  useEffect(load, []);
  const names = admins?.map(admin => admin.name) ?? [];
  return <div class="duo">
    <div class="col">
      <section class="paper">
        <h1>관리자 계정</h1>
        {error ? <p class="bad" role="alert">{error}</p> : null}
        {admins ? <Accounts admins={admins} changed={load} /> : error ? null : <p class="sub">불러오는 중</p>}
      </section>
      <section class="paper last">
        <div class="hd"><h2>관리 기록</h2><span class="sub">1년 뒤 지워짐</span></div>
        {logError ? <p class="bad" role="alert">{logError}</p> : null}
        <div class="wide"><table class="cards log">
          <thead><tr><th scope="col" style={{ width: '23%' }}>언제</th><th scope="col" class="l" style={{ width: '16%' }}>누가</th><th scope="col" class="l" style={{ width: '34%' }}>한 일</th><th scope="col" class="l" style={{ width: '27%' }}>이유</th></tr></thead>
          <tbody>{log.map(row => logRow(row, admins ? names : [row.actor ?? ''])).map((line, index) => <tr key={index}>
            <td>{line.time}</td><td class="l">{line.who}{line.gone ? <> <span class="sub">지운 계정</span></> : null}</td><td class="l">{line.what}</td><td class="l">{line.reason}</td></tr>)}</tbody>
        </table></div>
        {page && !log.length ? <p class="note">기록이 없어요</p> : null}
        {log.length < total ? <div class="acts" style={{ paddingBottom: 0 }}><button class="soft" type="button" onClick={() => loadLog(page + 1)}>이전 기록 더 보기</button></div> : null}
      </section>
    </div>
    <div class="col"><Add changed={load} /><Password /></div>
  </div>;
}

mount('admins', <AdminsPage />);
