// 관리 화면 '학습': 지하철(판정 · 예측 오차 · 배운 값 · 수집)과 버스. 셈은 learning_data.mts · 틀은 frame.tsx
// 자료는 /admin/learning.json 하나(매일 03:10 재학습 때 바뀜). 버스는 ?tab=bus(옛 주소 #bus 도)로 바로 연다.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { errorText, readLearning } from './api.mts';
import { Bars, Lines, Track, vars } from './charts.tsx';
import { mount, useShell } from './frame.tsx';
import {
  BUS_DAYS, BUS_TYPES, CRITERIA, KINDS, busShown, busStep, byLineOrder, collectRows, dashed, events, firstStopLine, fmt, lineColor, lineTiers, meters, openPass, passed, pct,
  scoreDelta, scoreRows, scoreTitle, scores, seconds, sightings, stopRows, verdictRows,
} from './learning_data.mts';
import type { Bus, Day, Judged, Learning, LineValues } from './learning_data.mts';
import { dayLabel, isoMoment } from './time.mts';

const TABS = ['판정', '예측 오차', '배운 값', '수집'] as const;
type Tab = typeof TABS[number];
const WEEK = 7;
const number = (value:number) => value.toLocaleString('ko-KR');

// 처음에는 first 줄만, 누르면 모두
function Long<T>({ items, first, more, children }:{ items:T[]; first:number; more:string; children:(shown:T[]) => ComponentChildren }) {
  const [all, setAll] = useState(false);
  return <>
    {children(all ? items : items.slice(0, first))}
    {items.length > first && !all ? <div class="acts"><button class="soft" type="button" onClick={() => setAll(true)}>{more}</button></div> : null}
  </>;
}

function Seg<T extends string>({ label, names, value, pick }:{ label:string; names:readonly T[]; value:T; pick(name:T):void }) {
  return <div class="seg" role="group" aria-label={label}>{names.map(name => <button type="button" key={name} aria-pressed={name === value} onClick={() => pick(name)}>{name}</button>)}</div>;
}

const LineName = ({ line }:{ line:string }) => <span class="line" style={vars({ '--c': lineColor(line) })}>{line}</span>;
const Value = ({ judged }:{ judged:Judged }) => judged.over ? <b class="warn">{judged.text}</b> : <>{judged.text}</>;

// 날짜마다 모은 수 — 최근 일주일
function WeekBars({ days, what }:{ days:{ date:string; count:number }[]; what:string }) {
  const week = days.slice(-WEEK), last = week.at(-1);
  if (!last) return null;
  return <>
    <Bars values={week.map(day => day.count)} titles={week.map(day => `${dayLabel(day.date)} ${number(day.count)}건`)} label={`최근 ${week.length}일 ${what}, 마지막 날 ${fmt(last.count)}건`} />
    <div class="axis"><span>{dayLabel(week[0]!.date)}</span><span>{dayLabel(last.date)}</span></div>
  </>;
}

