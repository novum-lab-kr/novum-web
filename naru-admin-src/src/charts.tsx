// 그래프 — SVG 직접 그린다(레포 의존성은 preact 하나 · 그래프 라이브러리를 넣지 않는다 · 2026-12-18 사용자 「그래프 더 넣어주고」).
// 값은 서버가 준 숫자 그대로 — 셀 수 없는 칸(null · 세기 전)은 0 으로 그리지 않고 빈칸(옅은 회색)으로 둔다.
// 색은 admin.css .chart .c1~c4 · 범례 .legend i.c1~c4 · 빈칸 .not-yet
import type { ComponentChildren } from 'preact'
import { num } from './data.mts'

export type Tone = 'c1' | 'c2' | 'c3' | 'c4'
export const TONES: Tone[] = ['c1', 'c2', 'c3', 'c4']
export interface Part { label: string; value: number; tone: Tone }
export interface Series { name: string; tone: Tone; values: (number | null)[] }

export function ChartCard({ title, note, children }: { title: string; note?: string; children: ComponentChildren }) {
  return <section class="box chart-card">
    <h2>{title}</h2>
    {children}
    {note ? <p class="muted">{note}</p> : null}
  </section>
}

export function Legend({ items }: { items: { label: string; value?: string; tone: Tone | 'not-yet' }[] }) {
  return <ul class="legend">{items.map(item =>
    <li><i class={item.tone}></i>{item.label}{item.value == null ? null : <b>{item.value}</b>}</li>)}</ul>
}

// 도넛 — 조각 합이 한 바퀴(total 을 주면 그 값이 한 바퀴 · 배너 노출 수 / 한도 같은 고리)
export function Donut({ parts, total, center, sub, label }: { parts: Part[]; total?: number; center: string; sub: string; label: string }) {
  const radius = 52
  const round = 2 * Math.PI * radius
  const whole = total ?? parts.reduce((sum, part) => sum + part.value, 0)
  let start = 0
  const arcs = whole > 0 ? parts.filter(part => part.value > 0).map(part => {
    const length = Math.min(part.value / whole, 1) * round
    const arc = <circle class={`arc ${part.tone}`} cx="70" cy="70" r={radius} stroke-width="16"
      stroke-dasharray={`${length} ${round - length}`} stroke-dashoffset={-start} transform="rotate(-90 70 70)"><title>{`${part.label} ${num(part.value)}`}</title></circle>
    start += length
    return arc
  }) : []
  return <svg class="chart" viewBox="0 0 140 140" role="img" aria-label={label}>
    <circle class="track" cx="70" cy="70" r={radius} stroke-width="16" />
    {arcs}
    <text class="center" x="70" y="72" text-anchor="middle">{center}</text>
    <text class="center-sub" x="70" y="92" text-anchor="middle">{sub}</text>
  </svg>
}

// 축 위쪽 끝 — 가장 큰 값을 1 · 2 · 5 × 10ⁿ 로 올림(0 뿐이면 1)
function topOf(max: number): number {
  if (max <= 0) return 1
  const step = 10 ** Math.floor(Math.log10(max))
  const nice = [1, 2, 5, 10].find(mult => mult * step >= max) ?? 10
  return nice * step
}

// 카드 폭(약 320~400px)과 비슷하게 잡아 글자가 줄지 않게
const WIDTH = 360
const HEIGHT = 170
const LEFT = 34
const BOTTOM = 24
const TOP = 8
const plotHeight = HEIGHT - BOTTOM - TOP
const yOf = (value: number, top: number): number => TOP + plotHeight - (value / top) * plotHeight

// 축 · 눈금 · 아래 날짜 글자(많으면 건너뛰며)
function Frame({ labels, top, slot }: { labels: string[]; top: number; slot: number }) {
  const every = Math.ceil(labels.length / 8)
  // 가운데 눈금은 정수일 때만(top 이 1 · 5 면 0.5 · 2.5 건이 되니 뺀다)
  const ticks = Number.isInteger(top / 2) ? [0, top / 2, top] : [0, top]
  return <>
    {ticks.map(tick => <g>
      <line class="axis" x1={LEFT} x2={WIDTH} y1={yOf(tick, top)} y2={yOf(tick, top)} />
      <text x={LEFT - 8} y={yOf(tick, top) + 4} text-anchor="end">{num(tick)}</text>
    </g>)}
    {labels.map((text, index) => index % every === 0
      ? <text x={LEFT + slot * index + slot / 2} y={HEIGHT - 6} text-anchor="middle">{text}</text>
      : null)}
  </>
}

