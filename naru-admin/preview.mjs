// src/preview.mts
var STATES = [
	"loading",
	"error",
	"empty",
	"savefail",
	"locked",
	"ended"
];
function readPreview(search) {
	const params = new URLSearchParams(search);
	const state = params.get("state");
	return {
		demo: params.has("demo"),
		state: STATES.find((item) => item === state) ?? null
	};
}
function link(href, preview, params = {}) {
	const [path = "", query = ""] = href.split("?");
	const search = new URLSearchParams(query);
	for (const [key, value] of Object.entries(params)) search.set(key, value);
	if (preview.demo) search.set("demo", "");
	const text = search.toString().replace(/demo=(&|$)/, "demo$1");
	return text ? `${path}?${text}` : path;
}
export { link, readPreview };