// ---- 지하철: 판정 ----
function Verdict({ learning }:{ learning:Learning }) {
  const days = learning.replay?.days ?? [], last = days.at(-1), criteria = learning.replay?.criteria ?? CRITERIA;
  const windows = last?.windows.filter(win => win.events) ?? [];
  if (!last || !windows.length) return <section class="paper"><h2>오픈 기준</h2><p class="sub">{last ? `${dayLabel(dashed(last.day))} 위치 자료가 없어 판정하지 못함` : '아직 판정한 날이 없음. 매일 03:10에 매김'}</p></section>;
  return <div class="two">
    <section class="paper">
      <h2>오픈 기준 {windows.length}칸 중 {openPass(windows, criteria)}칸 통과</h2>
      <p class="sub">{dayLabel(dashed(last.day))} 열차 90%의 도착 오차. 점선이 기준 {criteria.p90}초</p>
      <div class="meters">{windows.map((win, index) => {
        const tail = win.arrive?.p90, text = `${win.window} ${seconds(tail)}`;
        return <div class="meter" key={`${win.line} ${win.window}`}>
          {windows[index - 1]?.line === win.line ? <span></span> : <LineName line={win.line} />}
          <Track share={(tail ?? 0) / (criteria.p90 * 5 / 3)} color={lineColor(win.line)} goal={0.6} />
          {tail != null && tail > criteria.p90 ? <b class="warn">{text}</b> : <span>{text}</span>}
        </div>;
      })}</div>
    </section>
    <section class="paper">
      <h2>{windows.every(win => passed(win, criteria)) ? '모두 통과' : '못 미친 칸부터'}</h2>
      <p class="sub">치우침 ±{criteria.bias}초, 가운데 {criteria.absMedian}초, 90% {criteria.p90}초 안이고 역 사이에서 10초 넘는 멈춤이 {criteria.stalls ? `${criteria.stalls}번 이하면` : '없으면'} 통과</p>
      <div class="wide"><table class="verdict">
        <thead><tr><th scope="col" style="width:15%">노선</th><th scope="col" class="l" style="width:11%">판정</th><th scope="col" style="width:8%">열차</th><th scope="col" style="width:11%">도착 치우침</th><th scope="col" style="width:14%">도착 가운데, 90%</th><th scope="col" style="width:11%">출발 치우침</th><th scope="col" style="width:14%">출발 가운데, 90%</th><th scope="col" style="width:7%">멈춤</th><th scope="col" style="width:9%">맞춘 사건</th></tr></thead>
        <tbody>{verdictRows(windows, criteria).map(row => <tr key={row.name}>
          <th scope="row">{row.name.split(' ').map((word, index) => <span class={index ? 'sub block' : ''} key={word}>{word}</span>)}</th><td class={row.passed ? 'l good' : 'l warn'}>{row.passed ? '통과' : '못 미침'}</td><td>{row.trains}</td>
          {row.cells.map(cell => <><td><Value judged={cell.bias} /></td><td><Value judged={cell.middle} />, <Value judged={cell.tail} /></td></>)}
          <td><Value judged={row.stalls} /></td><td>{row.matched}</td>
        </tr>)}</tbody>
      </table></div>
      <details><summary>판정하는 방법</summary><p class="sub" style={{ paddingBottom: 12 }}>날마다 노선별 출근, 평시, 퇴근 30분을 그날 쓰던 학습 값으로 다시 그려, 위치 자료가 나중에 알려 준 도착 · 출발 시각과 견준다. +는 슝이 늦은 것. 위치 자료의 도착은 실제로 서는 때보다 조금 이를 수 있어 치우침은 실제 탑승 비교와 함께 본다.</p></details>
    </section>
  </div>;
}

// ---- 지하철: 예측 오차 ----
function Errors({ learning }:{ learning:Learning }) {
  const history = learning.history ?? [], list = scores(history), last = list.at(-1), week = list.slice(-WEEK), rows = scoreRows(history);
  const values = week.flatMap(item => item.cur == null ? [item.cand] : [item.cand, item.cur]), tail = last?.kinds.p90, means = last?.kinds.means;
  return <>
    <section class="paper">
      <h2>{last ? scoreTitle(last) : '예측 오차'}</h2>
      {last ? <>
        <p class="sub">{dayLabel(last.day)} 채점. {scoreDelta(last)}</p>
        <Lines floor={Math.floor(Math.min(...values)) - 1} label={`최근 ${week.length}일 예측 오차 평균, ${week[0]!.cand}초에서 ${last.cand}초`}
          lines={[{ name: '쓰던 값', color: 'var(--sub)', values: week.map(item => item.cur) }, { name: `새 값 ${last.cand}초`, color: '#00a84d', values: week.map(item => item.cand) }]} />
        <div class="axis"><span>{dayLabel(week[0]!.day)} {week[0]!.cand}초</span><span>{dayLabel(last.day)}</span></div>
        <p class="note">열차 움직임 {number(last.n ?? 0)}건의 절반은 {seconds(last.kinds.all)} 안쪽{tail == null ? '' : `, 90%는 ${seconds(tail)} 안쪽`}으로 맞힘. {means ? `평균은 ${KINDS.filter(([kind]) => means[kind] != null).map(([kind, name]) => `${name} ${seconds(means[kind])}`).join(', ')}.` : ''}</p>
      </> : <p class="sub">채점 기록 없음</p>}
    </section>
    {rows.length ? <section class="paper">
      <h2>날마다 채점한 오차</h2>
      <p class="sub">쓰던 값→새로 배운 값. 마지막 칸만 평균이고 나머지는 중앙값</p>
      <Long items={rows} first={WEEK} more="이전 날 더 보기">{shown => <div class="wide"><table class="cards daily" style="min-width:860px">
        <thead><tr><th scope="col" style="width:12%">채점한 날</th><th scope="col" style="width:12%">건수</th>{KINDS.map(([, name]) => <th scope="col" key={name}>{name}</th>)}<th scope="col" style="width:13%">전체 중앙값</th><th scope="col" style="width:13%">전체 평균</th></tr></thead>
        <tbody>{shown.map(row => <tr key={row.day}><th scope="row">{dayLabel(row.day)}</th><td>{row.count}</td>{row.cells.map(cell => <td>{cell}</td>)}<td><b>{row.mean}</b></td></tr>)}</tbody>
      </table></div>}</Long>
      <p class="note">채점하는 열차가 날마다 달라 날짜끼리는 난이도도 섞인다. 나아졌는지는 같은 날의 두 값으로 본다.</p>
    </section> : null}
  </>;
}

