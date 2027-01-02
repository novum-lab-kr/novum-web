// src/learning_data.mts
var COLORS = {
	"1호선": "#0052A4",
	"2호선": "#00A84D",
	"3호선": "#EF7C1C",
	"4호선": "#00A5DE",
	"5호선": "#996CAC",
	"6호선": "#CD7C2F",
	"7호선": "#747F00",
	"8호선": "#E6186C",
	"9호선": "#BDB092",
	"GTX-A": "#9A6292",
	"경강선": "#0054A6",
	"경의중앙선": "#77C4A3",
	"경춘선": "#178C72",
	"공항철도": "#0090D2",
	"김포골드라인": "#AD8605",
	"서해선": "#8FC31F",
	"수인분당선": "#F5A200",
	"신림선": "#6789CA",
	"신분당선": "#D4003B",
	"에버라인선": "#6FB245",
	"우이신설선": "#B7C452",
	"의정부선": "#FDA600",
	"인천1호선": "#7CA8D5",
	"인천2호선": "#ED8B00"
};
var ORDER = Object.keys(COLORS);
var byLineOrder = (left, right) => ORDER.indexOf(left) - ORDER.indexOf(right);
var lineColor = (line) => COLORS[line] || "#888";
var ENOUGH = 2e3;
function fmt(count) {
	if (count >= 1e8) return `${(count / 1e8).toFixed(1)}억`;
	if (count >= 1e6) return `${Math.round(count / 1e4).toLocaleString("ko-KR")}만`;
	return count >= 1e4 ? `${(count / 1e4).toFixed(1)}만` : Math.round(count).toLocaleString("ko-KR");
}
var sightings = (day) => (day.samples?.sightings || 0) + (day.position?.sightings || 0);
var events = (day) => (day.samples?.event || 0) + (day.position?.event || 0);
var addDay = (date, count) => {
	const time = /* @__PURE__ */ new Date(`${date}T00:00:00Z`);
	time.setUTCDate(time.getUTCDate() + count);
	return time.toISOString().slice(0, 10);
};
var pct = (pace) => Math.round((pace - 1) * 100);
var r1 = (value) => value == null ? null : Math.round(value * 10) / 10;
var scores = (history) => history.filter((item) => item.candidate?.mean != null).map((item) => ({
	day: addDay(item.date, -1),
	cand: r1(item.candidate.mean),
	cur: r1(item.current?.mean),
	n: item.candidate.n,
	result: item.result,
	kinds: item.candidate
}));
function scoreTitle(last) {
	return `예측 오차 평균 ${last.cand.toFixed(1)}초`;
}
function scoreDelta(last) {
	if (last.cur == null) return "첫 채점";
	const diff = Number((last.cand - last.cur).toFixed(1));
	if (last.result === "kept current") return `쓰던 값(${last.cur}초)이 더 나아 그대로 씀`;
	if (diff < 0) return `같은 날 쓰던 값(${last.cur}초)보다 ${-diff}초 줄음`;
	return diff > 0 ? `쓰던 값(${last.cur}초)과 거의 같음` : `같은 날 쓰던 값도 ${last.cur}초`;
}
var seconds = (value) => value == null ? "–" : `${r1(value)}초`;
function change(before, after) {
	if (after == null) return "–";
	return before == null ? seconds(after) : `${r1(before)}→${seconds(after)}`;
}
var KINDS = [
	["도착→출발", "역에 서 있는 시간"],
	["출발→다음 도착", "출발→다음 역 도착"],
	["도착→다음 도착", "도착→다음 역 도착"]
];
var scoreRows = (history) => history.filter((item) => item.candidate?.all != null).map((item) => {
	const candidate = item.candidate, current = item.current ?? {};
	return {
		day: addDay(item.date, -1),
		count: (candidate.n ?? 0).toLocaleString("ko-KR"),
		mean: change(current.mean, candidate.mean),
		cells: [...KINDS.map(([kind]) => kind), "all"].map((field) => change(current[field], candidate[field]))
	};
}).reverse();
var RESULTS = {
	published: "반영",
	"kept current": "유지",
	backfill: "나중에 계산"
};
function collectRows(days, history) {
	const byDay = new Map(history.filter((item) => item.candidate?.all != null).map((item) => [addDay(item.date, -1), item]));
	const count = (value) => (value ?? 0).toLocaleString("ko-KR");
	return [...days].reverse().map((day) => {
		const item = byDay.get(day.date), field = item?.candidate?.mean != null ? "mean" : "all";
		return {
			day: day.date,
			arrivals: count(day.samples?.records),
			positions: count(day.position?.records),
			moves: count(sightings(day)),
			used: count(events(day)),
			score: item ? `${change(item.current?.[field], item.candidate?.[field])}${field === "all" ? " (중앙값)" : ""}` : "–",
			result: RESULTS[item?.result ?? ""] ?? ""
		};
	});
}
function lineTiers(latest, history) {
	const lines = latest.lines || {}, counts = latest.n || [...history].reverse().find((item) => item.n)?.n || {};
	const all = [.../* @__PURE__ */ new Set([...Object.keys(lines), ...Object.keys(counts)])].sort(byLineOrder);
	const tier = (line) => {
		const count = counts[line]?.pace || 0;
		if (count >= 2e3) return 0;
		return count >= 300 ? 1 : 2;
	};
	return [
		[
			"충분히 배움",
			"good",
			"배운 값을 씀"
		],
		[
			"배우는 중",
			"warn",
			"며칠 더 모으면 정확해짐"
		],
		[
			"모으는 중",
			"sub",
			"아직 대부분 기본값"
		]
	].map(([name, cls, hint], index) => ({
		name,
		cls,
		hint,
		lines: all.filter((line) => tier(line) === index).map((line) => ({
			line,
			values: lines[line] || {},
			count: counts[line]?.pace || 0
		}))
	}));
}
function stopRows(latest, line) {
	const values = latest.lines?.[line] || {}, fallback = latest.default || {}, base = values.zone ?? fallback.zone, own = values.stops || {}, got = latest.stands?.[line] || {}, names = latest.names || {};
	const rows = (latest.stations?.[line] || []).map((id) => {
		const [times, sec, runs = 0] = got[id] || [
			0,
			null,
			0
		], timed = times >= 30, count = timed ? times : runs, mine = own[id];
		let status;
		if (mine != null) status = timed ? ["good", "따로 배움"] : ["good", "도착으로 추정"];
		else status = timed || runs >= 30 ? ["", "평균과 비슷"] : ["sub", `모으는 중 ${count}/30`];
		return {
			name: names[id] || `역 ${id}`,
			times,
			sec,
			runs,
			own: mine != null,
			use: mine ?? base,
			base,
			status
		};
	});
	const count = (text) => rows.filter((row) => row.status[1].startsWith(text)).length, guessed = count("도착으로 추정");
	return {
		rows,
		summary: `${rows.length}개 역: 따로 배움 ${count("따로 배움")}${guessed ? `, 도착으로 추정 ${guessed}` : ""}, 평균과 비슷 ${count("평균과 비슷")}, 모으는 중 ${count("모으는 중")}. 노선 평균 ${base}초${values.zone == null ? "(기본값)" : ""}`
	};
}
function firstStopLine(latest, lines) {
	const timed = (line) => Object.values(latest.stands?.[line] || {}).filter(([times]) => times >= 30).length;
	return lines.reduce((best, line) => timed(line) > timed(best) ? line : best);
}
var CRITERIA = {
	absMedian: 15,
	p90: 30,
	bias: 10,
	stalls: 0
};
var within = (value, limit) => Math.abs(value) <= limit;
var passed = (win, criteria) => [win.arrive, win.depart].every((stat) => within(stat?.signedMedian, criteria.bias) && within(stat?.absMedian, criteria.absMedian) && within(stat?.p90, criteria.p90)) && within(win.stalls?.n, criteria.stalls);
var openPass = (windows, criteria) => windows.filter((win) => passed(win, criteria)).length;
function verdictRows(windows, criteria) {
	const judge = (value, limit, text) => value == null ? {
		text: "–",
		over: false
	} : {
		text,
		over: !within(value, limit)
	};
	return windows.map((win) => ({
		name: `${win.line} ${win.window}`,
		passed: passed(win, criteria),
		trains: `${win.trains ?? "–"}`,
		cells: [win.arrive, win.depart].map((stat) => ({
			bias: judge(stat?.signedMedian, criteria.bias, `${(stat?.signedMedian ?? 0) > 0 ? "+" : ""}${stat?.signedMedian}초`),
			middle: judge(stat?.absMedian, criteria.absMedian, `${stat?.absMedian}`),
			tail: judge(stat?.p90, criteria.p90, `${stat?.p90}초`)
		})),
		stalls: judge(win.stalls?.n, criteria.stalls, `${win.stalls?.n}`),
		matched: win.coverage == null ? "–" : `${Math.round(win.coverage * 100)}%`
	})).sort((left, right) => Number(left.passed) - Number(right.passed));
}
var dashed = (day) => `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}`;
var BUS_TYPES = {
	trunk: "간선",
	branch: "지선",
	circular: "순환",
	express: "광역",
	night: "심야"
};
function busStep(bus) {
	if (bus?.scores?.some((item) => item.results?.pace)) return 3;
	return bus?.pace?.routes?.length ? 2 : 1;
}
var busShown = (list) => list.findLast((item) => (item.results.pace?.gap30?.n ?? 0) >= 1e3);
var meters = (gap) => gap?.meanAbs == null || !gap.n ? "–" : `${gap.meanAbs}m`;
export { BUS_TYPES, COLORS, CRITERIA, ENOUGH, KINDS, addDay, busShown, busStep, byLineOrder, change, collectRows, dashed, events, firstStopLine, fmt, lineColor, lineTiers, meters, openPass, passed, pct, r1, scoreDelta, scoreRows, scoreTitle, scores, seconds, sightings, stopRows, verdictRows };
