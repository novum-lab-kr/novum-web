import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Loaded, Pager, Sheet, Shell, StatusTag, go, mount, useApi, useSave } from "./parts.mjs";
import { HideSheet } from "./event_parts.mjs";
import { api } from "./api.mjs";
import { CATEGORY_LABEL, PERIOD_LABEL, STATE_LABEL, kstToday, pages, period, periodStatus, shown, sourceLabel } from "./data.mjs";
import { CATEGORIES, EVENT_SOURCES } from "./contract.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/events.tsx
var STATES = [
	"public",
	"hidden",
	"pending"
];
var EMPTY = {
	state: "",
	category: "",
	source: "",
	search: "",
	from: "",
	to: "",
	includeEnded: false
};
var pickOf = (list, value) => list.find((item) => item === value) ?? "";
function Filters({ filter, onChange }) {
	return /* @__PURE__ */ a("div", {
		class: "filters",
		children: [
			/* @__PURE__ */ a("label", {
				class: "field",
				children: [/* @__PURE__ */ a("span", { children: "상태" }), /* @__PURE__ */ a("select", {
					value: filter.state,
					onChange: (event) => onChange({
						...filter,
						state: pickOf(STATES, event.currentTarget.value)
					}),
					children: [/* @__PURE__ */ a("option", {
						value: "",
						children: "전체"
					}), STATES.map((state) => /* @__PURE__ */ a("option", {
						value: state,
						children: STATE_LABEL[state]
					}))]
				})]
			}),
			/* @__PURE__ */ a("label", {
				class: "field",
				children: [/* @__PURE__ */ a("span", { children: "종류" }), /* @__PURE__ */ a("select", {
					value: filter.category,
					onChange: (event) => onChange({
						...filter,
						category: pickOf(CATEGORIES, event.currentTarget.value)
					}),
					children: [/* @__PURE__ */ a("option", {
						value: "",
						children: "전체"
					}), CATEGORIES.map((category) => /* @__PURE__ */ a("option", {
						value: category,
						children: CATEGORY_LABEL[category]
					}))]
				})]
			}),
			/* @__PURE__ */ a("label", {
				class: "field",
				children: [/* @__PURE__ */ a("span", { children: "출처" }), /* @__PURE__ */ a("select", {
					value: filter.source,
					onChange: (event) => onChange({
						...filter,
						source: pickOf(EVENT_SOURCES, event.currentTarget.value)
					}),
					children: [/* @__PURE__ */ a("option", {
						value: "",
						children: "전체"
					}), EVENT_SOURCES.map((source) => /* @__PURE__ */ a("option", {
						value: source,
						children: sourceLabel(source)
					}))]
				})]
			}),
			/* @__PURE__ */ a("fieldset", { children: [
				/* @__PURE__ */ a("legend", { children: "기간" }),
				/* @__PURE__ */ a("input", {
					type: "date",
					"aria-label": "기간 시작",
					value: filter.from,
					onInput: (event) => onChange({
						...filter,
						from: event.currentTarget.value
					})
				}),
				" ~",
				/* @__PURE__ */ a("input", {
					type: "date",
					"aria-label": "기간 끝",
					value: filter.to,
					onInput: (event) => onChange({
						...filter,
						to: event.currentTarget.value
					})
				}),
				/* @__PURE__ */ a("label", {
					class: "check",
					children: [/* @__PURE__ */ a("input", {
						type: "checkbox",
						checked: filter.includeEnded,
						onChange: () => onChange({
							...filter,
							includeEnded: !filter.includeEnded
						})
					}), "끝난 행사도"]
				})
			] })
		]
	});
}
function PeriodTag({ start, end }) {
	const status = periodStatus(start, end, kstToday());
	return /* @__PURE__ */ a("span", {
		class: `tag period ${status}`,
		children: PERIOD_LABEL[status]
	});
}
function EventsPage() {
	const [filter, setFilter] = d(EMPTY);
	const [typed, setTyped] = d("");
	const [page, setPage] = d(1);
	A(() => {
		const timer = setTimeout(() => {
			if (typed.trim() !== filter.search) {
				setFilter({
					...filter,
					search: typed.trim()
				});
				setPage(1);
			}
		}, 300);
		return () => clearTimeout(timer);
	}, [typed]);
	const { load, reload } = useApi(() => api.events({
		...filter,
		page
	}), [JSON.stringify(filter), page]);
	A(() => {
		if (load.phase !== "ready" || page === 1) return;
		const last = Math.max(1, pages(load.data.total, load.data.pageSize));
		if (page > last) setPage(last);
	}, [load]);
	const { run, busy, bar, toast } = useSave();
	const [sheet, setSheet] = d(false);
	const [hiding, setHiding] = d(null);
	const change = (next) => {
		setFilter(next);
		setPage(1);
	};
	const clear = () => {
		setTyped("");
		change(EMPTY);
	};
	const filtered = JSON.stringify(filter) !== JSON.stringify(EMPTY);
	const clearAction = filtered ? /* @__PURE__ */ a("button", {
		class: "btn quiet",
		type: "button",
		onClick: clear,
		children: "거르기 지우기"
	}) : void 0;
	return /* @__PURE__ */ a(Shell, {
		active: "events",
		title: "전체 행사",
		children: [
			bar,
			/* @__PURE__ */ a("h1", { children: "전체 행사" }),
			/* @__PURE__ */ a("div", {
				class: "toolbar",
				children: [/* @__PURE__ */ a("input", {
					type: "search",
					class: "grow",
					placeholder: "이름으로 찾기",
					"aria-label": "이름으로 찾기",
					value: typed,
					onInput: (event) => setTyped(event.currentTarget.value)
				}), /* @__PURE__ */ a("button", {
					class: "btn quiet phone-only",
					type: "button",
					onClick: () => setSheet(true),
					children: ["거르기", filtered ? " ·" : ""]
				})]
			}),
			/* @__PURE__ */ a("div", {
				class: "box wide-only",
				children: /* @__PURE__ */ a(Filters, {
					filter,
					onChange: change
				})
			}),
			/* @__PURE__ */ a(Loaded, {
				load,
				retry: () => reload(),
				children: (data) => /* @__PURE__ */ a(M, { children: !data.items.length ? /* @__PURE__ */ a(Empty, {
					text: "조건에 맞는 행사가 없어요",
					action: clearAction
				}) : /* @__PURE__ */ a("div", {
					class: "box",
					children: [/* @__PURE__ */ a("table", {
						class: "list stack",
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", { children: "상태" }),
							/* @__PURE__ */ a("th", { children: "이름" }),
							/* @__PURE__ */ a("th", { children: "기간" }),
							/* @__PURE__ */ a("th", {
								class: "wide-cell",
								children: "장소"
							}),
							/* @__PURE__ */ a("th", {
								class: "wide-cell",
								children: "종류"
							}),
							/* @__PURE__ */ a("th", {
								class: "wide-cell",
								children: "출처"
							}),
							/* @__PURE__ */ a("th", {
								class: "act-col",
								children: /* @__PURE__ */ a("span", {
									class: "sr",
									children: "처리"
								})
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: data.items.map((row) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a(StatusTag, { status: row.state }) }),
							/* @__PURE__ */ a("td", {
								class: "name",
								children: /* @__PURE__ */ a("a", {
									href: go("./review.html", { id: row.id }),
									children: row.title
								})
							}),
							/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a("span", {
								class: "period-cell",
								children: [period(row.startDate, row.endDate), /* @__PURE__ */ a(PeriodTag, {
									start: row.startDate,
									end: row.endDate
								})]
							}) }),
							/* @__PURE__ */ a("td", {
								class: "wide-cell ellipsis",
								children: shown(row.place)
							}),
							/* @__PURE__ */ a("td", {
								class: "wide-cell",
								children: CATEGORY_LABEL[row.category]
							}),
							/* @__PURE__ */ a("td", {
								class: "wide-cell",
								children: sourceLabel(row.source)
							}),
							/* @__PURE__ */ a("td", {
								class: "act-col",
								children: row.state === "hidden" ? /* @__PURE__ */ a("button", {
									class: "btn quiet small",
									type: "button",
									disabled: busy,
									onClick: () => run(() => api.publish(row.id), `다시 공개했어요 — ${row.title}`, () => reload(true)),
									children: "다시 공개"
								}) : /* @__PURE__ */ a("button", {
									class: "btn quiet small",
									type: "button",
									onClick: () => setHiding(row),
									children: "숨기기"
								})
							})
						] })) })]
					}), /* @__PURE__ */ a(Pager, {
						page: data.page,
						pages: pages(data.total, data.pageSize),
						total: data.total,
						onPage: setPage
					})]
				}) })
			}),
			sheet ? /* @__PURE__ */ a(Sheet, {
				title: "거르기",
				onClose: () => setSheet(false),
				children: [/* @__PURE__ */ a(Filters, {
					filter,
					onChange: change
				}), /* @__PURE__ */ a("div", {
					class: "sheet-foot",
					children: [/* @__PURE__ */ a("button", {
						class: "btn quiet",
						type: "button",
						onClick: clear,
						children: "지우기"
					}), /* @__PURE__ */ a("button", {
						class: "btn primary",
						type: "button",
						onClick: () => setSheet(false),
						children: load.phase === "ready" ? `${load.data.total}건 보기` : "보기"
					})]
				})]
			}) : null,
			hiding ? /* @__PURE__ */ a(HideSheet, {
				row: hiding,
				busy,
				onClose: () => setHiding(null),
				onHide: async (reason, note) => {
					const row = hiding;
					setHiding(null);
					await run(() => api.hide(row.id, reason, note), `숨겼어요 — ${row.title}`, () => reload(true));
				}
			}) : null,
			toast
		]
	});
}
mount(/* @__PURE__ */ a(EventsPage, {}));