// ---- 지하철: 배운 값 ----
const percent = (pace:number) => { const value = pct(pace); return `${value > 0 ? '+' : ''}${value}%` };
// 배운 값이 없으면 기본값을 흐리게
function Learned({ value, fallback, show }:{ value:number | null | undefined; fallback:number | null | undefined; show(value:number):string }) {
  if (value != null) return <>{show(value)}</>;
  return <span class="sub">{fallback == null ? '–' : show(fallback)}</span>;
}

function Stops({ learning }:{ learning:Learning }) {
  const latest = learning.latest ?? {}, stations = latest.stations ?? {};
  const lines = Object.keys(stations).filter(line => stations[line]!.length).sort(byLineOrder);
  const [picked, setPicked] = useState<string | null>(null);
  if (!lines.length) return <section class="paper"><h2>역별 머무는 시간</h2><p class="sub">기록 없음</p></section>;
  const line = picked ?? firstStopLine(latest, lines), { rows, summary } = stopRows(latest, line);
  const own = rows.filter(row => row.own).sort((left, right) => right.use - left.use).slice(0, 5), most = Math.max(1, ...own.map(row => row.use));
  return <section class="paper">
    <h2>역별 머무는 시간</h2>
    <label class="sub" for="line">노선</label>
    <select id="line" value={line} onChange={event => setPicked(event.currentTarget.value)}>{lines.map(name => <option key={name} value={name}>{name}</option>)}</select>
    <p class="note">{summary}</p>
    {own.length ? <div class="meters">{own.map(row => <div class="meter" key={row.name}><span>{row.name}</span><Track share={row.use / most} color={lineColor(line)} /><b>{row.use}초</b></div>)}</div> : null}
    <Long key={line} items={rows} first={8} more={`${rows.length}개 역 모두 보기`}>{shown => <div class="wide"><table style="min-width:400px">
      <thead><tr><th scope="col" style="width:26%">역</th><th scope="col" style="width:18%">잰 횟수</th><th scope="col" style="width:15%">잰 시간</th><th scope="col" style="width:15%">지도 값</th><th scope="col">상태</th></tr></thead>
      <tbody>{shown.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{!row.times && row.runs ? <span class="sub">도착 {number(row.runs)}</span> : number(row.times)}</td><td>{seconds(row.sec)}</td>
        <td>{row.own ? <b>{row.use}초</b> : <span class="sub">{row.use}초</span>}</td><td class={row.status[0]}>{row.status[1]}</td></tr>)}</tbody>
    </table></div>}</Long>
    <details><summary>배우는 방법</summary><p class="sub" style={{ paddingBottom: 12 }}>지난 8일 동안 도착해서 출발할 때까지를 잰 값. 30번 넘게 재고 노선 평균과 5초 넘게 다른 역만 따로 배우고 나머지는 노선 평균을 쓴다. 출발 신호가 없는 역(코레일 구간)은 다음 역에 얼마나 늦게 닿는지로 추정해 다음 구간의 시간표 오차도 섞인다. 지도 값은 30~180초 안으로 자른다.</p></details>
  </section>;
}

