// 관리 화면 '회원'의 셈(그리기는 admin/members.tsx): 응답 모양 · 이름표 · 시각 글자 · 막대 그래프 · 표 줄.
// 응답은 server/services/admin.py(stats · members · member · places · logout · clear_avatar · reset_name · delete) — 이 파일이 읽는 칸.
// 위치 동의 칸(locationConsent · locationConsentLog)은 server/services/location_consent.py — 그 서버가 배포되기 전 응답에는 없어서 선택 칸으로 받는다.
// 개발자 칸(developer · developerSource)과 조치 set_developer 도 같다 — 칸이 없는 옛 응답은 개발자 아님(꺼짐)으로 본다.
// 글자는 옛 인라인 스크립트(admin/members.html)가 만들던 것과 같다.

import { moment } from './time.mts';

export interface DayCount { day:string; count:number }
export interface ProviderCount { provider:string; count:number }
export interface ReasonCount { reason:string; count:number }
export interface MemberStats {
  total:number; today:number; week:number; month:number; providers:ProviderCount[]; daily:DayCount[];
  withdraw:{ total:number; today:number; week:number; month:number; reasons:ReasonCount[]; daily:DayCount[] };
}
export type ConsentState = 'agreed' | 'withdrawn';
export interface MemberRow {
  id:number; name:string; createdAt:number; provider:string | null; tickets:number; lastLogin:number | null; sessions:number;
  locationConsent?:ConsentState | null;   // 위치 동의 지금 상태(마지막 기록) · 기록 없으면 null
  developer?:boolean;   // 개발자 회원(서버 설정 또는 관리 화면 지정)
}
export interface MemberPage { total:number; page:number; pageSize:number; members:MemberRow[] }
export interface Avatar { type:'photo' | 'character'; id?:string }
export interface Ticket { id:number; name:string; depart:string; days:number[]; hasRoute:boolean; createdAt:number; updatedAt:number }
export interface LogItem { at:number; action:string; reason:string | null; actor?:string | null }   // actor: 한 사람 · null 은 모르는 옛 기록
// 위치 동의 기록 한 줄(최근 것 먼저): at 은 기기에서 동의 · 철회한 때 · recordedAt 은 서버가 받은 때(둘 다 유닉스 초)
export interface ConsentItem { action:string; at:number; termsVersion:string | null; source:string; recordedAt:number }
export interface MemberDetail extends MemberRow {
  avatar:Avatar | null; identities:{ provider:string; createdAt:number }[]; ticketList:Ticket[]; log:LogItem[];
  locationConsentLog?:ConsentItem[];
  developerSource?:DeveloperSource | null;   // 개발자가 된 까닭 · 아니면 null(둘 다면 'config')
}
// 'config' 는 서버 설정 SYUNG_DEVELOPER_IDS(관리 화면에서 못 끈다) · 'admin' 은 관리 화면 지정
export type DeveloperSource = 'config' | 'admin';
export interface Spot { name:string; lat:number; lng:number }
export interface Place { id:number; name:string; from:Spot; to:Spot }

const PROVIDERS:Record<string, string> = { kakao: '카카오', google: '구글', apple: 'Apple' };
const ACTIONS:Record<string, string> = { places: '장소 보기', logout: '강제 로그아웃', delete: '탈퇴 처리', avatar: '사진 내리기', avatar_view: '사진 보기', name: '닉네임 초기화',
  developer_on: '개발자 지정', developer_off: '개발자 해제', bug_report_view: '버그 신고 보기', bug_report_delete: '버그 신고 지우기',
  admin_add: '관리자 추가', admin_remove: '관리자 지움', admin_password: '비밀번호 바꿈' };
const CHARACTERS:Record<string, string> = { sprout: '새싹 볼빵 후디', builder: '꼬마 건설 반장', seonbi: '갓 쓴 꼬마 선비', visitor: '두근두근 나들이',
  scv: '테란 SCV', drone: '저그 드론', probe: '프로토스 프로브' };
const CONSENT_STATES:Record<string, string> = { agreed: '동의', withdrawn: '철회' };
const CONSENT_ACTIONS:Record<string, string> = { agree: '동의', withdraw: '철회' };
const CONSENT_SOURCES:Record<string, string> = { web: '웹', app: '앱' };
const WITHDRAW_REASONS:Record<string, string> = { self: '본인 탈퇴', kakao_unlink: '카카오 연결 해제', admin: '관리자 탈퇴 처리' };
const DAYS = ['', '월', '화', '수', '목', '금', '토', '일'];

export const provider = (name:string | null | undefined):string => (name && PROVIDERS[name]) || name || '–';
export const actionName = (action:string):string => ACTIONS[action] || action;
export const withdrawName = (reason:string):string => WITHDRAW_REASONS[reason] || reason;
// 위치 동의 상태 → '동의' · '철회' · 기록 없음(칸이 없는 옛 응답 포함)이면 '없음'
export const consentText = (state:string | null | undefined):string => (state && CONSENT_STATES[state]) || state || '없음';

export function avatarText(avatar:Avatar | null | undefined):string {
  if (avatar?.type === 'photo') return '올린 사진';
  if (avatar?.type === 'character') return `캐릭터 · ${(avatar.id && CHARACTERS[avatar.id]) || avatar.id}`;
  return '기본 캐릭터';
}

