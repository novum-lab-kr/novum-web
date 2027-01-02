// 상황판 그래프 조각: 날짜 막대 · 선 · 가로 막대. 셈은 charts_data.mts, 모양은 admin.css
import { barHeights, lineDots, linePath } from './charts_data.mts';

// 인라인 style 에 CSS 변수를 넣는다(JSX 타입은 --이름을 모른다)
export const vars = (values:Record<string, string | number>):Record<string, string | number> => values;

// 날짜 막대 — 마지막이 오늘(노랑)
export function Bars({ values, titles, label, height }:{ values:number[]; titles:string[]; label:string; height?:number }) {
  return <div class="bars" role="img" aria-label={label} style={height ? { height } : {}}>
    {barHeights(values).map((tall, index) => <u class={index === values.length - 1 ? 'now' : ''} title={titles[index]} style={vars({ '--v': tall })}></u>)}
  </div>;
}

export interface Line { name:string; color:string; values:(number | null)[] }
// 선 그래프 — 선이 하나면 마지막 점에 이름표, 여럿이면 이름표가 서로 · 날짜를 가리므로 그래프 위에 색 이름을 적는다
export function Lines({ lines, label, floor = 0 }:{ lines:Line[]; label:string; floor?:number }) {
  const ceiling = Math.max(floor + 1, ...lines.flatMap(line => line.values.map(value => value ?? floor)));
  const drawn = lines.map(line => ({ ...line, dots: lineDots(line.values, floor, ceiling) })).map(line => ({ ...line, last: line.dots.findLast(dot => dot != null) ?? null }));
  const single = lines.length === 1;
  return <>
    {single ? null : <p class="keys">{lines.map(line => <span key={line.name}><span class="key" style={vars({ '--c': line.color })}></span>{line.name}</span>)}</p>}
    <div class="plot" role="img" aria-label={label}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">{drawn.map(line => <path d={linePath(line.dots)} stroke={line.color}></path>)}</svg>
    {drawn.map(({ last, name, color }) => last && <>
      <span class="stop" style={vars({ '--c': color, left: `${last.x}%`, top: `${last.y}%` })}></span>
      {single ? <span class="tag" style={vars({ '--c': color, left: `${last.x}%`, top: `${last.y}%` })}>{name}</span> : null}
    </>)}
    </div>
  </>;
}

export function Track({ share, color, goal }:{ share:number; color?:string; goal?:number }) {
  return <span class="track" style={color ? vars({ '--c': color }) : {}}>
    <u style={vars({ '--v': Math.min(100, Math.max(0, share * 100)).toFixed(1) })}></u>{goal == null ? null : <em style={vars({ '--g': goal * 100 })}></em>}
  </span>;
}