function Values({ learning }:{ learning:Learning }) {
  const latest = learning.latest ?? {}, fallback:LineValues = latest.default ?? {}, tiers = lineTiers(latest, learning.history ?? []);
  const all = tiers.flatMap(tier => tier.lines.map(item => ({ ...item, tier }))).sort((left, right) => byLineOrder(left.line, right.line));
  if (!all.length) return <section class="paper"><h2>배운 값</h2><p class="sub">기록 없음</p></section>;
  return <>
    <section class="paper">
      <h2>노선 {all.length}개 중 {tiers[0]!.lines.length}개를 충분히 배움</h2>
      <div class="states">{[...tiers].reverse().map(tier => <div key={tier.name}><h3>{tier.name} {tier.lines.length}</h3><span class="sub">{tier.hint}</span><p>{tier.lines.map(({ line }) => <LineName key={line} line={line} />)}</p></div>)}</div>
    </section>
    <div class="half learned">
      <section class="paper">
        <h2>노선별 배운 값</h2>
        <p class="sub">속도는 시간표 대비(+는 느림). 흐린 값은 기록이 모자라 쓰는 기본값</p>
        <Long items={all} first={9} more={`나머지 ${all.length - 9}개 노선 보기`}>{shown => <div class="wide"><table style="min-width:640px">
          <thead><tr><th scope="col" style="width:21%">노선</th><th scope="col" class="l" style="width:15%">상태</th><th scope="col">속도</th><th scope="col">출퇴근</th><th scope="col">머무름</th><th scope="col">진입→도착</th><th scope="col">배운 역</th><th scope="col">잰 구간</th></tr></thead>
          <tbody>{shown.map(({ line, values, count, tier }) => <tr key={line}>
            <th scope="row"><LineName line={line} /></th><td class={`l ${tier.cls}`}>{tier.name}</td>
            <td><Learned value={values.pace} fallback={fallback.pace} show={percent} /></td>
            <td>{values.rushPace == null ? <span class="sub">평소대로</span> : percent(values.rushPace)}</td>
            <td><Learned value={values.zone} fallback={fallback.zone} show={seconds} /></td>
            <td><Learned value={values.approach} fallback={fallback.approach} show={seconds} /></td>
            <td>{Object.keys(values.stops ?? {}).length || '–'}</td><td>{number(count)}</td>
          </tr>)}</tbody>
        </table></div>}</Long>
      </section>
      <Stops learning={learning} />
    </div>
  </>;
}

// ---- 지하철: 수집 ----
const FEEDS = [['samples', '도착정보'], ['position', '열차 위치']] as const;
function Collected({ learning, days }:{ learning:Learning; days:Day[] }) {
  const last = days.at(-1), total = days.reduce((sum, day) => sum + sightings(day), 0), used = days.reduce((sum, day) => sum + events(day), 0);
  if (!last) return <section class="paper"><h2>수집</h2><p class="sub">기록 없음</p></section>;
  return <section class="paper">
    <h2>하루 {fmt(sightings(last))} 건, {days.length}일 동안 {fmt(total)} 건</h2>
    <p class="sub">새로 본 열차 움직임 수. 학습에 쓰인 비율 {total ? Math.round(used / total * 100) : 0}%({fmt(used)} 건)</p>
    <WeekBars days={days.map(day => ({ date: day.date, count: sightings(day) }))} what="새로 본 열차 움직임" />
    <Long items={collectRows(days, learning.history ?? [])} first={WEEK} more="이전 날 더 보기">{shown => <div class="wide"><table style="min-width:860px">
      <thead><tr><th scope="col" style="width:13%">날짜</th><th scope="col">도착정보</th><th scope="col">열차 위치</th><th scope="col">새 움직임</th><th scope="col">학습용</th><th scope="col" style="width:19%">채점 평균</th><th scope="col" style="width:12%">결과</th></tr></thead>
      <tbody>{shown.map(row => <tr key={row.day}><th scope="row">{dayLabel(row.day)}</th><td>{row.arrivals}</td><td>{row.positions}</td><td>{row.moves}</td><td>{row.used}</td><td>{row.score}</td><td class={row.result === '반영' ? 'good' : ''}>{row.result}</td></tr>)}</tbody>
    </table></div>}</Long>
    <details><summary>도착정보와 열차 위치 따로 보기</summary>
      <p class="sub">새 움직임은 같은 열차가 같은 역 · 상태로 되풀이된 것을 뺀 수, 학습용은 그중 자기 시각이 있어 시간을 잴 수 있는 수</p>
      <div class="wide"><table style="min-width:640px">
        <thead><tr><th scope="col">날짜</th><th scope="col" class="l">자료</th><th scope="col">받은 기록</th><th scope="col">새 움직임</th><th scope="col">학습용</th><th scope="col">열차 수</th></tr></thead>
        <tbody>{[...days].reverse().flatMap(day => FEEDS.map(([key, name], index) => { const feed = day[key] ?? {};
          return <tr key={`${day.date} ${key}`}><th scope="row">{index ? '' : dayLabel(day.date)}</th><td class="l">{name}</td><td>{number(feed.records ?? 0)}</td><td>{number(feed.sightings ?? 0)}</td><td>{number(feed.event ?? 0)}</td><td>{number(feed.trains ?? 0)}</td></tr>; }))}</tbody>
      </table></div>
    </details>
  </section>;
}

