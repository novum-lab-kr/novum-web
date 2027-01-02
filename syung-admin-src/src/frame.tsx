// 모든 관리 화면의 틀: 맥은 왼쪽 사이드바, 폰은 위쪽 띠와 아래 메뉴. 로고 · 메뉴 · 안 본 신고 수 · 서버 문제 수 · 로그아웃 · 로그인 풀림 줄.
// 화면은 <Frame page="…">본문</Frame> 을 #app 에 그린다. 로그인이 풀리면 useLogin() 으로 받은 함수에 오류를 넘긴다.
import { createContext, render } from 'preact';
import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import { LoginError, api } from './api.mts';
import { dateTime } from './time.mts';

export type Page = 'home' | 'bug-reports' | 'members' | 'learning' | 'bus' | 'status' | 'debug' | 'admins' | 'more';
type Counted = 'reports' | 'problems';
type Counts = Partial<Record<Counted, number>>;
interface Shell { counts:Counts; failed(error:unknown):boolean; count(kind:Counted, value:number):void }

const ShellContext = createContext<Shell>({ counts: {}, failed: () => false, count: () => {} });
// failed(error): 로그인이 풀린 오류면 줄을 보이고 true · count: 화면이 방금 받은 수로 메뉴의 수를 맞춘다
export const useShell = ():Shell => useContext(ShellContext);

const MENU:{ page:Page; name:string; counted?:Counted }[] = [
  { page: 'home', name: '홈' }, { page: 'bug-reports', name: '버그 신고', counted: 'reports' }, { page: 'members', name: '회원' }, { page: 'learning', name: '학습' },
  { page: 'bus', name: '버스' }, { page: 'status', name: '서버 상태', counted: 'problems' }, { page: 'debug', name: '디버깅' }];
const IN_MORE:Page[] = ['learning', 'bus', 'status', 'debug', 'admins', 'more'];
const current = (on:boolean) => on ? 'page' as const : undefined;

function Logo() {
  return <>
    <svg class="logo" viewBox="0 0 96 96" role="img" aria-label="슝"><rect class="o" width="96" height="96" rx="22" /><rect class="t" x="36" y="34" width="42" height="28" rx="14" /><circle class="h" cx="66" cy="48" r="5" /><path class="l" d="M16 38h14M12 48h18M16 58h14" fill="none" stroke-width="6" stroke-linecap="round" /></svg>
    <b class="word"><span>ㅅ</span>슈슝<span>~</span></b>
  </>;
}

function Frame({ page, loginNote, children }:{ page:Page; loginNote:string; children:ComponentChildren }) {
  const [login, setLogin] = useState(false);
  const [counts, setCounts] = useState<Counts>({});
  const [now, setNow] = useState(Date.now);   // 사이드바 시각 — 메뉴의 수를 받을 때마다 맞춘다
  const count = (kind:Counted, value:number) => setCounts(prev => prev[kind] === value ? prev : { ...prev, [kind]: value });
  const failed = (error:unknown) => { const out = error instanceof LoginError; if (out) setLogin(true); return out };
  useEffect(() => {
    // 메뉴의 수는 덤이다 — 못 받으면 수만 안 보인다(오류는 그 화면이 알린다)
    const load = () => {
      setNow(Date.now());
      api<{ unseen:number }>('/bug-reports/summary').then(body => { setLogin(false); count('reports', body.unseen) }, failed);   // 다른 탭에서 다시 로그인했으면 줄을 거둔다
      api<{ problems:unknown[] }>('/status').then(body => count('problems', body.problems.length), failed);
    };
    load();
    const timer = setInterval(() => { if (!document.hidden) load() }, 60000);
    return () => clearInterval(timer);
  }, []);
  const badge = (kind?:Counted) => kind && counts[kind] ? <span class={kind === 'problems' ? 'n err' : 'n'} aria-label={`${counts[kind]}건`}>{counts[kind]}</span> : null;
  return <ShellContext.Provider value={{ counts, failed, count }}>
    <header class="head">
      <Logo />
      <nav class="nav" aria-label="관리 메뉴">{MENU.map(item => <a href={`/admin/${item.page}`} aria-current={current(item.page === page)}>{item.name} {badge(item.counted)}</a>)}</nav>
      <div class="end">
        <span class="pc">{dateTime(now)}</span>
        <a class="pc" href="/admin/admins" aria-current={current(page === 'admins')}>관리자 계정</a>
        <form method="post" action="/api/logout"><button class="out" type="submit">로그아웃</button></form>
      </div>
    </header>
    <main class="body">
      {login ? <p class="paper bad" role="alert">로그인이 풀렸어요. <a href={`/admin/login.html?next=/admin/${page}`}>다시 로그인</a>{loginNote}</p> : null}
      {children}
    </main>
    <nav class="bottom" aria-label="관리 메뉴">
      <a href="/admin/home" aria-current={current(page === 'home')}>홈</a>
      <a href="/admin/bug-reports" aria-current={current(page === 'bug-reports')}>신고{counts.reports ? ` ${counts.reports}` : ''}</a>
      <a href="/admin/members" aria-current={current(page === 'members')}>회원</a>
      <a href="/admin/more" aria-current={current(IN_MORE.includes(page))}>더보기</a>
    </nav>
  </ShellContext.Provider>;
}

// loginNote: 로그인 풀림 줄 끝에 붙는 그 화면만의 말
export function mount(page:Page, children:ComponentChildren, loginNote = ''):void {
  const app = document.querySelector('#app')!;
  app.textContent = '';
  render(<Frame page={page} loginNote={loginNote}>{children}</Frame>, app);
}
