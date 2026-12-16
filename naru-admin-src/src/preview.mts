// 나루 어드민 — 미리보기 주소(?demo · ?state=…). 기본은 관리 API(/api/… → naru-server /admin/…)에 붙는다.
//   ?demo                 계약 모양 가짜 서버(demo.mts)가 답함 · 바꾼 것은 이 탭 안에서만 남음
//   ?demo&state=loading   스켈레톤(M-24)       ?demo&state=error    불러오기 실패(M-23)
//   ?demo&state=empty     빈 화면(M-21 등)     ?demo&state=savefail 저장 실패 줄(M-22)
//   login.html?demo&state=locked 로그인 잠김(M-19) · login.html?state=ended 세션 끝남(M-20 · 실제로도 401 이면 이리 온다)

export type PreviewState = 'loading' | 'error' | 'empty' | 'savefail' | 'locked' | 'ended'
const STATES: PreviewState[] = ['loading', 'error', 'empty', 'savefail', 'locked', 'ended']
export interface Preview { demo: boolean; state: PreviewState | null }

export function readPreview(search: string): Preview {
  const params = new URLSearchParams(search)
  const state = params.get('state')
  return { demo: params.has('demo'), state: STATES.find(item => item === state) ?? null }
}

// 다른 화면으로 가는 링크에 demo 를 이어 붙인다(state 는 그 화면에서만)
export function link(href: string, preview: Preview, params: Record<string, string> = {}): string {
  const [path = '', query = ''] = href.split('?')
  const search = new URLSearchParams(query)
  for (const [key, value] of Object.entries(params)) search.set(key, value)
  if (preview.demo) search.set('demo', '')
  const text = search.toString().replace(/demo=(&|$)/, 'demo$1')
  return text ? `${path}?${text}` : path
}
