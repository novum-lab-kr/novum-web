// src/debug_data.mts
var fmt = (time) => new Date(time).toLocaleTimeString("ko-KR", {
	hour: "2-digit",
	minute: "2-digit",
	second: "2-digit",
	hour12: false
});
function elapsed(ms) {
	const seconds = Math.floor(ms / 1e3);
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
function lineGraph(edgeKeys) {
	const neighbors = /* @__PURE__ */ new Map(), lines = /* @__PURE__ */ new Set();
	for (const key of edgeKeys) {
		const [line = "", from = "", to = ""] = key.split(":");
		lines.add(line);
		for (const [here, there] of [[from, to], [to, from]]) {
			const near = `${line}:${here}`;
			if (!neighbors.has(near)) neighbors.set(near, []);
			if (!neighbors.get(near).includes(+there)) neighbors.get(near).push(+there);
		}
	}
	return {
		neighbors,
		lines: [...lines].sort((left, right) => (parseInt(left) || 99) - (parseInt(right) || 99) || left.localeCompare(right, "ko"))
	};
}
var lineStations = (stations, neighbors, line) => [...stations.values()].filter((station) => neighbors.has(`${line}:${station.id}`)).sort((left, right) => left.name.localeCompare(right.name, "ko"));
function nearest(list, lat, lng) {
	const far = (station) => (station.lat - lat) ** 2 + ((station.lon - lng) * Math.cos(lat * Math.PI / 180)) ** 2;
	return [...list].sort((left, right) => far(left) - far(right))[0];
}
function batchSize(queue) {
	let size = 0, moves = 0;
	for (const event of queue) {
		if (size >= 500 || event.kind === "motion" && ++moves > 40) break;
		size++;
	}
	return size;
}
var closeCell = (cell) => [cell.slot, ...cell.sum.map((total, index) => cell.n[index] ? Math.round(total / cell.n[index] * 100) / 100 : null)];
function motionChunks(bins, base) {
	const chunks = [];
	for (let index = 0; index < bins.length; index += 140) chunks.push(bins.slice(index, index + 140).flatMap(([slot, ...values]) => [slot - base, ...values]));
	return chunks;
}
function ridingView(ride, stations, neighbors, nextPick) {
	if (ride.mode === "subway") {
		const path = ride.path, at = path.at(-1), here = stations.get(at);
		const options = (neighbors.get(`${ride.line}:${at}`) || []).filter((id) => id !== path.at(-2));
		const pick = nextPick != null && options.includes(nextPick) ? nextPick : options[0] ?? null;
		const next = pick == null ? void 0 : stations.get(pick);
		return {
			nextPick: pick,
			what: `${ride.line}${ride.train ? ` · ${ride.train}열차` : ""}`,
			where: ride.moving ? `→ ${next?.name || "?"}` : here?.name || "?",
			phase: ride.moving ? `${here?.name || ""} 출발함 · 역에 서면 누르세요` : "역에 서 있음 · 문 닫고 출발하면 누르세요",
			nextsHidden: !ride.moving || options.length < 2,
			nexts: options.map((id) => ({
				id,
				name: stations.get(id)?.name,
				pressed: id === pick
			})),
			act: ride.moving ? `${next?.name || "다음 역"} 도착` : "출발"
		};
	}
	return {
		nextPick,
		what: `${ride.routeName}번${ride.vehicle ? ` · ${ride.vehicle}` : ""}`,
		where: ride.moving ? "달리는 중" : "정류장에 섬",
		phase: `정류장 ${ride.stops || 0}곳 · GPS 는 5초마다 저절로`,
		nextsHidden: true,
		nexts: [],
		act: ride.moving ? "정류장 도착" : "출발"
	};
}
var busLabel = (route) => `${route.name}${route.start ? ` · ${route.start}→${route.end}` : ""}`;
function compareRows(ride) {
	const used = /* @__PURE__ */ new Set(), rows = [], sensor = ride.sensor || [];
	const sec = (value) => `${value > 0 ? "+" : ""}${value}초`;
	let stop = 0;
	for (const tap of ride.taps || []) {
		let best = null;
		sensor.forEach((event, index) => {
			if (!used.has(index) && event.kind === tap.kind && Math.abs(event.t - tap.t) <= 9e4 && (best == null || Math.abs(event.t - tap.t) < Math.abs(sensor[best].t - tap.t))) best = index;
		});
		if (best != null) used.add(best);
		if (tap.kind === "arrive") stop++;
		let where = tap.station || "";
		if (!tap.station && ride.mode === "bus") where = tap.kind === "depart" && !stop ? "처음" : `정류장 ${stop}`;
		rows.push({
			t: tap.t,
			where,
			kind: tap.kind,
			tap: tap.t,
			sensor: best != null ? sensor[best].t : null
		});
	}
	sensor.forEach((event, index) => {
		if (!used.has(index)) rows.push({
			t: event.t,
			where: "(센서만)",
			kind: event.kind,
			tap: null,
			sensor: event.t
		});
	});
	rows.sort((left, right) => left.t - right.t);
	const missing = ride.series ? "못 잡음" : "—";
	return rows.map((row) => [
		row.where,
		row.kind === "arrive" ? "도착" : "출발",
		row.tap ? fmt(row.tap) : "—",
		row.sensor ? fmt(row.sensor) : missing,
		row.tap && row.sensor ? sec(Math.round((row.sensor - row.tap) / 1e3)) : ""
	]);
}
var dayLabel = (day, days) => `${Number(day.slice(4, 6))}월 ${Number(day.slice(6))}일${day === days[0] ? " (오늘)" : ""}`;
var rideTitle = (ride) => `${ride.mode === "bus" ? "버스" : "지하철"} ${ride.line || ""}`;
var rideLine = (ride) => `${fmt(ride.from)}~${fmt(ride.to)} · 도착 ${ride.stops}번 · GPS ${ride.gps}점${ride.series ? " · 센서 있음" : ""}`;
var shotLine = (shot) => `${new Date(shot.at).toLocaleString("ko-KR")} · ${shot.type} · ${Math.round(shot.bytes / 1024)}KB`;
var mapRides = (rides) => rides.filter((ride) => ride.source === "map");
var deviceLabel = (device) => device ? `기기 ${device.slice(0, 6)}` : "회원 기록";
var ANSWER_LABELS = {
	rode: "탔음",
	not_rode: "안 탔음"
};
var JUDGE_STEPS = {
	walk: "걷는 중",
	wait: "타는 곳에서 기다림",
	ride: "타는 중"
};
var JUDGE_DETAILS = {
	missed: "차를 놓침(다음 차 기다림)",
	back: "탄 줄 알았다가 아님"
};
function judgeParts(state) {
	if (state === "done" || state === "none") return { step: state };
	const match = /^(walk|wait|ride)(?::(missed|back))?@(\d+)$/.exec(state || "");
	if (!match) return null;
	const [, stepName = "walk", detail, leg = "0"] = match;
	return {
		step: stepName,
		detail,
		leg: Number(leg)
	};
}
var legLabel = (leg) => `${leg + 1}번째 구간`;
function stepText(parts) {
	if (parts.step === "done") return "도착";
	if (parts.step === "none") return "길 없음";
	return [JUDGE_STEPS[parts.step], parts.detail && JUDGE_DETAILS[parts.detail]].filter(Boolean).join(" · ");
}
var alongTitle = (ride) => ride.origin && ride.dest ? `${ride.origin} → ${ride.dest}` : rideTitle(ride);
var isFakeGps = (ride) => ride.fakeGps === true;
var THERMAL_LABELS = {
	nominal: "정상",
	fair: "조금",
	serious: "높음",
	critical: "매우 높음"
};
var MAP_MODE_LABELS = {
	basic: "기본",
	simcity: "심시티",
	joseon: "조선",
	coaster: "롤러코스터",
	terran: "테란",
	zerg: "저그",
	protoss: "프로토스",
	retro: "레트로",
	greece: "그리스",
	netherlands: "네덜란드",
	paris: "파리",
	egypt: "이집트"
};
var mapModeName = (id) => Object.hasOwn(MAP_MODE_LABELS, id) ? MAP_MODE_LABELS[id] : id;
var percent = (level) => Math.round(level * 100);
function phoneLine(ride) {
	const { battery, thermal, lowPower, mapModes } = ride;
	const change = battery ? percent(battery.end) - percent(battery.start) : 0;
	return [
		mapModes?.length && `지도 모드 ${mapModes.map(mapModeName).join(", ")}`,
		battery && `배터리 ${percent(battery.start)}% → ${percent(battery.end)}% (${change > 0 ? "+" : ""}${change}%)`,
		thermal && `발열 최고 ${THERMAL_LABELS[thermal] || thermal}`,
		lowPower !== void 0 && `절전 ${lowPower ? "켜짐" : "꺼짐"}`
	].filter(Boolean).join(" · ");
}
var missedMoment = (judge) => /판정 missed$/.test(judge.note || "");
function vehicleLabel(judge) {
	if (!judge.vehicle) return void 0;
	if (missedMoment(judge)) return `놓친 차 ${judge.vehicle}`;
	if (judge.state?.startsWith("wait")) return `지켜보던 차 ${judge.vehicle}`;
	return `차량 ${judge.vehicle}`;
}
var judgeWhere = (judge) => [
	[judge.routeName ? `${judge.routeName}번` : judge.line, judge.station].filter(Boolean).join(" "),
	vehicleLabel(judge),
	judge.train && `${judge.train}열차`
].filter((part) => Boolean(part));
var shortNote = (note) => note.replace(/도착 예정 /g, "도착 ").replace(/걸어갈 시간 /g, "걸어갈 ").replace(/( · )?판정 missed$/, "");
function gapLabel(ms) {
	const seconds = Math.round(ms / 1e3);
	if (seconds <= 0) return "";
	const minutes = Math.floor(seconds / 60), rest = seconds % 60;
	return `+${[minutes && `${minutes}분`, rest && `${rest}초`].filter(Boolean).join(" ")}`;
}
function judgeRow(judge) {
	const parts = judgeParts(judge.state);
	const base = {
		t: judge.t,
		where: judgeWhere(judge),
		note: shortNote(judge.note || "")
	};
	if (!parts) return {
		...base,
		kind: "unknown",
		alert: false,
		text: judge.state || "—",
		raw: ""
	};
	const moment = missedMoment(judge);
	const waitText = moment ? "차를 놓침" : "다음 차 기다림 · 앞 차 놓친 뒤";
	const text = parts.step === "wait" && (moment || parts.detail === "missed") ? waitText : stepText(parts);
	return {
		...base,
		kind: parts.step,
		alert: moment || parts.detail === "back",
		legIndex: parts.leg,
		text,
		raw: judge.state || ""
	};
}
function alongRows(ride) {
	const rows = [
		...(ride.judges || []).map(judgeRow),
		...(ride.answers || []).map((answer) => ({
			t: answer.t,
			kind: "answer",
			alert: false,
			text: `정답: ${answer.answer && ANSWER_LABELS[answer.answer] || answer.answer || "—"}`,
			where: [],
			raw: "",
			note: ""
		})),
		...(ride.taps || []).map((tap) => ({
			t: tap.t,
			kind: "tap",
			alert: false,
			text: `${tap.kind === "arrive" ? "도착" : "출발"} 누름`,
			where: tap.station ? [tap.station] : [],
			raw: "",
			note: ""
		}))
	];
	rows.sort((left, right) => left.t - right.t);
	let lastLeg;
	return rows.map((row, index) => {
		const { t, legIndex, ...rest } = row;
		const changed = legIndex !== void 0 && legIndex !== lastLeg;
		if (legIndex !== void 0) lastLeg = legIndex;
		const previous = rows[index - 1];
		return {
			...rest,
			time: fmt(t),
			gap: previous ? gapLabel(t - previous.t) : "",
			leg: changed ? legLabel(legIndex) : ""
		};
	});
}
var receivedLine = (at) => `마지막으로 받은 시각 ${fmt(at)}`;
export { alongRows, alongTitle, batchSize, busLabel, closeCell, compareRows, dayLabel, deviceLabel, elapsed, fmt, gapLabel, isFakeGps, lineGraph, lineStations, mapModeName, mapRides, motionChunks, nearest, phoneLine, receivedLine, rideLine, rideTitle, ridingView, shotLine };
