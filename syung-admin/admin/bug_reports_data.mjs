import { when } from "./members_data.mjs";
// src/bug_reports_data.mts
var KINDS = {
	app: "앱",
	screen: "화면",
	tap: "누름",
	nav: "이동",
	stall: "멈춤",
	error: "오류",
	ride: "타고 가기",
	gps: "위치",
	mem: "메모리 경고",
	net: "네트워크",
	mode: "지도 모드"
};
var APP_STATES = {
	start: "켬",
	fg: "앞으로",
	bg: "뒤로"
};
var SCREEN_OPS = {
	open: "열림",
	close: "닫힘"
};
var NAV_OPS = {
	back: "뒤로",
	forward: "앞으로"
};
var dayText = (day) => /^\d{8}$/.test(day) ? `${day.slice(0, 4)}. ${day.slice(4, 6)}. ${day.slice(6, 8)}.` : day;
function pageInfo(body) {
	const last = Math.max(1, Math.ceil(body.total / body.pageSize));
	return {
		text: `${body.total.toLocaleString("ko-KR")}건 · ${body.page} / ${last}쪽`,
		prev: body.page > 1,
		next: body.page < last
	};
}
function appText(app) {
	return [
		app.build ? `${app.version ?? "–"} (${app.build})` : app.version,
		[app.os, app.osVersion].filter(Boolean).join(" "),
		app.model
	].filter(Boolean).join(" · ") || "–";
}
var memberText = (memberId) => memberId == null ? "로그인 안 함" : `${memberId}번`;
function facts(report) {
	return [
		["신고 번호", report.id],
		["받은 때", when(report.at)],
		["회원", memberText(report.memberId)],
		["앱", appText(report.app)],
		["언어", report.app.lang || "–"],
		["지도 모드", report.app.mapMode || "–"],
		["위치 같이 보냄", report.location ? "예" : "아니오"],
		["처리방침 판", report.privacyVersion],
		["위치약관 판", report.locationTermsVersion || "–"],
		["사건", `${report.log.length.toLocaleString("ko-KR")}개`]
	];
}
var eventTime = (ms) => new Intl.DateTimeFormat("ko-KR", {
	timeZone: "Asia/Seoul",
	month: "2-digit",
	day: "2-digit",
	hour: "2-digit",
	minute: "2-digit",
	second: "2-digit",
	hour12: false
}).format(new Date(ms));
var named = (names, value) => {
	if (!value) return "";
	return Object.hasOwn(names, value) && names[value] || value;
};
var kindName = (kind) => named(KINDS, kind);
var joined = (parts) => parts.filter((part) => part !== void 0 && part !== "").join(" · ");
function eventText(event) {
	switch (event.k) {
		case "app": return named(APP_STATES, event.state);
		case "screen": return joined([event.name, named(SCREEN_OPS, event.op)]);
		case "tap": return event.id ?? "";
		case "nav": return named(NAV_OPS, event.op);
		case "stall": return joined([event.where, event.ms === void 0 ? void 0 : `${event.ms.toLocaleString("ko-KR")}ms`]);
		case "error": return joined([event.src, event.msg]);
		case "ride": return joined([
			event.phase,
			event.line,
			event.station
		]);
		case "net": return joined([
			event.path,
			event.status,
			event.ms === void 0 ? void 0 : `${event.ms.toLocaleString("ko-KR")}ms`
		]);
		case "mode": return event.name ?? "";
		default: return "";
	}
}
function placeText(event) {
	if (event.lat === void 0 || event.lng === void 0) return "";
	const accuracy = event.acc === void 0 ? "" : ` ±${event.acc}m`;
	return `${event.lat}, ${event.lng}${accuracy}`;
}
function eventRows(log) {
	return [...log].sort((first, second) => first.t - second.t).map((event) => ({
		time: eventTime(event.t),
		kind: kindName(event.k),
		text: eventText(event),
		place: placeText(event),
		count: event.n ? `×${event.n}` : "",
		stack: event.stack ?? ""
	}));
}
var STALE = Symbol("stale");
function latestOnly() {
	let last = null;
	return async (id, job) => {
		last = id;
		try {
			const value = await job();
			return last === id ? value : STALE;
		} catch (error) {
			if (last === id) throw error;
			return STALE;
		}
	};
}
export { STALE, appText, dayText, eventRows, eventText, eventTime, facts, kindName, latestOnly, memberText, pageInfo, placeText };
