// 상황판 그래프의 셈(그리기는 charts.tsx): 막대 높이 · 선 자리. 값은 모두 0~100(%) 이다.

// 막대 높이: 가장 큰 값이 100 · 0 은 바닥에 닿는 얇은 줄(1)만
export function barHeights(values:number[]):number[] {
  const most = Math.max(1, ...values);
  return values.map(value => value ? Math.max(4, Math.round(value / most * 100)) : 1);
}

// 선 그래프 점: 가로는 3~96 에 고르게 · 세로는 floor~ceiling 을 90~20 에(값이 클수록 위). null 은 그날 값이 없음 — 점을 두지 않는다
export interface Dot { x:number; y:number }
export function lineDots(values:(number | null)[], floor:number, ceiling:number):(Dot | null)[] {
  const range = ceiling - floor || 1, step = values.length > 1 ? 93 / (values.length - 1) : 0;
  return values.map((value, index) => value == null ? null : { x: Number((3 + index * step).toFixed(1)), y: Number((90 - (value - floor) / range * 70).toFixed(1)) });
}

// 점 → path. 값이 없는 날에서 끊는다
export function linePath(dots:(Dot | null)[]):string {
  return dots.map((dot, index) => dot ? `${index && dots[index - 1] ? 'L' : 'M'}${dot.x} ${dot.y}` : '').join('');
}