// ---- 버스 ----
function BusErrors({ bus }:{ bus:Bus }) {
  const list = (bus.scores ?? []).filter(item => item.results?.pace), shown = busShown(list), learned = bus.pace?.routes ?? [];
  const ways = [['배운 빠르기', 'pace'], ['최근 속도', 'recent'], ['그대로 둠', 'none']] as const;
  const most = Math.max(1, ...ways.map(([, key]) => shown?.results[key]?.gap30?.meanAbs ?? 0));
  return <section class="paper">
    <h2>{shown ? `거리 오차 평균 ${meters(shown.results.pace!.gap30)}` : '거리 오차'}</h2>
    {shown ? <>
      <p class="sub">{dayLabel(shown.date)} 배운 노선 {shown.trainedRoutes ?? 0}개, 30초마다 받을 때 그린 자리와 실제 자리의 거리</p>
      <div class="meters">{ways.map(([name, key]) => <div class="meter" key={key}><span>{name}</span><Track share={(shown.results[key]?.gap30?.meanAbs ?? 0) / most} /><span>{meters(shown.results[key]?.gap30)}</span></div>)}</div>
    </> : <p class="sub">{list.length || learned.length ? '채점할 기록이 더 쌓여야 함' : '아직 배우기 전이라 채점 없음'}</p>}
    {learned.length ? <details><summary>배운 노선 {learned.length}개</summary>
      <p class="sub">{bus.pace?.days ?? 0}일 기록으로 배움. 지도는 이 노선을 그 시간대에 배운 빠르기로, 나머지는 최근 2분 속도로 앞질러 그린다</p>
      <ul class="rows">{[...learned].sort((left, right) => right.hours - left.hours).map(route => <li key={route.name}><div class="hd"><b><span class="key" style={vars({ '--c': route.color || '#888' })}></span>{route.name}</b><span class="sub">{route.hours}시간대</span></div></li>)}</ul>
    </details> : null}
  </section>;
}

function BusScores({ bus }:{ bus:Bus }) {
  const list = (bus.scores ?? []).filter(item => item.results?.pace).reverse();
  if (!list.length) return null;
  return <section class="paper">
    <h2>날마다 채점한 거리 오차</h2>
    <Long items={list} first={WEEK} more="이전 날 더 보기">{shown => <div class="wide"><table style="min-width:760px">
      <thead><tr><th scope="col">채점한 날</th><th scope="col">배운 노선</th><th scope="col">그대로 둠</th><th scope="col">최근 속도</th><th scope="col">배운 빠르기</th><th scope="col" style="width:26%">드물게 받을 때 최근 속도→배운 빠르기</th></tr></thead>
      <tbody>{shown.map(({ date, trainedRoutes, results }) => <tr key={date}><th scope="row">{dayLabel(date)}</th><td>{trainedRoutes ?? 0}개</td><td>{meters(results.none?.gap30)}</td><td>{meters(results.recent?.gap30)}</td><td><b>{meters(results.pace?.gap30)}</b></td>
        <td>{results.pace?.['gap60+']?.n ? `${meters(results.recent?.['gap60+'])}→${meters(results.pace['gap60+'])}` : '–'}</td></tr>)}</tbody>
    </table></div>}</Long>
    <details><summary>채점하는 방법</summary><p class="sub" style={{ paddingBottom: 12 }}>그날 받은 버스 위치를 화면처럼 다시 그려 1초마다 거리를 잰다. 배운 빠르기는 그 전날까지의 기록으로만 배운 값이다. 드물게는 1분 넘게 띄엄띄엄 받는 노선이다. 실제 자리는 받은 위치 사이를 이은 값이라 신호나 정류장에서 선 것이 빠져 실제 오차는 조금 더 크다. 배운 노선이 그날 다닌 노선과 겹친 만큼만 매긴다.</p></details>
  </section>;
}

