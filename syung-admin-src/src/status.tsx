// 관리 화면 '서버 상태': 지금 문제 · 바깥 API 하루 한도 · 한도 없는 바깥 API · 캐시. 30초마다(탭이 보일 때) · '다시 보기'로 다시 받는다.
// 셈은 status_data.mts · 틀은 frame.tsx
import { useEffect, useState } from 'preact/hooks';
import { api, errorText } from './api.mts';
import { Track } from './charts.tsx';
import { mount, useShell } from './frame.tsx';
import { cacheRow, callLines, duration, serviceLine, sinceNote } from './status_data.mts';
import type { StatusBody } from './status_data.mts';

const BAR_COLORS:Record<string, string> = { bad: '#b3261e', mid: '#ef7c1c' };
const TONES:Record<string, string> = { good: 'sub', mid: 'warn', bad: 'bad' };

function StatusPage() {
  const shell = useShell();
  const [body, setBody] = useState<StatusBody | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function load() {
    try {
      const fresh = await api<StatusBody>('/status');
      setBody(fresh);
      setError(null);
      shell.count('problems', fresh.problems.length);
    } catch (cause) {
      if (!shell.failed(cause)) setError(errorText(cause));
    }
  }
  useEffect(() => { load(); const timer = setInterval(() => { if (!document.hidden) load() }, 30000); return () => clearInterval(timer) }, []);
  const problems = body?.problems ?? [];
  return <>
    <div class="title"><h1>서버 상태</h1><div class="acts" style={{ padding: 0, alignItems: 'center' }}>
      <span class="sub">{body ? `${body.checkedAt.slice(11, 19)} 확인, 30초마다. 켠 지 ${duration(body.uptimeSeconds)}` : '불러오는 중'}</span>
      <button class="soft" type="button" onClick={load}>다시 보기</button></div></div>
    {error ? <p class="paper bad" role="alert">{error}</p> : null}
    {body ? <div class="two stat">
      <div class="col">
        <section class="paper">
          <h2>{problems.length ? `서버 문제 ${problems.length}건` : '서버 문제 없음'}</h2>
          {problems.length ? <ul class="rows">{problems.map(problem => <li key={problem.key}><b class="bad">{problem.text}</b></li>)}</ul> : null}
        </section>
        <section class="paper last">
          <h2>캐시</h2>
          <table style={{ marginTop: 8 }}><thead><tr><th scope="col" style={{ width: '48%' }}>이름</th><th scope="col">담긴 수</th><th scope="col">받은 지</th></tr></thead>
            <tbody>{body.caches.map(cacheRow).map(([label, entries, age]) => <tr><th scope="row">{label}</th><td>{entries}</td><td>{age}</td></tr>)}</tbody></table>
        </section>
      </div>
      <div class="col">
        <section class="paper">
          <div class="hd"><h2>바깥 API 하루 한도</h2><span class="sub">많이 쓴 차례, 0시에 다시 셈</span></div>
          <div class="meters limit">{callLines(body.calls).map(line => <div class="meter" key={line.key}>
            <span>{line.label}{line.note ? <small class="sub block">{line.note}</small> : null}</span>
            <Track share={line.share ?? 0} color={BAR_COLORS[line.level]} />
            <span class={line.level === 'bad' ? 'bad' : ''}>{line.count}</span>
          </div>)}</div>
          <p class="note">서울시 API는 키마다, 경기 버스 API는 위치와 도착마다 한도가 있어요. 열차 위치 피드는 지하철 호출 안에서 따로 정한 예산이에요.</p>
        </section>
        {body.services?.length ? <section class="paper">
          <h2>다른 바깥 API</h2>
          <div class="wide"><table class="cards apis" style={{ minWidth: 560 }}>
            <thead><tr><th scope="col" style={{ width: '30%' }}>이름</th><th scope="col" style={{ width: '14%' }}>호출</th><th scope="col" style={{ width: '12%' }}>실패</th><th scope="col" style={{ width: '16%' }}>마지막 성공</th><th scope="col" class="l" style={{ width: '28%' }}>마지막 실패</th></tr></thead>
            <tbody>{body.services.map(serviceLine).map(line => <tr title={line.state}>
              <th scope="row">{line.label}</th><td>{line.calls}</td><td class={line.failures === '0' ? '' : 'bad'}>{line.failures}</td><td>{line.success}</td><td class={`l ${TONES[line.tone] ?? 'sub'}`}>{line.failure}</td>
            </tr>)}</tbody></table></div>
          <p class="note">호출과 실패는 오늘(한국 날짜) 수예요. {sinceNote(body)}</p>
        </section> : null}
      </div>
    </div> : null}
  </>;
}

mount('status', <StatusPage />);
