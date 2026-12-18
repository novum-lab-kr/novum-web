import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Icon, Loaded, PeriodTabs, Shell, mount, useApi } from "./parts.mjs";
import { api } from "./api.mjs";
import { Bars, ChartCard, Donut, Legend } from "./charts.mjs";
import { RUN_STATUS_LABEL, changeLine, kstTime, monthDay, num, sourceLabel } from "./data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/collect.tsx
var BAD = ["partial", "failed"];
var sourceStatus = (status) => RUN_STATUS_LABEL[status] ?? status;
function statusClass(status) {
	if (BAD.includes(status)) return "bad";
	return status === "success" ? "ok" : void 0;
}
var STATUS_TONE = {
	success: "c3",
	partial: "c4",
	failed: "c2",
	running: "c1"
};
function CollectCharts({ runs, apiCalls }) {
	const oldFirst = [...runs].reverse();
	const runLabels = oldFirst.map((run) => kstTime(run.startedAt).split(" ")[0] ?? "");
	const changeSeries = [
		{
			name: "새로",
			tone: "c1",
			values: oldFirst.map((run) => run.changes?.new ?? null)
		},
		{
			name: "바뀜",
			tone: "c4",
			values: oldFirst.map((run) => run.changes?.changed ?? null)
		},
		{
			name: "사라짐",
			tone: "c2",
			values: oldFirst.map((run) => run.changes ? run.changes.goneEnded + run.changes.goneOther : null)
		}
	];
	const statuses = Object.keys(STATUS_TONE).map((status) => ({
		label: RUN_STATUS_LABEL[status],
		value: runs.filter((run) => run.status === status).length,
		tone: STATUS_TONE[status]
	})).filter((part) => part.value > 0);
	const callSeries = [{
		name: "부름",
		tone: "c1",
		values: apiCalls.map((day) => day.sources.reduce((sum, source) => sum + source.calls, 0))
	}];
	return /* @__PURE__ */ a("div", {
		class: "charts",
		children: [
			/* @__PURE__ */ a(ChartCard, {
				title: "차례별 변화",
				note: "빈칸은 서버가 세기 시작하기 전 수집이에요.",
				children: [/* @__PURE__ */ a(Bars, {
					labels: runLabels,
					series: changeSeries,
					label: "수집 차례별 새로 · 바뀜 · 사라짐"
				}), /* @__PURE__ */ a(Legend, { items: [...changeSeries.map((item) => ({
					label: item.name,
					tone: item.tone
				})), {
					label: "셈 전",
					tone: "not-yet"
				}] })]
			}),
			/* @__PURE__ */ a(ChartCard, {
				title: "수집 상태",
				children: /* @__PURE__ */ a("div", {
					class: "donut-row",
					children: [/* @__PURE__ */ a(Donut, {
						parts: statuses,
						center: `${num(runs.length)}번`,
						sub: "돌린 차례",
						label: `수집 ${runs.length}번 상태별`
					}), /* @__PURE__ */ a(Legend, { items: statuses.map((part) => ({
						label: part.label,
						value: num(part.value),
						tone: part.tone
					})) })]
				})
			}),
			apiCalls.length ? /* @__PURE__ */ a(ChartCard, {
				title: "날짜별 API 사용",
				note: "모든 출처를 더한 부름 수 · 출처별은 아래 표에 있어요.",
				children: /* @__PURE__ */ a(Bars, {
					labels: apiCalls.map((day) => monthDay(day.day)),
					series: callSeries,
					label: "날짜별 API 부름 수(모든 출처 합계)"
				})
			}) : null
		]
	});
}
function CollectPage() {
	const [days, setDays] = d(7);
	const { load, reload } = useApi(() => api.collect(days), [days]);
	const [open, setOpen] = d(null);
	return /* @__PURE__ */ a(Shell, {
		active: "collect",
		title: "수집 현황",
		children: [/* @__PURE__ */ a("div", {
			class: "title-row",
			children: [/* @__PURE__ */ a("h1", { children: "수집 현황" }), /* @__PURE__ */ a(PeriodTabs, {
				days,
				onDays: setDays
			})]
		}), /* @__PURE__ */ a(Loaded, {
			load,
			retry: () => reload(),
			children: (data) => {
				const { runs, apiCalls: calls } = data;
				if (!runs.length) return /* @__PURE__ */ a(Empty, { text: "수집 기록이 없어요" });
				const apiCalls = [...calls].sort((left, right) => right.day.localeCompare(left.day));
				const latest = apiCalls[0];
				return /* @__PURE__ */ a(M, { children: [
					/* @__PURE__ */ a(CollectCharts, { ...data }),
					/* @__PURE__ */ a("section", {
						class: "box",
						children: [
							/* @__PURE__ */ a("h2", { children: "돌린 차례" }),
							/* @__PURE__ */ a("div", {
								class: "day-list",
								children: runs.map((run) => /* @__PURE__ */ a("div", {
									class: "day",
									children: [/* @__PURE__ */ a("button", {
										class: "day-head",
										type: "button",
										"aria-expanded": open === run.id,
										onClick: () => setOpen(open === run.id ? null : run.id),
										children: [
											/* @__PURE__ */ a("b", { children: kstTime(run.startedAt) }),
											/* @__PURE__ */ a("span", {
												class: statusClass(run.status),
												children: RUN_STATUS_LABEL[run.status]
											}),
											/* @__PURE__ */ a("span", { children: ["행사 ", num(run.events)] }),
											/* @__PURE__ */ a("span", {
												class: "muted",
												children: changeLine(run.changes)
											}),
											/* @__PURE__ */ a("span", { class: "sp" }),
											/* @__PURE__ */ a("span", {
												"aria-hidden": "true",
												children: open === run.id ? "▾" : "▸"
											})
										]
									}), open === run.id ? /* @__PURE__ */ a("ul", {
										class: "sources",
										children: [run.sources.map((source) => /* @__PURE__ */ a("li", {
											class: source.errorCode ? "bad" : void 0,
											children: [
												/* @__PURE__ */ a("b", { children: sourceLabel(source.source) }),
												" 받음 ",
												num(source.fetched),
												" · 부름 ",
												num(source.calls),
												" ",
												source.errorCode ? /* @__PURE__ */ a("span", {
													class: "bad",
													children: [
														/* @__PURE__ */ a(Icon, {
															name: "error",
															small: true
														}),
														"실패 · ",
														source.errorCode
													]
												}) : /* @__PURE__ */ a("span", {
													class: "muted",
													children: sourceStatus(source.status)
												})
											]
										})), run.details.map((detail) => /* @__PURE__ */ a("li", {
											class: detail.failed ? "bad" : void 0,
											children: [
												/* @__PURE__ */ a("b", { children: [sourceLabel(detail.source), " 상세"] }),
												" 부름 ",
												num(detail.calls),
												" · 실패 ",
												num(detail.failed),
												detail.stoppedBy ? ` · 멈춤 ${detail.stoppedBy}` : ""
											]
										}))]
									}) : null]
								}))
							}),
							/* @__PURE__ */ a("p", {
								class: "muted small",
								children: "새로 · 바뀜 · 사라짐 수는 서버가 세기 시작한 뒤 수집부터 보여요."
							})
						]
					}),
					latest ? /* @__PURE__ */ a("section", {
						class: "box",
						children: [
							/* @__PURE__ */ a("h2", { children: ["API 사용량 · ", monthDay(latest.day)] }),
							/* @__PURE__ */ a("table", {
								class: "list",
								children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", { children: "출처" }), /* @__PURE__ */ a("th", {
									class: "n",
									children: "사용 / 한도"
								})] }) }), /* @__PURE__ */ a("tbody", { children: latest.sources.map((source) => /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("td", { children: sourceLabel(source.source) }), /* @__PURE__ */ a("td", {
									class: "n",
									children: [
										num(source.calls),
										" / ",
										source.dailyLimit == null ? "한도 모름" : num(source.dailyLimit)
									]
								})] })) })]
							}),
							apiCalls.length > 1 ? /* @__PURE__ */ a("details", { children: [/* @__PURE__ */ a("summary", {
								class: "muted small",
								children: [
									"지난 날짜 ",
									apiCalls.length - 1,
									"일"
								]
							}), /* @__PURE__ */ a("table", {
								class: "list",
								children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
									/* @__PURE__ */ a("th", { children: "날짜" }),
									/* @__PURE__ */ a("th", { children: "출처" }),
									/* @__PURE__ */ a("th", {
										class: "n",
										children: "사용"
									})
								] }) }), /* @__PURE__ */ a("tbody", { children: apiCalls.slice(1).flatMap((day) => day.sources.map((source) => /* @__PURE__ */ a("tr", { children: [
									/* @__PURE__ */ a("td", { children: monthDay(day.day) }),
									/* @__PURE__ */ a("td", { children: sourceLabel(source.source) }),
									/* @__PURE__ */ a("td", {
										class: "n",
										children: num(source.calls)
									})
								] }))) })]
							})] }) : null
						]
					}) : null
				] });
			}
		})]
	});
}
mount(/* @__PURE__ */ a(CollectPage, {}));