const STEPS = ['기록 모으기', '구간마다 배우기', '날마다 채점'];
function BusLearning({ bus, today }:{ bus:Bus; today:string }) {
  const days = (bus.days ?? []).filter(day => day.date < today), last = days.at(-1), routes = bus.routes ?? [], step = busStep(bus);
  const rows = days.reduce((sum, day) => sum + day.rows, 0), calls = days.reduce((sum, day) => sum + day.calls, 0);
  return <>
    <div class="half">
      <section class="paper">
        <h2>버스는 3단계 중 {step}단계, {STEPS[step - 1]}</h2>
        <p class="sub">{last ? `하루 ${fmt(last.rows)} 건, ${days.length}일 동안 ${fmt(rows)} 건(${fmt(calls)}번 부름), 모은 노선 ${routes.length}개` : '모은 기록 없음. 오늘 모은 기록은 내일 03:10에 들어옴'}{step === 1 && last ? `. ${BUS_DAYS}일 중 ${Math.min(days.length, BUS_DAYS)}일 모음` : ''}</p>
        <WeekBars days={days.map(day => ({ date: day.date, count: day.rows }))} what="모은 버스 기록" />
      </section>
      <BusErrors bus={bus} />
    </div>
    <BusScores bus={bus} />
    <section class="paper">
      <h2>노선별 수집</h2>
      <p class="sub">05~24시에 번갈아 부르고, 지도에서 누가 버스를 보고 있으면 잠깐 쉼</p>
      {routes.length ? <Long items={routes} first={10} more={`나머지 ${routes.length - 10}개 노선 보기`}>{shown => <div class="wide"><table style="min-width:520px">
        <thead><tr><th scope="col">노선</th><th scope="col" class="l">종류</th><th scope="col">부른 횟수</th><th scope="col">본 버스</th><th scope="col">모은 날</th></tr></thead>
        <tbody>{shown.map(route => <tr key={route.name}><th scope="row"><span class="key" style={vars({ '--c': route.color || '#888' })}></span>{route.name}</th><td class="l">{BUS_TYPES[route.type ?? ''] ?? '–'}</td><td>{number(route.calls)}</td><td>{number(route.buses)}대</td><td>{route.days}일</td></tr>)}</tbody>
      </table></div>}</Long> : <p class="sub">모은 노선 없음</p>}
      {days.length ? <details><summary>날짜별 수집</summary><div class="wide"><table style="min-width:520px">
        <thead><tr><th scope="col">날짜</th><th scope="col">부른 횟수</th><th scope="col">받은 기록</th><th scope="col">본 버스</th><th scope="col">노선</th></tr></thead>
        <tbody>{[...days].reverse().map(day => <tr key={day.date}><th scope="row">{dayLabel(day.date)}</th><td>{number(day.calls)}</td><td>{number(day.rows)}</td><td>{number(day.buses)}대</td><td>{day.routes}개</td></tr>)}</tbody>
      </table></div></details> : null}
    </section>
  </>;
}

// ---- 화면 ----
const startsBus = () => new URLSearchParams(location.search).get('tab') === 'bus' || location.hash === '#bus';
function LearningPage() {
  const shell = useShell();
  const [learning, setLearning] = useState<Learning | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState<'지하철' | '버스'>(startsBus() ? '버스' : '지하철');
  const [tab, setTab] = useState<Tab>('판정');
  useEffect(() => { readLearning().then(setLearning, cause => { if (!shell.failed(cause)) setError(errorText(cause)) }) }, []);
  const pickKind = (next:'지하철' | '버스') => { setKind(next); history.replaceState(null, '', next === '버스' ? '?tab=bus' : location.pathname) };
  const today = (learning?.generatedAt ?? '').slice(0, 10), days = (learning?.days ?? []).filter(day => day.date < today);   // 03:10 에 만들어 새 날은 막 시작했다
  return <>
    <div class="title">
      <div class="acts" style={{ padding: 0, alignItems: 'center' }}><h1>학습</h1><Seg label="교통" names={['지하철', '버스']} value={kind} pick={pickKind} /></div>
      {kind === '지하철' ? <Seg label="학습 내용" names={TABS} value={tab} pick={name => setTab(name)} /> : null}
    </div>
    {error ? <p class="paper bad" role="alert">{error}</p> : null}
    {learning ? <>
      {kind === '버스' ? <BusLearning bus={learning.bus ?? {}} today={today} /> : null}
      {kind === '지하철' && tab === '판정' ? <Verdict learning={learning} /> : null}
      {kind === '지하철' && tab === '예측 오차' ? <Errors learning={learning} /> : null}
      {kind === '지하철' && tab === '배운 값' ? <Values learning={learning} /> : null}
      {kind === '지하철' && tab === '수집' ? <Collected learning={learning} days={days} /> : null}
      <p class="sub">{isoMoment(learning.generatedAt)} 채점. 매일 03:10에 한 번 바뀌고 오늘 기록은 내일 들어옴</p>
    </> : error ? null : <p class="sub">불러오는 중</p>}
  </>;
}

mount('learning', <LearningPage />);
