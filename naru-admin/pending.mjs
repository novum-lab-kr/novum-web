import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Loaded, Pager, Shell, go, mount, useApi, useSave } from "./parts.mjs";
import { HideSheet } from "./event_parts.mjs";
import { api } from "./api.mjs";
import { REASON_LABEL, kstTime, nextCardIndex, pages, period, quickPublish, shown, sourceLabel } from "./data.mjs";
import { REVIEW_REASONS } from "./contract.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/pending.tsx
var reasonParam = new URLSearchParams(location.search).get("reason");
var startReason = REVIEW_REASONS.find((reason) => reason === reasonParam) ?? null;
var Reasons = ({ row }) => /* @__PURE__ */ a(M, { children: row.reasons.map((reason) => /* @__PURE__ */ a("span", {
	class: "tag pending",
	children: REASON_LABEL[reason]
})) });
var queued = (row) => row.queuedAt ? kstTime(row.queuedAt).split(" ")[0] ?? "" : "—";
function PendingPage() {
	const [reason, setReason] = d(startReason);
	const [page, setPage] = d(1);
	const { load, reload } = useApi(() => api.review(reason, page), [reason, page]);
	const { run, busy, bar, toast } = useSave();
	const [card, setCard] = d(0);
	const [hiding, setHiding] = d(null);
	const [allTotal, setAllTotal] = d(null);
	A(() => {
		if (load.phase === "ready" && reason === null) setAllTotal(load.data.total);
	}, [load]);
	A(() => {
		if (load.phase !== "ready" || page === 1) return;
		const last = Math.max(1, pages(load.data.total, load.data.pageSize));
		if (page > last) setPage(last);
	}, [load]);
	const pick = (next) => {
		setReason(next);
		setPage(1);
		setCard(0);
	};
	const after = (shownCount) => {
		setCard(nextCardIndex(card, shownCount - 1));
		reload(true);
	};
	const publish = async (row, shownCount) => {
		await run(() => api.publish(row.id), `공개했어요 — ${row.title}`, () => after(shownCount));
	};
	return /* @__PURE__ */ a(Shell, {
		active: "pending",
		title: "확인 대기",
		children: [
			bar,
			/* @__PURE__ */ a(Loaded, {
				load,
				retry: () => reload(),
				children: (data) => {
					const sum = REVIEW_REASONS.reduce((total, item) => total + data.counts[item], 0);
					if (reason === null && !data.total) return /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("h1", { children: "확인 대기" }), /* @__PURE__ */ a(Empty, {
						text: "오늘 확인할 행사가 없어요",
						action: /* @__PURE__ */ a("a", {
							class: "btn quiet",
							href: go("./events.html"),
							children: "전체 행사 보기"
						})
					})] });
					const items = data.items;
					const at = Math.min(card, items.length - 1);
					const cardRow = items[at];
					return /* @__PURE__ */ a(M, { children: [
						/* @__PURE__ */ a("h1", { children: ["확인 대기 ", allTotal != null ? /* @__PURE__ */ a("span", {
							class: "muted",
							children: [allTotal, "건"]
						}) : null] }),
						/* @__PURE__ */ a("div", {
							class: "tabs",
							role: "tablist",
							"aria-label": "사유",
							children: [/* @__PURE__ */ a("button", {
								role: "tab",
								type: "button",
								"aria-selected": reason === null,
								onClick: () => pick(null),
								children: ["전체", allTotal != null ? ` ${allTotal}` : ""]
							}), REVIEW_REASONS.map((item) => /* @__PURE__ */ a("button", {
								role: "tab",
								type: "button",
								"aria-selected": reason === item,
								onClick: () => pick(item),
								children: [
									REASON_LABEL[item],
									" ",
									data.counts[item]
								]
							}))]
						}),
						sum > (allTotal ?? sum) ? /* @__PURE__ */ a("p", {
							class: "muted small",
							children: "한 행사에 사유가 둘 이상이면 사유마다 셉니다."
						}) : null,
						!items.length ? /* @__PURE__ */ a(Empty, { text: "이 사유로 확인할 행사가 없어요" }) : /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("div", {
							class: "box wide-only",
							children: [/* @__PURE__ */ a("table", {
								class: "list",
								children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
									/* @__PURE__ */ a("th", { children: "사유" }),
									/* @__PURE__ */ a("th", { children: "이름" }),
									/* @__PURE__ */ a("th", { children: "기간" }),
									/* @__PURE__ */ a("th", { children: "장소" }),
									/* @__PURE__ */ a("th", { children: "출처" }),
									/* @__PURE__ */ a("th", { children: "들어온 날" }),
									/* @__PURE__ */ a("th", {
										class: "act-col",
										children: /* @__PURE__ */ a("span", {
											class: "sr",
											children: "처리"
										})
									})
								] }) }), /* @__PURE__ */ a("tbody", { children: items.map((row) => /* @__PURE__ */ a("tr", { children: [
									/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a(Reasons, { row }) }),
									/* @__PURE__ */ a("td", {
										class: "name",
										children: /* @__PURE__ */ a("a", {
											href: go("./review.html", { id: row.id }),
											children: row.title
										})
									}),
									/* @__PURE__ */ a("td", { children: period(row.startDate, row.endDate) }),
									/* @__PURE__ */ a("td", {
										class: "ellipsis",
										children: shown(row.place)
									}),
									/* @__PURE__ */ a("td", { children: sourceLabel(row.source) }),
									/* @__PURE__ */ a("td", { children: queued(row) }),
									/* @__PURE__ */ a("td", {
										class: "act-col",
										children: [quickPublish(row) ? /* @__PURE__ */ a("button", {
											class: "btn primary small",
											type: "button",
											disabled: busy,
											onClick: () => publish(row, items.length),
											children: "공개"
										}) : /* @__PURE__ */ a("a", {
											class: "btn quiet small",
											href: go("./review.html", { id: row.id }),
											children: "검토"
										}), /* @__PURE__ */ a("button", {
											class: "btn quiet small",
											type: "button",
											onClick: () => setHiding(row),
											children: "숨기기"
										})]
									})
								] })) })]
							}), /* @__PURE__ */ a(Pager, {
								page: data.page,
								pages: pages(data.total, data.pageSize),
								total: data.total,
								onPage: (next) => {
									setPage(next);
									setCard(0);
								}
							})]
						}), cardRow ? /* @__PURE__ */ a("div", {
							class: "phone-only one-card",
							children: [
								/* @__PURE__ */ a("p", {
									class: "muted",
									children: [
										(data.page - 1) * data.pageSize + at + 1,
										"/",
										data.total
									]
								}),
								/* @__PURE__ */ a("a", {
									class: "box event-card",
									href: go("./review.html", { id: cardRow.id }),
									children: [
										/* @__PURE__ */ a("div", {
											class: "card-photo",
											children: cardRow.hasImage ? "사진 있음" : "사진 없음"
										}),
										/* @__PURE__ */ a("span", {
											class: "tags",
											children: /* @__PURE__ */ a(Reasons, { row: cardRow })
										}),
										/* @__PURE__ */ a("h2", { children: cardRow.title }),
										/* @__PURE__ */ a("p", { children: [
											period(cardRow.startDate, cardRow.endDate),
											" · ",
											shown(cardRow.place)
										] }),
										/* @__PURE__ */ a("p", {
											class: "muted",
											children: [
												sourceLabel(cardRow.source),
												" · ",
												queued(cardRow),
												" 들어옴"
											]
										})
									]
								}),
								/* @__PURE__ */ a("div", {
									class: "card-nav",
									children: [/* @__PURE__ */ a("button", {
										class: "btn quiet small",
										type: "button",
										disabled: at <= 0 && data.page <= 1,
										onClick: () => at > 0 ? setCard(at - 1) : (setPage(data.page - 1), setCard(data.pageSize - 1)),
										children: "이전"
									}), /* @__PURE__ */ a("button", {
										class: "btn quiet small",
										type: "button",
										disabled: at >= items.length - 1 && data.page >= pages(data.total, data.pageSize),
										onClick: () => at < items.length - 1 ? setCard(at + 1) : (setPage(data.page + 1), setCard(0)),
										children: "다음"
									})]
								}),
								/* @__PURE__ */ a("div", {
									class: "sticky-cta",
									children: [/* @__PURE__ */ a("button", {
										class: "btn quiet",
										type: "button",
										onClick: () => setHiding(cardRow),
										children: "숨기기"
									}), quickPublish(cardRow) ? /* @__PURE__ */ a("button", {
										class: "btn primary",
										type: "button",
										disabled: busy,
										onClick: () => publish(cardRow, items.length),
										children: "공개"
									}) : /* @__PURE__ */ a("a", {
										class: "btn primary",
										href: go("./review.html", { id: cardRow.id }),
										children: "검토하기"
									})]
								})
							]
						}) : null] }),
						hiding ? /* @__PURE__ */ a(HideSheet, {
							row: hiding,
							busy,
							onClose: () => setHiding(null),
							onHide: async (hideReason, note) => {
								const row = hiding;
								setHiding(null);
								await run(() => api.hide(row.id, hideReason, note), `숨겼어요 — ${row.title}`, () => after(items.length));
							}
						}) : null
					] });
				}
			}),
			toast
		]
	});
}
mount(/* @__PURE__ */ a(PendingPage, {}));