// 승차권이 타는 요일(1 = 월 … 7 = 일) → '월 화 수' · 없으면 –
export const dayText = (days:number[]):string => days.map(day => DAYS[day]).join(' ') || '–';

// 로그인 방법 · 탈퇴 사유 몫 — 이름 · 수 · 색(많은 것부터 온 차례 그대로)
const COLORS = ['#ffd400', 'var(--ink)', '#00a5de', '#ef7c1c', '#7c8a3f'];
export interface Share { name:string; count:number; color:string }
export const shares = <T extends { count:number }>(items:T[], name:(item:T) => string):Share[] =>
  items.map((item, index) => ({ name: name(item), count: item.count, color: COLORS[index % COLORS.length]! }));

// ---- 목록 ----
// 쪽 글자 · 이전 · 다음을 누를 수 있나
export function pageInfo(body:MemberPage, page:number):{ text:string; prev:boolean; next:boolean } {
  const last = Math.max(1, Math.ceil(body.total / body.pageSize));
  return { text: `${body.total.toLocaleString('ko-KR')}명 · ${page} / ${last}쪽`, prev: page > 1, next: page < last };
}

// 개발자 상태 글자: 서버 설정이면 '설정으로 지정' · 켜짐 · 꺼짐(칸이 없는 옛 응답 포함)
export function developerText(member:MemberDetail):string {
  if (member.developerSource === 'config') return '설정으로 지정';
  return member.developer ? '켜짐' : '꺼짐';
}

// 개발자 조치 칸: 서버 설정 회원은 단추 없이 안내만(locked) · 아니면 지금 상태의 반대로 바꾸는 단추
// turnOn: 단추가 보낼 on 값
export interface DeveloperAct { locked:boolean; turnOn:boolean; text:string; label:string; button:string }
export function developerAct(member:MemberDetail | null):DeveloperAct {
  if (member?.developerSource === 'config') {
    return { locked: true, turnOn: false, text: '서버 설정(SYUNG_DEVELOPER_IDS)으로 지정된 개발자라 여기서 끌 수 없어요. 끄려면 서버 설정에서 빼 주세요.', label: '', button: '' };
  }
  if (member?.developer) {
    return { locked: false, turnOn: false, text: '개발자 기능이 꺼져요. 지금까지 남긴 타고 가기 시험 기록은 그대로예요.', label: '개발자 해제 이유', button: '해제' };
  }
  return { locked: false, turnOn: true, text: '개발자 기능(타고 가기 시험 기록 · 앱 개발자 모드)이 켜져요.', label: '개발자 지정 이유', button: '개발자로 지정' };
}

// 상세 칸(이름 · 값) — 번호 · 닉네임은 제목에, 사진 · 장소 · 승차권은 화면이 따로 그린다
export function facts(member:MemberDetail):[string, string][] {
  const ways = member.identities.map(item => provider(item.provider)).join(', ') || '–';
  return [['로그인', `${ways}, 기기 ${member.sessions}대`], ['가입', moment(member.createdAt) || '–'], ['최근 로그인', moment(member.lastLogin) || '기록 없음'],
    ['위치 동의', consentText(member.locationConsent)], ['개발자', developerText(member)]];
}

// 목록의 '최근' 칸: 오늘이면 시각까지, 아니면 날짜만(자세한 시각은 상세에)
export function lastText(seconds:number | null, now?:number):string {
  const text = moment(seconds, now);
  return text.startsWith('오늘') ? text : text.replace(/ [0-9:]+$/, '') || '없음';
}

// 승차권 한 줄: '출근 06:10, 월 화 수, 고른 경로 있음, 1월 2일 만듦'
export const ticketLine = (ticket:Ticket, now?:number):string =>
  [`${ticket.name} ${ticket.depart}`, dayText(ticket.days), ticket.hasRoute ? '고른 경로 있음' : '고른 경로 없음', `${moment(ticket.createdAt, now).replace(/ [0-9:]+$/, '')} 만듦`].join(', ');

// 장소 한 줄: 승차권 · 출발지 · 도착지(이름 (위도, 경도))
export const placeRow = (place:Place):string[] =>
  [place.name, `${place.from.name} (${place.from.lat}, ${place.from.lng})`, `${place.to.name} (${place.to.lat}, ${place.to.lng})`];

// 위치 동의 기록 한 줄: '1월 2일 07:15 동의, 약관 1.2, 앱, 서버가 1월 2일 07:16 받음'
export const consentLine = (item:ConsentItem, now?:number):string =>
  [`${moment(item.at, now)} ${CONSENT_ACTIONS[item.action] || item.action}`, item.termsVersion ? `약관 ${item.termsVersion}` : '약관 판 기록 없음',
    CONSENT_SOURCES[item.source] || item.source, `서버가 ${moment(item.recordedAt, now)} 받음`].join(', ');

// 관리 기록 한 줄: '오늘 17:00 강제 로그아웃, 분실, minchang' — 누구인지 모르는 옛 기록(actor null)은 이름 없이
export const logLine = (item:LogItem, now?:number):string => [`${moment(item.at, now)} ${actionName(item.action)}`, item.reason, item.actor].filter(Boolean).join(', ');
