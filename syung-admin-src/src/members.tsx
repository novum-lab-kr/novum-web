// 관리 화면 '회원': 가입 · 탈퇴 추이, 로그인 방법 · 탈퇴 사유, 목록(찾기 · 쪽), 상세, 조치(장소 보기 · 강제 로그아웃 · 사진 내리기 · 닉네임 초기화 · 개발자 지정/해제 · 탈퇴 처리).
// 조치는 모두 이유가 있어야 하고 관리 기록에 남는다. 올린 사진은 볼 때마다 서버가 기록해서 누를 때만 받는다.
// 주소 ?id=<회원번호> 로 오면 그 회원을 연다(버그 신고의 [회원 상세 보기]). 셈은 members_data.mts · 틀은 frame.tsx
import type { TargetedEvent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { api, errorText } from './api.mts';
import { STALE, latestOnly } from './bug_reports_data.mts';
import { Lines, vars } from './charts.tsx';
import { mount, useShell } from './frame.tsx';
import { avatarText, consentLine, consentText, developerAct, facts, lastText, logLine, pageInfo, placeRow, provider, shares, ticketLine, withdrawName } from './members_data.mts';
import type { MemberDetail, MemberPage, MemberStats, Place, Share } from './members_data.mts';
import { Say, useSend } from './send.tsx';
import { dayLabel, moment } from './time.mts';

const count = (value:number):string => value.toLocaleString('ko-KR');
type Typed = TargetedEvent<HTMLInputElement>;

function Shares({ title, items, empty }:{ title:string; items:Share[]; empty:string }) {
  const filled = items.filter(item => item.count > 0);
  return <section class="paper">
    <h2>{title}</h2>
    {filled.length ? <div class="share" role="img" aria-label={filled.map(item => `${item.name} ${item.count}명`).join(', ')}>{filled.map(item => <u key={item.name} style={vars({ '--v': item.count, '--c': item.color })}></u>)}</div> : null}
    {items.map(item => <p key={item.name}><span class="key" style={vars({ '--c': item.color })}></span>{item.name} {count(item.count)}</p>)}
    {items.length ? null : <p class="sub">{empty}</p>}
  </section>;
}

function Stats({ stats }:{ stats:MemberStats }) {
  const { withdraw: out, daily } = stats, first = daily[0];
  const left = new Map(out.daily.map(item => [item.day, item.count]));
  return <div class="three after">
    <section class="paper">
      <div class="hd"><h2>회원 {count(stats.total)}명</h2><span class="sub">최근 {daily.length}일</span></div>
      <p class="sub">가입 오늘 {count(stats.today)}, 7일 {count(stats.week)}, 30일 {count(stats.month)}. 탈퇴 오늘 {count(out.today)}, 7일 {count(out.week)}, 30일 {count(out.month)}, 모두 {count(out.total)}</p>
      {first ? <><Lines label={`최근 ${daily.length}일 날마다 가입과 탈퇴. 오늘 가입 ${stats.today}명, 탈퇴 ${out.today}명`} lines={[
        { name: `가입 ${stats.today}`, color: 'var(--ink)', values: daily.map(item => item.count) }, { name: `탈퇴 ${out.today}`, color: '#ef7c1c', values: daily.map(item => left.get(item.day) ?? 0) }]} />
      <div class="axis"><span>{dayLabel(first.day)}</span><span>오늘</span></div></> : null}
    </section>
    <Shares title="로그인 방법" items={shares(stats.providers, item => provider(item.provider))} empty="아직 회원 없음" />
    <Shares title="탈퇴 사유" items={shares(out.reasons, item => withdrawName(item.reason))} empty="아직 탈퇴 없음" />
  </div>;
}

function Photo({ id }:{ id:number }) {
  const [state, setState] = useState<'hidden' | 'shown' | 'failed'>('hidden');
  if (state === 'failed') return <span class="bad">사진을 못 받았어요</span>;
  if (state === 'shown') return <img class="photo" alt="회원이 올린 프로필 사진" width="120" height="120" src={`/api/admin/members/${id}/avatar`} onError={() => setState('failed')} />;
  return <><button class="link" type="button" onClick={() => setState('shown')}>사진 보기</button> <span class="sub">볼 때마다 기록</span></>;
}

// 장소는 이유를 적어야 보이고 그때 기록이 남는다
function Places({ id, refresh }:{ id:number; refresh:() => void }) {
  const { busy, message, send } = useSend();
  const [asked, setAsked] = useState(false), [reason, setReason] = useState(''), [places, setPlaces] = useState<Place[] | null>(null);
  if (!asked) return <button class="link" type="button" onClick={() => setAsked(true)}>이유 적고 보기</button>;
  return <form onSubmit={event => {
    event.preventDefault();
    send(reason.trim() ? '' : '보는 이유를 적어 주세요', async () => {
      const body = await api<{ places:Place[] }>(`/members/${id}/places`, 'POST', { reason: reason.trim() });
      setPlaces(body.places); refresh();
      return '열람 기록을 남겼어요';
    });
  }}>
    <label class="sub" for="place-why">보는 이유 (기록에 남음)</label>
    <input id="place-why" maxlength={200} value={reason} onInput={(event:Typed) => setReason(event.currentTarget.value)} />
    <Say message={message} />
    <div class="acts"><button class="soft" type="submit" disabled={busy}>장소 보기</button></div>
    {places?.map(place => { const [name, from, to] = placeRow(place); return <p key={place.id}><b>{name}</b><br />출발 {from}<br />도착 {to}</p> })}
  </form>;
}

function Actions({ member, refresh, removed }:{ member:MemberDetail; refresh:() => void; removed:(text:string) => void }) {
  const { busy, message, send } = useSend();
  const [why, setWhy] = useState(''), [again, setAgain] = useState('');
  const reason = why.trim(), path = `/members/${member.id}`, developer = developerAct(member);
  const act = (job:() => Promise<string>) => send(reason ? '' : '이유를 적어 주세요', async () => { const done = await job(); setWhy(''); refresh(); return done });
  const logout = () => act(async () => `로그인 기기 ${(await api<{ sessions:number }>(`${path}/logout`, 'POST', { reason })).sessions}대에서 로그아웃했어요`);
  const clearPhoto = () => act(async () => { await api(`${path}/avatar`, 'POST', { reason }); return '사진을 내렸어요(기본 캐릭터로)' });
  const resetName = () => act(async () => `닉네임을 '${(await api<{ name:string }>(`${path}/name`, 'POST', { reason })).name}'(으)로 되돌렸어요`);
  const toggleDeveloper = () => act(async () => { await api(`${path}/developer`, 'POST', { on: developer.turnOn, reason }); return developer.turnOn ? '개발자로 지정했어요' : '개발자에서 해제했어요' });
  const withdraw = () => {
    const problem = !reason ? '이유를 적어 주세요' : again.trim() === String(member.id) ? '' : '확인용 회원번호가 맞지 않아요';
    send(problem, async () => {
      const { removed: gone } = await api<{ removed:{ tickets:number; sessions:number } }>(path, 'DELETE', { reason, confirm: again.trim() });
      const text = `${member.id}번 회원을 탈퇴 처리했어요(승차권 ${gone.tickets}장, 로그인 기기 ${gone.sessions}대 삭제)`;
      removed(text);
      return text;
    });
  };
  return <details><summary>회원 조치</summary>
    <label class="sub" for="why">이유 (필수, 200자까지, 기록에 남음)</label><input id="why" maxlength={200} value={why} onInput={(event:Typed) => setWhy(event.currentTarget.value)} />
    <Say message={message} />
    <div class="acts">
      <button class="soft" type="button" disabled={busy} title="모든 기기에서 로그아웃돼요. 회원 정보와 승차권은 그대로예요" onClick={logout}>강제 로그아웃</button>
      <button class="soft" type="button" disabled={busy || member.avatar?.type !== 'photo'} title="올린 사진 파일을 지우고 기본 캐릭터로 되돌려요" onClick={clearPhoto}>사진 내리기</button>
      <button class="soft" type="button" disabled={busy} title="로그인 방법의 기본 이름(카카오 사용자 등)으로 되돌려요" onClick={resetName}>닉네임 초기화</button>
      {developer.locked ? null : <button class="soft" type="button" disabled={busy} title={developer.text} onClick={toggleDeveloper}>{developer.turnOn ? '개발자 지정' : '개발자 해제'}</button>}
    </div>
    {developer.locked ? <p class="sub">{developer.text}</p> : null}
    <p class="sub">탈퇴 처리하면 회원 정보, 로그인, 승차권, 올린 사진이 모두 지워지고 되돌릴 수 없어요</p>
    <label class="sub" for="again">탈퇴 처리하려면 회원번호를 다시 입력</label>
    <input id="again" inputmode="numeric" autocomplete="off" value={again} onInput={(event:Typed) => setAgain(event.currentTarget.value)} />
    <div class="acts"><button class="soft bad" type="button" disabled={busy} onClick={withdraw}>탈퇴 처리</button></div>
  </details>;
}

const Lined = ({ title, lines }:{ title:string; lines:string[] }) => <details><summary>{title} {lines.length}건</summary>
  {lines.length ? <ul class="rows">{lines.map((line, index) => <li key={index}>{line}</li>)}</ul> : <p class="sub" style={{ paddingBottom: 12 }}>아직 없음</p>}</details>;

function Detail({ member, refresh, removed }:{ member:MemberDetail; refresh:() => void; removed:(text:string) => void }) {
  const photo = member.avatar?.type === 'photo';
  return <>
    <div class="hd"><h2>{member.name}</h2><span class="sub">{member.id}번</span></div>
    <table style={{ marginTop: 8 }}><tbody>
      {facts(member).map(([name, value]) => <tr key={name}><th scope="row" class="sub" style={{ width: '34%' }}>{name}</th><td class="l" style={{ width: '66%' }}>{value}</td></tr>)}
      <tr><th scope="row" class="sub">프로필 사진</th><td class="l">{photo ? <Photo id={member.id} /> : avatarText(member.avatar)}</td></tr>
      {member.ticketList.length ? <tr><th scope="row" class="sub">저장한 장소</th><td class="l"><Places id={member.id} refresh={refresh} /></td></tr> : null}
      <tr><th scope="row" class="sub">승차권 {member.tickets}장</th><td class="l">{member.ticketList.length ? member.ticketList.map(ticket => <div key={ticket.id}>{ticketLine(ticket)}</div>) : '없음'}</td></tr>
    </tbody></table>
    <Lined title="위치 동의 기록" lines={(member.locationConsentLog ?? []).map(item => consentLine(item))} />
    <Lined title="관리 기록" lines={member.log.map(item => logLine(item))} />
    <Actions member={member} refresh={refresh} removed={removed} />
  </>;
}

function MembersPage() {
  const shell = useShell();
  const [stats, setStats] = useState<MemberStats | null>(null), [statsError, setStatsError] = useState<string | null>(null);
  const [list, setList] = useState<MemberPage | null>(null), [listError, setListError] = useState<string | null>(null), [query, setQuery] = useState('');
  const [picked, setPicked] = useState<number | null>(null), [member, setMember] = useState<MemberDetail | null>(null), [detailError, setDetailError] = useState<string | null>(null);
  const [gone, setGone] = useState<string | null>(null);   // 탈퇴 처리한 결과 글 — 상세가 닫힌 뒤에도 보인다
  const opening = useRef(latestOnly()).current, listing = useRef(latestOnly()).current;

  const loadStats = () => { api<MemberStats>('/members/stats').then(body => { setStats(body); setStatsError(null) }, error => { if (!shell.failed(error)) setStatsError(errorText(error)) }) };
  async function loadList(wanted:string, page:number) {
    try {
      const path = `/members?q=${encodeURIComponent(wanted)}&page=${page}`;
      const body = await listing(path, () => api<MemberPage>(path));
      if (body !== STALE) { setList(body); setListError(null) }
    } catch (error) { if (!shell.failed(error)) setListError(errorText(error)) }
  }
  async function loadMember(id:number) {
    try {
      const body = await opening(String(id), () => api<MemberDetail>(`/members/${id}`));
      if (body !== STALE) { setMember(body); setDetailError(null) }   // STALE: 그사이 다른 회원을 골랐다
    } catch (error) { if (!shell.failed(error)) setDetailError(errorText(error)) }
  }
  const open = (id:number) => { setPicked(id); setMember(null); setDetailError(null); setGone(null); loadMember(id) };
  const close = () => { setPicked(null); setMember(null); setDetailError(null) };
  const page = list?.page ?? 1;

  useEffect(() => {
    loadStats(); loadList('', 1);
    const asked = new URLSearchParams(location.search).get('id');
    if (asked && /^[0-9]{1,12}$/.test(asked)) open(Number(asked));
  }, []);
  // 폰은 목록과 상세를 번갈아 보인다(admin.css .app[data-open])
  useEffect(() => { document.querySelector<HTMLElement>('#app')!.dataset.open = picked == null ? 'no' : 'yes'; if (picked != null && innerWidth <= 760) scrollTo(0, 0) }, [picked]);

  const info = list && pageInfo(list, page);
  return <>
    <h1 class="away">회원</h1>
    {statsError ? <p class="paper bad" role="alert">{statsError}</p> : null}
    {stats ? <Stats stats={stats} /> : null}
    <div class="member">
      <section class="paper list">
        {gone ? <p class="good" role="status">{gone}</p> : null}
        <form role="search" onSubmit={event => { event.preventDefault(); const wanted = String(new FormData(event.currentTarget).get('q') ?? '').trim(); setQuery(wanted); loadList(wanted, 1) }}>
          <label class="sub" for="q">닉네임이나 회원번호</label>
          <div class="find"><input id="q" name="q" type="search" maxlength={40} /><button class="soft" type="submit">찾기</button></div>
        </form>
        {listError ? <p class="bad" role="alert">{listError}</p> : null}
        {list ? <div class="wide"><table>
          <thead><tr><th scope="col" style={{ width: '12%' }}>번호</th><th scope="col" class="l" style={{ width: '24%' }}>닉네임</th><th scope="col" class="l pc" style={{ width: '11%' }}>로그인</th><th scope="col" class="pc" style={{ width: '12%' }}>가입</th>
            <th scope="col" class="pc" style={{ width: '9%' }}>승차권</th><th scope="col" style={{ width: '14%' }}>최근</th><th scope="col" class="pc" style={{ width: '7%' }}>기기</th><th scope="col" class="pc" style={{ width: '11%' }}>위치 동의</th></tr></thead>
          <tbody>{list.members.map(row => <tr key={row.id} class={row.id === picked ? 'on' : ''}>
            <td>{row.id}</td><td class="l"><button class="link" type="button" onClick={() => open(row.id)}>{row.name}</button>{row.developer ? <> <span class="sub">개발자</span></> : null}</td>
            <td class="l pc">{provider(row.provider)}</td><td class="pc day">{moment(row.createdAt).replace(/ [0-9:]+$/, '')}</td><td class="pc">{row.tickets}</td><td class="day">{lastText(row.lastLogin)}</td><td class="pc">{row.sessions}</td>
            <td class="pc">{consentText(row.locationConsent)}</td></tr>)}</tbody></table></div> : listError ? null : <p class="sub">불러오는 중</p>}
        {list && !list.members.length ? <p class="note">{query ? '찾는 회원이 없어요' : '아직 회원이 없어요'}</p> : null}
        {info ? <div class="title" style={{ paddingTop: 12 }}><button class="soft" type="button" disabled={!info.prev} onClick={() => loadList(query, page - 1)}>이전</button>
          <span class="sub">{info.text}</span><button class="soft" type="button" disabled={!info.next} onClick={() => loadList(query, page + 1)}>다음</button></div> : null}
      </section>
      <section class="paper detail" aria-label="회원 상세">
        {picked == null ? <p class="sub">목록에서 회원을 고르세요</p> : <button class="soft back" type="button" onClick={close}>목록</button>}
        {detailError ? <p class="bad" role="alert">{detailError}</p> : null}
        {member ? <Detail key={member.id} member={member} refresh={() => { loadMember(member.id); loadList(query, page) }}
          removed={text => { close(); setGone(text); loadStats(); loadList(query, page) }} /> : null}
        {picked != null && !member && !detailError ? <p class="sub">불러오는 중</p> : null}
      </section>
    </div>
  </>;
}

mount('members', <MembersPage />);