// 막대 — 칸마다 계열을 나란히(stacked 면 쌓아서). 한 칸의 값이 모두 null 이면 그 칸은 빈칸 표시
export function Bars({ labels, series, stacked = false, label }: { labels: string[]; series: Series[]; stacked?: boolean; label: string }) {
  const valueAt = (item: Series, index: number): number | null => item.values[index] ?? null
  const heights = labels.map((_, index) => stacked
    ? series.reduce((sum, item) => sum + (valueAt(item, index) ?? 0), 0)
    : Math.max(0, ...series.map(item => valueAt(item, index) ?? 0)))
  const top = topOf(Math.max(0, ...heights))
  const slot = (WIDTH - LEFT) / Math.max(labels.length, 1)
  const barWidth = Math.min(16, (slot * 0.7) / (stacked ? 1 : series.length))
  const slots = labels.map((text, index) => {
    const left = LEFT + slot * index + (slot - barWidth * (stacked ? 1 : series.length)) / 2
    if (series.every(item => valueAt(item, index) == null)) {
      return <rect class="not-yet" x={LEFT + slot * index + slot * 0.15} y={TOP} width={slot * 0.7} height={plotHeight} rx="4"><title>{`${text} 셈 전`}</title></rect>
    }
    let base = 0
    return <g>{series.map((item, order) => {
      const value = valueAt(item, index) ?? 0
      const x = stacked ? left : left + barWidth * order
      const y = yOf(base + value, top)
      const height = yOf(base, top) - y
      if (stacked) base += value
      return <rect class={item.tone} x={x} y={y} width={Math.max(barWidth - 2, 2)} height={height} rx="3"><title>{`${text} · ${item.name} ${num(value)}`}</title></rect>
    })}</g>
  })
  return <svg class="chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
    <Frame labels={labels} top={top} slot={slot} />
    {slots}
  </svg>
}

// 선 — null 칸은 선을 끊고 빈칸 표시
export function Line({ labels, values, tone, name, label }: { labels: string[]; values: (number | null)[]; tone: Tone; name: string; label: string }) {
  const top = topOf(Math.max(0, ...values.map(value => value ?? 0)))
  const slot = (WIDTH - LEFT) / Math.max(labels.length, 1)
  const xOf = (index: number): number => LEFT + slot * index + slot / 2
  let path = ''
  values.forEach((value, index) => {
    if (value == null) return
    const joined = index > 0 && values[index - 1] != null
    path += `${joined ? 'L' : 'M'}${xOf(index).toFixed(1)} ${yOf(value, top).toFixed(1)} `
  })
  return <svg class="chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
    <Frame labels={labels} top={top} slot={slot} />
    {values.map((value, index) => value == null
      ? <rect class="not-yet" x={LEFT + slot * index + slot * 0.15} y={TOP} width={slot * 0.7} height={plotHeight} rx="4"><title>{`${labels[index] ?? ''} 셈 전`}</title></rect>
      : null)}
    <path class={`line ${tone}`} d={path.trim()} />
    {values.map((value, index) => value == null ? null
      : <circle class={tone} cx={xOf(index)} cy={yOf(value, top)} r="3.5"><title>{`${labels[index] ?? ''} · ${name} ${num(value)}`}</title></circle>)}
  </svg>
}

// 가로 막대 몇 줄(이름 · 막대 · 숫자) — 어제 수집 새로 · 바뀜 · 사라짐처럼 몇 칸만 견줄 때
export function Meters({ parts }: { parts: Part[] }) {
  const top = Math.max(1, ...parts.map(part => part.value))
  return <ul class="meters">{parts.map(part => <li>
    <span>{part.label}</span>
    <span class="meter"><i class={part.tone} style={{ width: `${(part.value / top) * 100}%` }}></i></span>
    <b>{num(part.value)}</b>
  </li>)}</ul>
}
