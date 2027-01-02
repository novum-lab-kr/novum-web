// src/api.mts
var LoginError = class extends Error {};
var ApiError = class extends Error {
	status;
	code;
	constructor(message, status, code) {
		super(message);
		this.status = status;
		this.code = code;
	}
};
var errorText = (error) => error instanceof Error ? error.message : String(error);
async function api(path, method = "GET", body) {
	const headers = {};
	if (method !== "GET") headers["X-Requested-With"] = "syung";
	if (body !== void 0) headers["Content-Type"] = "application/json";
	const response = await fetch(`/api/admin${path}`, {
		credentials: "same-origin",
		method,
		headers,
		...body === void 0 ? {} : { body: JSON.stringify(body) }
	});
	if (response.status === 401) throw new LoginError("로그인이 필요해요");
	if (response.status === 204) return void 0;
	const data = await response.json().catch(() => null);
	if (!response.ok || data == null) throw new ApiError(data?.error?.message || `요청 실패(${response.status})`, response.status, data?.error?.code ?? "");
	return data;
}
async function readLearning() {
	const response = await fetch("/admin/learning.json", { cache: "no-cache" });
	if (response.status === 401) throw new LoginError("로그인이 필요해요");
	if (!response.ok) throw new Error(`학습 자료를 못 받았어요(${response.status})`);
	return response.json();
}
export { ApiError, LoginError, api, errorText, readLearning };
