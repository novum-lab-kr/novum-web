import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Loaded, Shell, StatusTag, go, mount, useApi, useSave } from "./parts.mjs";
import { CategorySheet, EventPreview, HideSheet } from "./event_parts.mjs";
import { api } from "./api.mjs";
import { CATEGORY_LABEL, HIDE_REASON_LABEL, REASON_LABEL, REASON_NOTE, changed, compareRows, imageLicense, kstTime, shown, sourceLabel, webUrl } from "./data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/review.tsx
var id = new URLSearchParams(location.search).get("id") ?? "";
async function fetchReview() {
	const event = await api.event(id);
	return {
		event,
		queue: waiting(event) ? await api.review(null, 1).then((data) => data.items, () => []) : []
	};
}
function waiting(event) {
	return event.reasons.length > 0;
}
function currentRows(event) {
	const detail = event.detail;
	return [
		["이름", event.title],
		["영문 이름", event.titleEn],
		["기간", `${event.startDate} ~ ${event.endDate}`],
		["장소", event.place],
		["주소", event.address],
		["지역", event.region],
		["종류", CATEGORY_LABEL[event.category]],
		["시간", detail?.playtime ?? null],
		["가격", detail?.price ?? null],
		["관람 나이", detail?.ageLimit ?? null],
		["주최", detail?.organizer ?? null],
		["주관", detail?.host ?? null],
		["연락처", detail?.phone ?? null]
	].map(([label, value]) => ({
		label,
		before: value,
		after: value
	}));
}
function Photos({ event }) {
	const [at, setAt] = d(0);
	const fallback = event.image ? [event.image] : [];
	const images = event.detail?.images.length ? event.detail.images : fallback;
	const image = images[Math.min(at, images.length - 1)];
	if (!image) return /* @__PURE__ */ a("p", {
		class: "muted",
		children: "쓸 수 있는 사진이 없어요"
	});
	const license = imageLicense(image);
	return /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("div", {
		class: "photo-pager",
		children: [
			/* @__PURE__ */ a("button", {
				class: "icon-btn",
				type: "button",
				"aria-label": "앞 사진",
				disabled: at <= 0,
				onClick: () => setAt(at - 1),
				children: "←"
			}),
			/* @__PURE__ */ a("img", {
				class: "photo-box",
				src: image.thumbnailUrl ?? image.url,
				alt: `사진 ${at + 1}`,
				referrerpolicy: "no-referrer"
			}),
			/* @__PURE__ */ a("button", {
				class: "icon-btn",
				type: "button",
				"aria-label": "다음 사진",
				disabled: at >= images.length - 1,
				onClick: () => setAt(at + 1),
				children: "→"
			})
		]
	}), /* @__PURE__ */ a("p", {
		class: "small",
		children: [/* @__PURE__ */ a("span", {
			class: "muted",
			children: [
				at + 1,
				"/",
				images.length,
				" · ",
				sourceLabel(image.source),
				" · "
			]
		}), /* @__PURE__ */ a("span", {
			class: license ? "muted" : "warn-text",
			children: license ?? "이용 조건 확인 필요"
		})]
	})] });
}
function ReviewPage() {
	const { load, reload } = useApi(fetchReview, []);
	const { run, busy, bar, toast } = useSave();
	const [sheet, setSheet] = d(null);
	return /* @__PURE__ */ a(Shell, {
		active: "pending",
		title: "행사 검토",
		children: [
			bar,
			/* @__PURE__ */ a(Loaded, {
				load,
				retry: () => reload(),
				skeleton: 8,
				notFound: /* @__PURE__ */ a(Empty, {
					text: "행사를 찾지 못했어요",
					action: /* @__PURE__ */ a("a", {
						class: "btn quiet",
						href: go("./pending.html"),
						children: "확인 대기로"
					})
				}),
				children: ({ event, queue }) => {
					const at = queue.findIndex((item) => item.id === event.id);
					const prev = at > 0 ? queue[at - 1] : void 0;
					const next = at >= 0 ? queue[at + 1] : void 0;
					const afterDecision = () => {
						if (at >= 0) setTimeout(() => {
							location.href = next ? go("./review.html", { id: next.id }) : go("./pending.html");
						}, 700);
						else reload(true);
					};
					const publish = () => run(() => api.publish(event.id), event.state === "hidden" ? "다시 공개했어요" : "공개했어요", afterDecision);
					const rows = compareRows(event);
					const homepage = webUrl(event.detail?.homepage);
					return /* @__PURE__ */ a(M, { children: [
						/* @__PURE__ */ a("div", {
							class: "crumb",
							children: [/* @__PURE__ */ a("a", {
								href: go(waiting(event) || at >= 0 ? "./pending.html" : "./events.html"),
								children: waiting(event) || at >= 0 ? "← 확인 대기" : "← 전체 행사"
							}), at >= 0 ? /* @__PURE__ */ a(M, { children: [
								/* @__PURE__ */ a("span", {
									class: "muted",
									children: [
										at + 1,
										"/",
										queue.length
									]
								}),
								/* @__PURE__ */ a("span", { class: "sp" }),
								prev ? /* @__PURE__ */ a("a", {
									class: "btn quiet small",
									href: go("./review.html", { id: prev.id }),
									children: "이전"
								}) : /* @__PURE__ */ a("button", {
									class: "btn quiet small",
									type: "button",
									disabled: true,
									children: "이전"
								}),
								next ? /* @__PURE__ */ a("a", {
									class: "btn quiet small",
									href: go("./review.html", { id: next.id }),
									children: "다음"
								}) : /* @__PURE__ */ a("button", {
									class: "btn quiet small",
									type: "button",
									disabled: true,
									children: "다음"
								})
							] }) : null]
						}),
						/* @__PURE__ */ a("h1", { children: [
							event.title,
							" ",
							/* @__PURE__ */ a(StatusTag, { status: event.state })
						] }),
						waiting(event) ? event.reasons.map((reason) => /* @__PURE__ */ a("p", {
							class: "reason-band",
							children: [
								/* @__PURE__ */ a("b", { children: REASON_LABEL[reason] }),
								" — ",
								REASON_NOTE[reason]
							]
						})) : null,
						event.state === "hidden" && event.hideReason ? /* @__PURE__ */ a("p", {
							class: "reason-band",
							children: [
								/* @__PURE__ */ a("b", { children: "숨긴 이유" }),
								" — ",
								HIDE_REASON_LABEL[event.hideReason],
								event.hideNote ? ` · ${event.hideNote}` : "",
								event.decidedAt ? ` · ${kstTime(event.decidedAt)}` : ""
							]
						}) : null,
						/* @__PURE__ */ a("div", {
							class: "review-grid",
							children: [/* @__PURE__ */ a("section", {
								class: "box",
								children: [
									/* @__PURE__ */ a("h2", { children: "수집 값" }),
									rows ? /* @__PURE__ */ a("table", {
										class: "compare",
										children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
											/* @__PURE__ */ a("th", { children: "칸" }),
											/* @__PURE__ */ a("th", { children: "지난 값" }),
											/* @__PURE__ */ a("th", { children: "지금 값" })
										] }) }), /* @__PURE__ */ a("tbody", { children: rows.map((row) => /* @__PURE__ */ a("tr", {
											class: changed(row) ? "changed" : void 0,
											children: [
												/* @__PURE__ */ a("th", {
													scope: "row",
													children: [row.label, changed(row) ? /* @__PURE__ */ a("span", {
														class: "sr",
														children: " (바뀜)"
													}) : null]
												}),
												/* @__PURE__ */ a("td", {
													"data-label": "지난 값",
													children: shown(row.before)
												}),
												/* @__PURE__ */ a("td", {
													"data-label": "지금 값",
													children: shown(row.after)
												})
											]
										})) })]
									}) : /* @__PURE__ */ a("table", {
										class: "compare",
										children: /* @__PURE__ */ a("tbody", { children: currentRows(event).map((row) => /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", {
											scope: "row",
											children: row.label
										}), /* @__PURE__ */ a("td", { children: shown(row.after) })] })) })
									}),
									/* @__PURE__ */ a("p", {
										class: "muted small",
										children: [
											"종류(지금): ",
											CATEGORY_LABEL[event.category],
											event.categoryOverridden ? " · 운영자가 고친 값" : "",
											" · 만든 때 ",
											kstTime(event.builtAt)
										]
									}),
									/* @__PURE__ */ a("h2", { children: "소개 글" }),
									/* @__PURE__ */ a("p", {
										class: "pre",
										children: event.detail?.overview ? event.detail.overview : /* @__PURE__ */ a("span", {
											class: "muted",
											children: "소개 글이 없어요"
										})
									})
								]
							}), /* @__PURE__ */ a("aside", {
								class: "side",
								children: [/* @__PURE__ */ a("section", {
									class: "box",
									children: [
										/* @__PURE__ */ a("h2", { children: "출처" }),
										/* @__PURE__ */ a("ul", {
											class: "plain",
											children: event.sources.map((source) => /* @__PURE__ */ a("li", { children: [
												sourceLabel(source.source),
												" ",
												/* @__PURE__ */ a("span", {
													class: "muted",
													children: ["· ", source.id]
												})
											] }))
										}),
										homepage ? /* @__PURE__ */ a("p", { children: /* @__PURE__ */ a("a", {
											href: homepage,
											target: "_blank",
											rel: "noopener noreferrer",
											children: "홈페이지 ↗"
										}) }) : null
									]
								}), /* @__PURE__ */ a("section", {
									class: "box",
									children: [/* @__PURE__ */ a("h2", { children: "사진" }), /* @__PURE__ */ a(Photos, { event })]
								})]
							})]
						}),
						/* @__PURE__ */ a("div", {
							class: "sticky-cta",
							children: [
								/* @__PURE__ */ a("button", {
									class: "btn quiet",
									type: "button",
									onClick: () => setSheet("preview"),
									children: "앱 미리보기"
								}),
								/* @__PURE__ */ a("button", {
									class: "btn quiet",
									type: "button",
									onClick: () => setSheet("category"),
									children: "종류 고치기"
								}),
								/* @__PURE__ */ a("span", { class: "sp" }),
								event.state !== "hidden" ? /* @__PURE__ */ a("button", {
									class: "btn quiet danger-text",
									type: "button",
									onClick: () => setSheet("hide"),
									children: "숨기기"
								}) : null,
								event.state !== "public" || waiting(event) ? /* @__PURE__ */ a("button", {
									class: "btn primary",
									type: "button",
									disabled: busy,
									onClick: publish,
									children: event.state === "hidden" ? "다시 공개" : "공개"
								}) : null
							]
						}),
						sheet === "category" ? /* @__PURE__ */ a(CategorySheet, {
							row: event,
							busy,
							onClose: () => setSheet(null),
							onSave: async (category) => {
								setSheet(null);
								await run(() => api.category(event.id, category), "종류를 고쳤어요", () => reload(true));
							}
						}) : null,
						sheet === "hide" ? /* @__PURE__ */ a(HideSheet, {
							row: event,
							busy,
							onClose: () => setSheet(null),
							onHide: async (reason, note) => {
								setSheet(null);
								await run(() => api.hide(event.id, reason, note), "숨겼어요", afterDecision);
							}
						}) : null,
						sheet === "preview" ? /* @__PURE__ */ a(EventPreview, {
							event,
							onClose: () => setSheet(null)
						}) : null
					] });
				}
			}),
			toast
		]
	});
}
mount(/* @__PURE__ */ a(ReviewPage, {}));
