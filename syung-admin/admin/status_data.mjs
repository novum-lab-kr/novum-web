// src/status_data.mts
var clock = (iso) => iso ? iso.slice(11, 16) : "–";
function duration(seconds) {
	const days = Math.floor(seconds / 86400), hours = Math.floor(seconds % 86400 / 3600), minutes = Math.floor(seconds % 3600 / 60);
	if (days) return `${days}일 ${hours}시간`;
	return hours ? `${hours}시간 ${minutes}분` : `${minutes}분`;
}
function level(share) {
	if (share >= .9) return "bad";
	return share >= .7 ? "mid" : "";
}
var SHARED = {
	gyeonggiArrival: "운행 기록과 같은 한도를 나눠 써요",
	gyeonggiSamples: "길찾기와 같은 한도를 나눠 써요"
};
function callLine(call) {
	const share = call.used == null ? null : call.limit ? Math.min(1, call.used / call.limit) : 0;
	return {
		key: call.key,
		label: call.label,
		count: `${call.used == null ? "?" : call.used.toLocaleString("ko-KR")} / ${call.limit.toLocaleString("ko-KR")}`,
		share,
		level: level(share ?? 0),
		note: call.used == null ? "장부를 읽지 못했어요" : SHARED[call.key] ?? ""
	};
}
var callLines = (calls) => calls.map(callLine).sort((first, second) => (second.share ?? 2) - (first.share ?? 2));
var FAILURES = {
	timeout: "시간 넘김",
	network: "연결 안 됨",
	http_4xx: "요청이 거절됨(4xx)",
	http_5xx: "상대 서버 오류(5xx)",
	bad_response: "답을 읽을 수 없음",
	rejected: "오류 코드로 답함(키 · 한도 · 요청 값)"
};
var noRoute = (service) => service.key === "osrm" && service.lastFailureKind === "http_4xx";
function failureText(service) {
	if (noRoute(service)) return "4xx 응답(길이 없는 자리일 수도 있어요)";
	return service.lastFailureKind ? FAILURES[service.lastFailureKind] ?? "모르는 종류" : "";
}
var when = (iso, day) => !iso || iso.startsWith(day) ? clock(iso) : `${iso.slice(0, 10)} ${clock(iso)}`;
function serviceState(service) {
	const { configured, lastSuccessAt, lastFailureAt } = service;
	if (!configured) return {
		state: "설정 안 됨",
		tone: ""
	};
	if (!lastSuccessAt && !lastFailureAt) return {
		state: "아직 부른 적 없음",
		tone: ""
	};
	if (lastFailureAt && (!lastSuccessAt || Date.parse(lastFailureAt) >= Date.parse(lastSuccessAt))) return {
		state: "마지막이 실패",
		tone: noRoute(service) ? "mid" : "bad"
	};
	return {
		state: "마지막이 성공",
		tone: "good"
	};
}
function serviceLine(service) {
	const { state, tone } = serviceState(service);
	const quiet = !service.configured || !service.lastSuccessAt && !service.lastFailureAt;
	return {
		label: service.label,
		state,
		tone,
		calls: service.calls.toLocaleString("ko-KR"),
		failures: service.failures.toLocaleString("ko-KR"),
		success: service.lastSuccessAt ? when(service.lastSuccessAt, service.day) : "없음",
		failure: service.lastFailureAt ? `${when(service.lastFailureAt, service.day)} ${failureText(service)}`.trim() : quiet ? state : "없음"
	};
}
function sinceNote(body) {
	const since = body.servicesSince, day = body.services?.[0]?.day;
	return since && day && Date.parse(since) > Date.parse(`${day}T00:00:00+09:00`) ? `오늘 수는 ${when(since, day)}부터 센 수예요.` : "";
}
var cacheRow = (item) => [
	item.label,
	item.entries.toLocaleString("ko-KR"),
	item.ageSeconds == null ? "–" : `${item.ageSeconds}초`
];
export { cacheRow, callLine, callLines, clock, duration, level, serviceLine, sinceNote };
