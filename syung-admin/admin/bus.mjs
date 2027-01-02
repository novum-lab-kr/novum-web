import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { api, errorText } from "./api.mjs";
import { callRows, feedLines, routesText, sampleLines } from "./bus_data.mjs";
import { Track } from "./charts.mjs";
import { mount, useShell } from "./frame.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/bus.tsx
function Realtime({ region }) {
	return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [
			/* @__PURE__ */ a("div", {
				class: "hd",
				children: [/* @__PURE__ */ a("h2", { children: region.label }), /* @__PURE__ */ a("b", { children: "실시간" })]
			}),
			/* @__PURE__ */ a("ul", {
				class: "rows",
				children: feedLines(region).map((line) => /* @__PURE__ */ a("li", { children: [/* @__PURE__ */ a("b", {
					class: line.tone,
					children: line.text
				}), line.note ? /* @__PURE__ */ a("span", {
					class: "sub",
					children: line.note
				}) : null] }, line.text))
			}),
			/* @__PURE__ */ a("div", {
				class: "meters limit",
				children: callRows(region).map((row) => /* @__PURE__ */ a("div", {
					class: "meter",
					children: [
						/* @__PURE__ */ a("span", { children: row.name }),
						/* @__PURE__ */ a(Track, {
							share: row.share,
							color: row.level === "bad" ? "#b3261e" : void 0
						}),
						/* @__PURE__ */ a("span", {
							class: row.level === "bad" ? "bad" : "",
							children: row.text
						})
					]
				}, row.name))
			}),
			region.arrivals && region.samples ? /* @__PURE__ */ a("p", {
				class: "note",
				children: "도착 둘은 같은 한도를 나눠 씀"
			}) : null,
			routesText(region) ? /* @__PURE__ */ a("p", {
				class: "note",
				children: routesText(region)
			}) : null
		]
	});
}
function BusPage() {
	const shell = useShell();
	const [body, setBody] = d(null);
	const [error, setError] = d(null);
	A(() => {
		const load = () => api("/bus").then((fresh) => {
			setBody(fresh);
			setError(null);
		}, (cause) => {
			if (!shell.failed(cause)) setError(errorText(cause));
		});
		load();
		const timer = setInterval(() => {
			if (!document.hidden) load();
		}, 3e4);
		return () => clearInterval(timer);
	}, []);
	const regions = body?.regions ?? [];
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("div", {
			class: "title",
			children: [/* @__PURE__ */ a("h1", { children: "버스" }), /* @__PURE__ */ a("span", {
				class: "sub",
				children: body ? `${body.checkedAt.slice(11, 19)} 확인, 30초마다` : "불러오는 중"
			})]
		}),
		error ? /* @__PURE__ */ a("p", {
			class: "paper bad",
			role: "alert",
			children: error
		}) : null,
		body ? /* @__PURE__ */ a("div", {
			class: "duo",
			children: [/* @__PURE__ */ a("div", {
				class: "col",
				children: regions.filter((region) => region.kind === "realtime").map((region) => /* @__PURE__ */ a(Realtime, { region }, region.key))
			}), /* @__PURE__ */ a("div", {
				class: "col",
				children: [regions.filter((region) => region.kind === "timetable").map((region) => /* @__PURE__ */ a("section", {
					class: "paper",
					children: [/* @__PURE__ */ a("div", {
						class: "hd",
						children: [/* @__PURE__ */ a("h2", { children: region.label }), /* @__PURE__ */ a("b", { children: "시간표만" })]
					}), /* @__PURE__ */ a("p", {
						style: { paddingTop: 8 },
						children: "길찾기에 시간표로 나와요. 실시간 위치와 도착은 부르지 않아요."
					})]
				}, region.key)), /* @__PURE__ */ a("section", {
					class: "paper",
					children: [/* @__PURE__ */ a("h2", { children: "운행 기록 모으기" }), /* @__PURE__ */ a("ul", {
						class: "rows",
						children: sampleLines(regions).map((line) => /* @__PURE__ */ a("li", { children: [/* @__PURE__ */ a("b", { children: line.label }), /* @__PURE__ */ a("span", {
							class: "sub",
							children: [line.learning ? /* @__PURE__ */ a("a", {
								href: "/admin/learning?tab=bus",
								children: "학습의 버스에서 보기"
							}) : line.text, line.state ? /* @__PURE__ */ a("span", {
								class: line.state.tone,
								children: [", ", line.state.text.trim()]
							}) : null]
						})] }, line.key))
					})]
				})]
			})]
		}) : null
	] });
}
mount("bus", /* @__PURE__ */ a(BusPage, {}));
