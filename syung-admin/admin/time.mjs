// src/time.mts
var PARTS = new Intl.DateTimeFormat("en-CA", {
	timeZone: "Asia/Seoul",
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	hour: "2-digit",
	minute: "2-digit",
	hourCycle: "h23"
});
function parts(ms) {
	const found = Object.fromEntries(PARTS.formatToParts(new Date(ms)).map((part) => [part.type, part.value]));
	return {
		day: `${found.year}-${found.month}-${found.day}`,
		clock: `${found.hour}:${found.minute}`
	};
}
function dayLabel(day, thisYear = day.slice(0, 4)) {
	const [year, month, date] = day.split("-");
	return `${year === thisYear ? "" : `${year}년 `}${Number(month)}월 ${Number(date)}일`;
}
var RECENT = 2592e7;
function moment(seconds, now = Date.now()) {
	if (seconds == null) return "";
	const at = parts(seconds * 1e3), today = parts(now).day;
	return `${at.day === today ? "오늘" : dayLabel(at.day, now - seconds * 1e3 < RECENT ? void 0 : today.slice(0, 4))} ${at.clock}`;
}
function dateTime(ms) {
	const at = parts(ms);
	return `${dayLabel(at.day)} ${at.clock}`;
}
var isoMoment = (iso, now = Date.now()) => iso ? moment(Date.parse(iso) / 1e3, now).replace(/^오늘 /, "") : "";
export { dateTime, dayLabel, isoMoment, moment };
