import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { api, errorText } from "./api.mjs";
import { Track } from "./charts.mjs";
import { mount, useShell } from "./frame.mjs";
import { cacheRow, callLines, duration, serviceLine, sinceNote } from "./status_data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/status.tsx
var BAR_COLORS = {
	bad: "#b3261e",
	mid: "#ef7c1c"
};
var TONES = {
	good: "sub",
	mid: "warn",
	bad: "bad"
};
function StatusPage() {
	const shell = useShell();
	const [body, setBody] = d(null);
	const [error, setError] = d(null);
	async function load() {
		try {
			const fresh = await api("/status");
			setBody(fresh);
			setError(null);
			shell.count("problems", fresh.problems.length);
		} catch (cause) {
			if (!shell.failed(cause)) setError(errorText(cause));
		}
	}
	A(() => {
		load();
		const timer = setInterval(() => {
			if (!document.hidden) load();
		}, 3e4);
		return () => clearInterval(timer);
	}, []);
	const problems = body?.problems ?? [];
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("div", {
			class: "title",
			children: [/* @__PURE__ */ a("h1", { children: "서버 상태" }), /* @__PURE__ */ a("div", {
				class: "acts",
				style: {
					padding: 0,
					alignItems: "center"
				},
				children: [/* @__PURE__ */ a("span", {
					class: "sub",
					children: body ? `${body.checkedAt.slice(11, 19)} 확인, 30초마다. 켠 지 ${duration(body.uptimeSeconds)}` : "불러오는 중"
				}), /* @__PURE__ */ a("button", {
					class: "soft",
					type: "button",
					onClick: load,
					children: "다시 보기"
				})]
			})]
		}),
		error ? /* @__PURE__ */ a("p", {
			class: "paper bad",
			role: "alert",
			children: error
		}) : null,
		body ? /* @__PURE__ */ a("div", {
			class: "two stat",
			children: [/* @__PURE__ */ a("div", {
				class: "col",
				children: [/* @__PURE__ */ a("section", {
					class: "paper",
					children: [/* @__PURE__ */ a("h2", { children: problems.length ? `서버 문제 ${problems.length}건` : "서버 문제 없음" }), problems.length ? /* @__PURE__ */ a("ul", {
						class: "rows",
						children: problems.map((problem) => /* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("b", {
							class: "bad",
							children: problem.text
						}) }, problem.key))
					}) : null]
				}), /* @__PURE__ */ a("section", {
					class: "paper last",
					children: [/* @__PURE__ */ a("h2", { children: "캐시" }), /* @__PURE__ */ a("table", {
						style: { marginTop: 8 },
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: { width: "48%" },
								children: "이름"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "담긴 수"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "받은 지"
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: body.caches.map(cacheRow).map(([label, entries, age]) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "row",
								children: label
							}),
							/* @__PURE__ */ a("td", { children: entries }),
							/* @__PURE__ */ a("td", { children: age })
						] })) })]
					})]
				})]
			}), /* @__PURE__ */ a("div", {
				class: "col",
				children: [/* @__PURE__ */ a("section", {
					class: "paper",
					children: [
						/* @__PURE__ */ a("div", {
							class: "hd",
							children: [/* @__PURE__ */ a("h2", { children: "바깥 API 하루 한도" }), /* @__PURE__ */ a("span", {
								class: "sub",
								children: "많이 쓴 차례, 0시에 다시 셈"
							})]
						}),
						/* @__PURE__ */ a("div", {
							class: "meters limit",
							children: callLines(body.calls).map((line) => /* @__PURE__ */ a("div", {
								class: "meter",
								children: [
									/* @__PURE__ */ a("span", { children: [line.label, line.note ? /* @__PURE__ */ a("small", {
										class: "sub block",
										children: line.note
									}) : null] }),
									/* @__PURE__ */ a(Track, {
										share: line.share ?? 0,
										color: BAR_COLORS[line.level]
									}),
									/* @__PURE__ */ a("span", {
										class: line.level === "bad" ? "bad" : "",
										children: line.count
									})
								]
							}, line.key))
						}),
						/* @__PURE__ */ a("p", {
							class: "note",
							children: "서울시 API는 키마다, 경기 버스 API는 위치와 도착마다 한도가 있어요. 열차 위치 피드는 지하철 호출 안에서 따로 정한 예산이에요."
						})
					]
				}), body.services?.length ? /* @__PURE__ */ a("section", {
					class: "paper",
					children: [
						/* @__PURE__ */ a("h2", { children: "다른 바깥 API" }),
						/* @__PURE__ */ a("div", {
							class: "wide",
							children: /* @__PURE__ */ a("table", {
								class: "cards apis",
								style: { minWidth: 560 },
								children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
									/* @__PURE__ */ a("th", {
										scope: "col",
										style: { width: "30%" },
										children: "이름"
									}),
									/* @__PURE__ */ a("th", {
										scope: "col",
										style: { width: "14%" },
										children: "호출"
									}),
									/* @__PURE__ */ a("th", {
										scope: "col",
										style: { width: "12%" },
										children: "실패"
									}),
									/* @__PURE__ */ a("th", {
										scope: "col",
										style: { width: "16%" },
										children: "마지막 성공"
									}),
									/* @__PURE__ */ a("th", {
										scope: "col",
										class: "l",
										style: { width: "28%" },
										children: "마지막 실패"
									})
								] }) }), /* @__PURE__ */ a("tbody", { children: body.services.map(serviceLine).map((line) => /* @__PURE__ */ a("tr", {
									title: line.state,
									children: [
										/* @__PURE__ */ a("th", {
											scope: "row",
											children: line.label
										}),
										/* @__PURE__ */ a("td", { children: line.calls }),
										/* @__PURE__ */ a("td", {
											class: line.failures === "0" ? "" : "bad",
											children: line.failures
										}),
										/* @__PURE__ */ a("td", { children: line.success }),
										/* @__PURE__ */ a("td", {
											class: `l ${TONES[line.tone] ?? "sub"}`,
											children: line.failure
										})
									]
								})) })]
							})
						}),
						/* @__PURE__ */ a("p", {
							class: "note",
							children: ["호출과 실패는 오늘(한국 날짜) 수예요. ", sinceNote(body)]
						})
					]
				}) : null]
			})]
		}) : null
	] });
}
mount("status", /* @__PURE__ */ a(StatusPage, {}));
