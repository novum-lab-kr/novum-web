// src/api.mts
var ApiError = class extends Error {
	status;
	code;
	retryAfterSeconds;
	constructor(status, code, message, retryAfterSeconds = null) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.code = code;
		this.retryAfterSeconds = retryAfterSeconds;
	}
};
var isErrorBody = (value) => typeof value === "object" && value !== null && typeof value.code === "string" && typeof value.message === "string";
var httpTransport = async (method, path, body) => {
	const headers = {};
	if (method !== "GET") headers["X-Naru-Admin"] = "1";
	if (body !== void 0) headers["Content-Type"] = "application/json";
	let response;
	try {
		response = await fetch(`/api${path}`, {
			method,
			headers,
			credentials: "same-origin",
			body: body === void 0 ? void 0 : JSON.stringify(body)
		});
	} catch {
		throw new ApiError(0, "NETWORK", "서버에 닿지 못했어요");
	}
	if (response.status === 204) return void 0;
	const text = await response.text();
	let data = null;
	try {
		data = text ? JSON.parse(text) : null;
	} catch {
		throw new ApiError(response.status || 0, "NOT_API", "관리 API 가 아닌 곳이 답했어요");
	}
	if (!response.ok) {
		if (isErrorBody(data)) throw new ApiError(response.status, data.code, data.message, typeof data.retryAfterSeconds === "number" ? data.retryAfterSeconds : null);
		throw new ApiError(response.status, "NOT_API", "관리 API 가 아닌 곳이 답했어요");
	}
	return data;
};
var transport = httpTransport;
var onUnauthorized = null;
var setTransport = (next) => {
	transport = next;
};
var setOnUnauthorized = (handler) => {
	onUnauthorized = handler;
};
async function call(method, path, body) {
	try {
		return await transport(method, path, body);
	} catch (error) {
		if (error instanceof ApiError && error.status === 401 && error.code === "ADMIN_UNAUTHORIZED") onUnauthorized?.();
		throw error;
	}
}
function query(params) {
	const search = new URLSearchParams();
	for (const [key, value] of Object.entries(params)) {
		if (value === null || value === void 0 || value === "" || value === false) continue;
		search.set(key, String(value));
	}
	const text = search.toString();
	return text ? `?${text}` : "";
}
var id = (value) => {
	const text = String(value);
	if (text === "." || text === ".." || text === "") throw new ApiError(400, "BAD_ID", "잘못된 주소예요");
	return encodeURIComponent(text);
};
var api = {
	login: (login, password) => call("POST", "/auth/login", {
		login,
		password
	}),
	logout: () => call("POST", "/auth/logout"),
	me: () => call("GET", "/auth/me"),
	dashboard: () => call("GET", "/dashboard"),
	review: (reason, page) => call("GET", `/events/review${query({
		reason,
		page
	})}`),
	events: (params) => call("GET", `/events${query({ ...params })}`),
	event: (eventId) => call("GET", `/events/${id(eventId)}`),
	publish: (eventId) => call("POST", `/events/${id(eventId)}/publish`),
	hide: (eventId, reason, note) => call("POST", `/events/${id(eventId)}/hide`, {
		reason,
		note
	}),
	category: (eventId, category) => call("PUT", `/events/${id(eventId)}/category`, { category }),
	banners: () => call("GET", "/banners"),
	addBanner: (targetKind, targetId, startDate, endDate) => call("POST", "/banners", {
		targetKind,
		targetId,
		startDate,
		endDate
	}),
	editBanner: (bannerId, startDate, endDate) => call("PUT", `/banners/${id(bannerId)}`, {
		startDate,
		endDate
	}),
	takeDown: (bannerId) => call("POST", `/banners/${id(bannerId)}/take-down`),
	order: (ids) => call("PUT", "/banners/order", { ids }),
	spots: () => call("GET", "/season-spots"),
	spot: (spotId) => call("GET", `/season-spots/${id(spotId)}`),
	putText: (spotId, lang, text) => call("PUT", `/season-spots/${id(spotId)}/texts/${lang}`, text),
	publishTexts: (spotId, updatedAt) => call("POST", `/season-spots/${id(spotId)}/texts/publish`, { updatedAt }),
	deleteText: (spotId, lang) => call("DELETE", `/season-spots/${id(spotId)}/texts/${lang}`),
	publishImage: (spotId, imageId) => call("POST", `/season-spots/${id(spotId)}/images/${id(imageId)}/publish`),
	publishImages: (spotId, ids) => call("POST", `/season-spots/${id(spotId)}/images/publish`, { ids }),
	deleteImage: (spotId, imageId) => call("DELETE", `/season-spots/${id(spotId)}/images/${id(imageId)}`),
	collect: (days) => call("GET", `/collect-runs?days=${days}`),
	members: (days) => call("GET", `/members/stats?days=${days}`),
	changes: (targetKind, page) => call("GET", `/changes${query({
		targetKind,
		page
	})}`)
};
function errorText(error) {
	if (!(error instanceof ApiError)) return "알 수 없는 오류가 났어요";
	switch (error.code) {
		case "NETWORK": return "서버에 닿지 못했어요 · 연결을 확인해 주세요";
		case "NOT_API": return "관리 API 에 닿지 못했어요(웹 서버 연결 확인 필요)";
		case "ADMIN_INVALID": return `입력을 확인해 주세요 · ${error.message}`;
		case "ADMIN_UNAUTHORIZED": return "로그인이 끝났어요 · 다시 로그인해 주세요";
		case "ADMIN_LOGIN_INVALID": return "아이디나 비밀번호가 맞지 않아요";
		case "ADMIN_LOGIN_BUSY": return "로그인이 몰렸어요 · 잠시 뒤 다시 시도해 주세요";
		case "ADMIN_HEADER_REQUIRED": return "요청 모양이 맞지 않아요 · 새로고침해 주세요";
		case "ADMIN_NOT_FOUND":
		case "NOT_FOUND": return "찾지 못했어요 · 이미 사라졌을 수 있어요";
		case "ADMIN_BANNER_FULL": return "배너는 5개까지예요 · 노출 중 배너를 내리거나 끝내면 넣을 수 있어요";
		case "ADMIN_BANNER_ORDER": return "그 사이 배너가 바뀌었어요 · 다시 불러왔으니 순서를 다시 바꿔 주세요";
		case "ADMIN_BANNER_ENDED": return "내린 배너는 기간을 바꿀 수 없어요 · 새 배너로 넣어 주세요";
		case "ADMIN_TEXT_CHANGED": return "그 사이 글이 바뀌었어요 · 바뀐 글을 읽어 보고 다시 공개해 주세요";
		case "ADMIN_TEXT_KOGL3": return "공공누리 3유형 글은 한국어로만 둘 수 있어요 · 한국어가 3유형이면 영어 · 일본어 글(확인 대기 포함)을 저장 · 공개할 수 없고, 영어 · 일본어 글이 있으면 먼저 지워야 한국어를 3유형으로 둘 수 있어요";
		default: return error.status >= 500 ? "서버에 문제가 생겼어요 · 잠시 뒤 다시 시도해 주세요" : error.message;
	}
}
export { ApiError, api, errorText, httpTransport, query, setOnUnauthorized, setTransport };
