import { moment } from "./time.mjs";
// src/members_data.mts
var PROVIDERS = {
	kakao: "카카오",
	google: "구글",
	apple: "Apple"
};
var ACTIONS = {
	places: "장소 보기",
	logout: "강제 로그아웃",
	delete: "탈퇴 처리",
	avatar: "사진 내리기",
	avatar_view: "사진 보기",
	name: "닉네임 초기화",
	developer_on: "개발자 지정",
	developer_off: "개발자 해제",
	bug_report_view: "버그 신고 보기",
	bug_report_delete: "버그 신고 지우기",
	admin_add: "관리자 추가",
	admin_remove: "관리자 지움",
	admin_password: "비밀번호 바꿈"
};
var CHARACTERS = {
	sprout: "새싹 볼빵 후디",
	builder: "꼬마 건설 반장",
	seonbi: "갓 쓴 꼬마 선비",
	visitor: "두근두근 나들이",
	scv: "테란 SCV",
	drone: "저그 드론",
	probe: "프로토스 프로브"
};
var CONSENT_STATES = {
	agreed: "동의",
	withdrawn: "철회"
};
var CONSENT_ACTIONS = {
	agree: "동의",
	withdraw: "철회"
};
var CONSENT_SOURCES = {
	web: "웹",
	app: "앱"
};
var WITHDRAW_REASONS = {
	self: "본인 탈퇴",
	kakao_unlink: "카카오 연결 해제",
	admin: "관리자 탈퇴 처리"
};
var DAYS = [
	"",
	"월",
	"화",
	"수",
	"목",
	"금",
	"토",
	"일"
];
var provider = (name) => name && PROVIDERS[name] || name || "–";
var actionName = (action) => ACTIONS[action] || action;
var withdrawName = (reason) => WITHDRAW_REASONS[reason] || reason;
var consentText = (state) => state && CONSENT_STATES[state] || state || "없음";
function avatarText(avatar) {
	if (avatar?.type === "photo") return "올린 사진";
	if (avatar?.type === "character") return `캐릭터 · ${avatar.id && CHARACTERS[avatar.id] || avatar.id}`;
	return "기본 캐릭터";
}
var dayText = (days) => days.map((day) => DAYS[day]).join(" ") || "–";
var COLORS = [
	"#ffd400",
	"var(--ink)",
	"#00a5de",
	"#ef7c1c",
	"#7c8a3f"
];
var shares = (items, name) => items.map((item, index) => ({
	name: name(item),
	count: item.count,
	color: COLORS[index % COLORS.length]
}));
function pageInfo(body, page) {
	const last = Math.max(1, Math.ceil(body.total / body.pageSize));
	return {
		text: `${body.total.toLocaleString("ko-KR")}명 · ${page} / ${last}쪽`,
		prev: page > 1,
		next: page < last
	};
}
function developerText(member) {
	if (member.developerSource === "config") return "설정으로 지정";
	return member.developer ? "켜짐" : "꺼짐";
}
function developerAct(member) {
	if (member?.developerSource === "config") return {
		locked: true,
		turnOn: false,
		text: "서버 설정(SYUNG_DEVELOPER_IDS)으로 지정된 개발자라 여기서 끌 수 없어요. 끄려면 서버 설정에서 빼 주세요.",
		label: "",
		button: ""
	};
	if (member?.developer) return {
		locked: false,
		turnOn: false,
		text: "개발자 기능이 꺼져요. 지금까지 남긴 타고 가기 시험 기록은 그대로예요.",
		label: "개발자 해제 이유",
		button: "해제"
	};
	return {
		locked: false,
		turnOn: true,
		text: "개발자 기능(타고 가기 시험 기록 · 앱 개발자 모드)이 켜져요.",
		label: "개발자 지정 이유",
		button: "개발자로 지정"
	};
}
function facts(member) {
	return [
		["로그인", `${member.identities.map((item) => provider(item.provider)).join(", ") || "–"}, 기기 ${member.sessions}대`],
		["가입", moment(member.createdAt) || "–"],
		["최근 로그인", moment(member.lastLogin) || "기록 없음"],
		["위치 동의", consentText(member.locationConsent)],
		["개발자", developerText(member)]
	];
}
function lastText(seconds, now) {
	const text = moment(seconds, now);
	return text.startsWith("오늘") ? text : text.replace(/ [0-9:]+$/, "") || "없음";
}
var ticketLine = (ticket, now) => [
	`${ticket.name} ${ticket.depart}`,
	dayText(ticket.days),
	ticket.hasRoute ? "고른 경로 있음" : "고른 경로 없음",
	`${moment(ticket.createdAt, now).replace(/ [0-9:]+$/, "")} 만듦`
].join(", ");
var placeRow = (place) => [
	place.name,
	`${place.from.name} (${place.from.lat}, ${place.from.lng})`,
	`${place.to.name} (${place.to.lat}, ${place.to.lng})`
];
var consentLine = (item, now) => [
	`${moment(item.at, now)} ${CONSENT_ACTIONS[item.action] || item.action}`,
	item.termsVersion ? `약관 ${item.termsVersion}` : "약관 판 기록 없음",
	CONSENT_SOURCES[item.source] || item.source,
	`서버가 ${moment(item.recordedAt, now)} 받음`
].join(", ");
var logLine = (item, now) => [
	`${moment(item.at, now)} ${actionName(item.action)}`,
	item.reason,
	item.actor
].filter(Boolean).join(", ");
export { actionName, avatarText, consentLine, consentText, dayText, developerAct, developerText, facts, lastText, logLine, pageInfo, placeRow, provider, shares, ticketLine, withdrawName };
