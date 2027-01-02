// 관리 화면이 같이 쓰는 관리 API 부르기: 로그인 풀림(401)과 서버가 보낸 오류 글을 한 모양으로 돌려준다.
// 오류 모양은 {"error":{"code","message"}} 이고 message 는 화면에 그대로 보여도 되는 글이다.
import type { Learning } from './learning_data.mts';

// 로그인이 풀림 — 화면은 '다시 로그인' 줄을 보인다
export class LoginError extends Error {}
export class ApiError extends Error {
  readonly status:number;
  readonly code:string;
  constructor(message:string, status:number, code:string) { super(message); this.status = status; this.code = code }
}
export const errorText = (error:unknown):string => error instanceof Error ? error.message : String(error);

// path 는 /api/admin 뒤쪽. 바꾸는 요청(GET 말고)은 서버가 X-Requested-With: syung 을 본다
export async function api<T>(path:string, method = 'GET', body?:unknown):Promise<T> {
  const headers:Record<string, string> = {};
  if (method !== 'GET') headers['X-Requested-With'] = 'syung';
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`/api/admin${path}`, { credentials: 'same-origin', method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  if (response.status === 401) throw new LoginError('로그인이 필요해요');
  // 지우기 성공은 본문 없이 204 로 온다(받는 쪽은 돌려준 값을 쓰지 않는다)
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null) as (T & { error?:{ code?:string; message?:string } }) | null;
  if (!response.ok || data == null) throw new ApiError(data?.error?.message || `요청 실패(${response.status})`, response.status, data?.error?.code ?? '');
  return data;
}

// 학습 자료(정적 파일 — 매일 03:10 재학습 때 바뀐다). 홈 · 학습 화면이 쓴다
export async function readLearning():Promise<Learning> {
  const response = await fetch('/admin/learning.json', { cache: 'no-cache' });
  if (response.status === 401) throw new LoginError('로그인이 필요해요');
  if (!response.ok) throw new Error(`학습 자료를 못 받았어요(${response.status})`);
  return response.json() as Promise<Learning>;
}
