// 관리 화면 '관리자 계정'의 셈(그리기는 admins.tsx): 입력 검사 · 마지막 로그인 글 · 관리 기록 줄.
// 응답은 GET /api/admin/admins · /api/admin/log. 검사 규칙은 서버(server/services/owner_auth.py)와 같다 — 서버가 다시 본다
import { actionName } from './members_data.mts';
import { moment } from './time.mts';

export interface Admin { name:string; createdAt:number | null; lastLogin:number | null; me:boolean }
export interface LogRow { at:number; actor:string | null; action:string; userId:number | null; reason:string | null }
export interface LogPage { total:number; page:number; pageSize:number; log:LogRow[] }

export const NAME = /^[0-9A-Za-z가-힣][0-9A-Za-z가-힣._-]{1,19}$/;
const PASSWORD_MIN = 8, PASSWORD_MAX = 200;
const passwordLength = (password:string):boolean => password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX;

// 보내기 전에 알려 줄 글 · 괜찮으면 빈 글자
export function addProblem(name:string, password:string, current:string):string {
  if (!NAME.test(name)) return '이름은 한글, 영문, 숫자로 시작하고 2자에서 20자까지예요. 점, 밑줄, 붙임표도 쓸 수 있어요';
  if (!passwordLength(password)) return `첫 비밀번호는 ${PASSWORD_MIN}자에서 ${PASSWORD_MAX}자까지예요`;
  return current ? '' : '내 지금 비밀번호를 적어 주세요';
}
export function passwordProblem(current:string, password:string, again:string):string {
  if (!current) return '지금 비밀번호를 적어 주세요';
  if (!passwordLength(password)) return `새 비밀번호는 ${PASSWORD_MIN}자에서 ${PASSWORD_MAX}자까지예요`;
  return password === again ? '' : '새 비밀번호 두 칸이 서로 달라요';
}

// 마지막 로그인 — null 은 아직 안 했거나(새 계정) 기록을 쌓기 전
export const loginText = (admin:Admin, now = Date.now()):string => admin.lastLogin == null ? '로그인 기록 없음' : `마지막 로그인 ${moment(admin.lastLogin, now)}`;

// 관리 기록 한 줄: 언제 · 누가 · 한 일 · 이유. 관리자 · 신고 기록은 reason 이 이유가 아니라 대상이다
export interface LogLine { time:string; who:string; gone:boolean; what:string; reason:string }
export function logRow(row:LogRow, names:string[], now = Date.now()):LogLine {
  const { action, actor, userId } = row, reason = row.reason ?? '', base = { time: moment(row.at, now), who: actor ?? '모름', gone: actor != null && !names.includes(actor) };
  if (action === 'admin_add') return { ...base, what: `관리자 ${reason} 추가`, reason: '' };
  if (action === 'admin_remove') return { ...base, what: `관리자 ${reason} 지움`, reason: '' };
  if (action === 'admin_password') return { ...base, what: reason && reason !== actor ? `관리자 ${reason} 비밀번호 바꿈` : '내 비밀번호 바꿈', reason: '' };
  if (action.startsWith('bug_report')) return { ...base, what: `${actionName(action)} ${reason}`.trim(), reason: '' };
  return { ...base, what: userId ? `회원 ${userId}번 ${actionName(action)}` : actionName(action), reason };
}
