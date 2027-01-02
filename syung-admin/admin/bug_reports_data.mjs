import { mapModeName } from "./debug_data.mjs";
import { dayLabel, moment } from "./time.mjs";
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
var dayText = (day, thisYear) => /^\d{8}$/.test(day) ? dayLabel(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}`, thisYear) : day;
function pageInfo(body) {
	const last = Math.max(1, Math.ceil(body.total / body.pageSize));
	return {
		text: `${body.total.toLocaleString("ko-KR")}건 · ${body.page} / ${last}쪽`,
		prev: body.page > 1,
		next: body.page < last
	};
}
var memberText = (memberId) => memberId == null ? "로그인 안 함" : `${memberId}번`;
var OS_NAMES = {
	ios: "iOS",
	android: "Android"
};
var LANGS = {
	ko: "한국어",
	en: "영어",
	ja: "일본어",
	zh: "중국어"
};
var listed = (parts) => parts.filter(Boolean).join(", ");
var mapName = (mode) => mode ? `${mapModeName(mode)} 지도` : "";
var rowNote = (row, now) => listed([
	row.seenAt ? "" : "안 봄",
	moment(row.at, now),
	[named(OS_NAMES, row.app.os), row.app.version].filter(Boolean).join(" "),
	mapName(row.app.mapMode),
	row.memberId == null ? "" : memberText(row.memberId)
]);
function facts(report) {
	const { app } = report;
	return [
		["앱", listed([app.version, app.build && `빌드 ${app.build}`])],
		["기기", listed([app.model, [named(OS_NAMES, app.os), app.osVersion].filter(Boolean).join(" ")])],
		["언어와 지도", listed([named(LANGS, app.lang), mapName(app.mapMode)])],
		["위치", report.location ? "같이 보냄" : "보내지 않음"]
	].map(([name, value]) => [name, value || "기록 없음"]);
}
var terms = (report) => [["처리방침 판", report.privacyVersion || "기록 없음"], ["위치약관 판", report.locationTermsVersion || "기록 없음"]];
var FAILURES = [
	"error",
	"net",
	"stall"
];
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
		stack: event.stack ?? "",
		failed: FAILURES.includes(event.k)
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
export { STALE, dayText, eventRows, eventText, eventTime, facts, kindName, latestOnly, memberText, pageInfo, placeText, rowNote, terms };
