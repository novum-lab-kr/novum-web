import { CRITERIA, addDay, openPass, r1 } from "./learning_data.mjs";
// src/home_data.mts
var count = (value) => value.toLocaleString("ko-KR");
var PLATFORMS = {
	ios: "iOS",
	android: "Android"
};
var ENDED = {
	arrived: "도착",
	stopped: "직접 끔",
	expired: "시간 지남",
	replaced: "새로 시작"
};
var listed = (items) => items.join(", ") || "없음";
function totals(overview) {
	const { tickets, pushDevices, rideShares, locationConsent } = overview;
	return [
		{
			name: "승차권",
			value: `${count(tickets.total)}장`,
			note: `회원 ${count(tickets.members)}명, 출발 알림 켠 것 ${count(tickets.alertsOn)}장`
		},
		{
			name: "알림 받는 기기",
			value: `${count(pushDevices.reduce((sum, item) => sum + item.count, 0))}대`,
			note: listed(pushDevices.map((item) => `${PLATFORMS[item.platform] ?? item.platform} ${count(item.count)}`))
		},
		{
			name: "같이 타기",
			value: `지금 ${count(rideShares.active)}건`,
			note: `최근 하루에 끝난 것: ${listed(rideShares.ended.map((item) => `${ENDED[item.reason] ?? item.reason} ${count(item.count)}`))}`
		},
		{
			name: "위치 동의",
			value: `${count(locationConsent.agreed)}명`,
			note: `철회 ${count(locationConsent.withdrawn)}명`
		}
	];
}
var errorDays = (history = []) => history.flatMap((item) => {
	const seconds = r1(item.current?.mean);
	return seconds == null ? [] : [{
		day: addDay(item.date, -1),
		seconds
	}];
}).slice(-7);
function changeText(days) {
	const last = days.at(-1), before = days.at(-2);
	if (!last || !before) return "";
	const change = r1(last.seconds - before.seconds);
	if (!change) return "앞 채점과 같음";
	return `앞 채점보다 ${Math.abs(change)}초 ${change < 0 ? "줄음" : "늘음"}`;
}
function lineErrors(replay) {
	const windows = replay?.days?.at(-1)?.windows.filter((item) => item.events);
	if (!windows?.length) return null;
	const criteria = replay?.criteria ?? CRITERIA, full = criteria.p90 / .6;
	const read = (item) => {
		const seconds = item.arrive?.p90;
		if (seconds == null) return [];
		const passed = openPass([item], criteria) === 1;
		return [{
			line: item.line,
			window: item.window,
			seconds,
			share: Math.min(1, seconds / full),
			goal: .6,
			passed,
			text: `${Math.round(seconds)}초${passed ? " 통과" : ""}`
		}];
	};
	const lines = windows.flatMap(read).sort((first, second) => Number(first.passed) - Number(second.passed) || second.seconds - first.seconds);
	return {
		passed: openPass(windows, criteria),
		total: windows.length,
		goal: criteria.p90,
		lines: lines.slice(0, 3)
	};
}
export { changeText, count, errorDays, lineErrors, totals };
