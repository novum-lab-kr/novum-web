import { level } from "./status_data.mjs";
import { isoMoment } from "./time.mjs";
// src/bus_data.mts
var count = (value) => value.toLocaleString("ko-KR");
var STATES = {
	live: {
		text: "받는 중",
		tone: "good"
	},
	resting: {
		text: "못 받아 쉬는 중",
		tone: "bad"
	},
	off: {
		text: "꺼짐",
		tone: "warn"
	},
	mock: {
		text: "예시 자료",
		tone: "warn"
	},
	error: {
		text: "자료를 못 읽음",
		tone: "bad"
	}
};
function feedLine(name, feed, now = Date.now()) {
	const state = STATES[feed.state] ?? {
		text: feed.state,
		tone: "warn"
	};
	const received = feed.receivedAt ? `마지막으로 받은 때 ${isoMoment(feed.receivedAt, now)}` : "서버를 켠 뒤 아직 안 받음";
	return {
		text: `${name} ${state.text}`,
		tone: state.tone,
		note: feed.precision === "stop" ? `${received}. 지도에는 지난 정류소 자리에 놓임` : received
	};
}
var NONE = (name) => ({
	text: `${name} 기록 없음`,
	tone: "sub",
	note: ""
});
var feedLines = (region, now = Date.now()) => [["위치", region.positions], ["도착", region.arrivals]].map(([name, feed]) => feed ? feedLine(name, feed, now) : NONE(name));
var sampleLines = (regions, now = Date.now()) => regions.filter((region) => region.kind === "realtime").map(({ key, label, samples }) => ({
	key,
	label,
	learning: key === "seoul" && !samples,
	text: samples ? samplesText(samples, now) : "기록 없음",
	state: samples && samples.state !== "live" ? feedLine("", samples, now) : null
}));
function callRow(name, feed) {
	if (feed.used == null) return {
		name,
		text: "기록 없음",
		share: 0,
		level: ""
	};
	if (!feed.limit) return {
		name,
		text: `${count(feed.used)}번`,
		share: 0,
		level: ""
	};
	const share = Math.min(1, feed.used / feed.limit);
	return {
		name,
		text: `${count(feed.used)} / ${count(feed.limit)}`,
		share,
		level: level(share)
	};
}
function callRows(region) {
	const { positions, arrivals, samples } = region;
	return [
		...positions ? [callRow("위치 호출", positions)] : [],
		...arrivals ? [callRow(samples ? "도착 호출(길찾기)" : "도착 호출", arrivals)] : [],
		...samples ? [callRow("도착 호출(운행 기록)", samples)] : []
	];
}
function routesText(region) {
	const { realtime, cached } = region.routes ?? {};
	return [realtime == null ? "" : `실시간 노선 ${count(realtime)}개`, cached == null ? "" : `지금 위치를 받아 둔 노선 ${count(cached)}개`].filter(Boolean).join(", ");
}
function samplesText(samples, now = Date.now()) {
	return [
		samples.stations == null ? "" : `정류소 ${count(samples.stations)}곳`,
		samples.days == null ? "" : `${count(samples.days)}일 모음`,
		samples.receivedAt ? `마지막 ${isoMoment(samples.receivedAt, now)}` : "서버를 켠 뒤 아직 안 모음"
	].filter(Boolean).join(", ");
}
export { callRow, callRows, feedLine, feedLines, routesText, sampleLines, samplesText };
