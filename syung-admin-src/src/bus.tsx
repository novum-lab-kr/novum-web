// 관리 화면 '버스': 지역마다 실시간 위치 · 도착을 잘 받는지, 오늘 호출 수, 실시간 노선 수, 운행 기록 모으기. 30초마다(탭이 보일 때).
// 셈은 bus_data.mts · 틀은 frame.tsx
import { useEffect, useState } from 'preact/hooks';
import { api, errorText } from './api.mts';
import { callRows, feedLines, routesText, sampleLines } from './bus_data.mts';
import type { BusBody, Region } from './bus_data.mts';
import { Track } from './charts.tsx';
import { mount, useShell } from './frame.tsx';

function Realtime({ region }:{ region:Region }) {
  return <section class="paper">
    <div class="hd"><h2>{region.label}</h2><b>실시간</b></div>
    <ul class="rows">{feedLines(region).map(line => <li key={line.text}><b class={line.tone}>{line.text}</b>{line.note ? <span class="sub">{line.note}</span> : null}</li>)}</ul>
    <div class="meters limit">{callRows(region).map(row => <div class="meter" key={row.name}>
      <span>{row.name}</span><Track share={row.share} color={row.level === 'bad' ? '#b3261e' : undefined} /><span class={row.level === 'bad' ? 'bad' : ''}>{row.text}</span></div>)}</div>
    {region.arrivals && region.samples ? <p class="note">도착 둘은 같은 한도를 나눠 씀</p> : null}
    {routesText(region) ? <p class="note">{routesText(region)}</p> : null}
  </section>;
}

function BusPage() {
  const shell = useShell();
  const [body, setBody] = useState<BusBody | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = () => api<BusBody>('/bus').then(fresh => { setBody(fresh); setError(null) }, cause => { if (!shell.failed(cause)) setError(errorText(cause)) });
    load();
    const timer = setInterval(() => { if (!document.hidden) load() }, 30000);
    return () => clearInterval(timer);
  }, []);
  const regions = body?.regions ?? [];
  return <>
    <div class="title"><h1>버스</h1><span class="sub">{body ? `${body.checkedAt.slice(11, 19)} 확인, 30초마다` : '불러오는 중'}</span></div>
    {error ? <p class="paper bad" role="alert">{error}</p> : null}
    {body ? <div class="duo">
      <div class="col">{regions.filter(region => region.kind === 'realtime').map(region => <Realtime key={region.key} region={region} />)}</div>
      <div class="col">
        {regions.filter(region => region.kind === 'timetable').map(region => <section class="paper" key={region.key}>
          <div class="hd"><h2>{region.label}</h2><b>시간표만</b></div>
          <p style={{ paddingTop: 8 }}>길찾기에 시간표로 나와요. 실시간 위치와 도착은 부르지 않아요.</p>
        </section>)}
        <section class="paper">
          <h2>운행 기록 모으기</h2>
          <ul class="rows">
            {sampleLines(regions).map(line => <li key={line.key}><b>{line.label}</b><span class="sub">{line.learning ? <a href="/admin/learning?tab=bus">학습의 버스에서 보기</a> : line.text}{line.state ? <span class={line.state.tone}>, {line.state.text.trim()}</span> : null}</span></li>)}
          </ul>
        </section>
      </div>
    </div> : null}
  </>;
}

mount('bus', <BusPage />);
