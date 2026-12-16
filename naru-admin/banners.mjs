import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Icon, Loaded, Shell, go, mount, useApi, useSave } from "./parts.mjs";
import { api } from "./api.mjs";
import { kstToday, move, notShown, period } from "./data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/banners.tsx
var STATUS_LABEL = {
	live: "노출 중",
	scheduled: "예정",
	ended: "끝남"
};
async function fetchData() {
	const [list, spots] = await Promise.all([api.banners(), api.spots().catch(() => null)]);
	return {
		list,
		spotEnds: new Map((spots?.items ?? []).map((spot) => [spot.id, spot.endDate])),
		today: kstToday()
	};
}
function Row({ banner, why, index, count, busy, onMove }) {
	const title = banner.target?.title ?? banner.targetId;
	const thumb = banner.target?.image;
	return /* @__PURE__ */ a("li", {
		class: "banner-row",
		children: [
			onMove ? /* @__PURE__ */ a("span", {
				class: "order",
				children: index + 1
			}) : null,
			thumb ? /* @__PURE__ */ a("img", {
				class: "thumb",
				src: thumb.thumbnailUrl ?? thumb.url,
				alt: "",
				referrerpolicy: "no-referrer"
			}) : /* @__PURE__ */ a("span", {
				class: "thumb",
				"aria-hidden": "true",
				children: "—"
			}),
			/* @__PURE__ */ a("a", {
				class: "banner-main",
				href: go("./banner.html", { id: String(banner.id) }),
				children: [
					/* @__PURE__ */ a("b", {
						class: "ellipsis",
						children: title
					}),
					/* @__PURE__ */ a("span", {
						class: "muted ellipsis",
						children: [
							banner.targetKind === "season_spot" ? "계절 명소" : "행사",
							" · ",
							period(banner.startDate, banner.endDate),
							banner.takenDownAt ? " · 내림" : ""
						]
					}),
					why && banner.status !== "ended" ? /* @__PURE__ */ a("span", {
						class: "bad small",
						children: [
							/* @__PURE__ */ a(Icon, {
								name: "error",
								small: true
							}),
							"앱에 안 나가요 — ",
							why
						]
					}) : null
				]
			}),
			/* @__PURE__ */ a("span", {
				class: `tag ${banner.status}`,
				children: STATUS_LABEL[banner.status]
			}),
			onMove ? /* @__PURE__ */ a("span", {
				class: "arrows",
				children: [/* @__PURE__ */ a("button", {
					class: "icon-btn",
					type: "button",
					"aria-label": `${title} 위로`,
					disabled: busy || index === 0,
					onClick: () => onMove(-1),
					children: /* @__PURE__ */ a(Icon, { name: "up" })
				}), /* @__PURE__ */ a("button", {
					class: "icon-btn",
					type: "button",
					"aria-label": `${title} 아래로`,
					disabled: busy || index === count - 1,
					onClick: () => onMove(1),
					children: /* @__PURE__ */ a(Icon, { name: "down" })
				})]
			}) : null
		]
	});
}
function BannersPage() {
	const { load, reload } = useApi(fetchData, []);
	const { run, busy, bar, toast } = useSave();
	const [showEnded, setShowEnded] = d(false);
	return /* @__PURE__ */ a(Shell, {
		active: "banners",
		title: "홈 배너",
		children: [
			bar,
			/* @__PURE__ */ a(Loaded, {
				load,
				retry: () => reload(),
				children: ({ list, spotEnds, today }) => {
					const { active, ended, limit } = list;
					const live = active.filter((banner) => banner.status === "live").length;
					const full = active.length >= limit;
					const reorder = async (index, delta) => {
						const ids = move(active, index, delta).map((banner) => banner.id);
						await run(() => api.order(ids), "순서를 바꿨어요", () => reload(true), () => reload(true));
					};
					return /* @__PURE__ */ a(M, { children: [
						/* @__PURE__ */ a("div", {
							class: "title-row",
							children: [/* @__PURE__ */ a("h1", { children: ["홈 배너 ", /* @__PURE__ */ a("span", {
								class: "muted",
								children: [
									"노출 중 ",
									live,
									" · 예정 포함 ",
									active.length,
									"/",
									limit
								]
							})] }), full ? /* @__PURE__ */ a("button", {
								class: "btn primary",
								type: "button",
								disabled: true,
								"aria-describedby": "full-note",
								children: "+ 배너"
							}) : /* @__PURE__ */ a("a", {
								class: "btn primary",
								href: go("./banner.html"),
								children: "+ 배너"
							})]
						}),
						full ? /* @__PURE__ */ a("p", {
							class: "warn",
							id: "full-note",
							children: [
								"배너는 ",
								limit,
								"개까지예요(예정 포함) · 배너를 내리거나 끝나면 넣을 수 있어요"
							]
						}) : null,
						!active.length ? /* @__PURE__ */ a(Empty, {
							text: "앱 홈에 배너가 없어요",
							action: /* @__PURE__ */ a("a", {
								class: "btn quiet",
								href: go("./banner.html"),
								children: "+ 배너"
							})
						}) : /* @__PURE__ */ a("section", {
							class: "box",
							children: [/* @__PURE__ */ a("ul", {
								class: "banner-list",
								children: active.map((banner, index) => /* @__PURE__ */ a(Row, {
									banner,
									why: notShown(banner, spotEnds, today),
									index,
									count: active.length,
									busy,
									onMove: (delta) => reorder(index, delta)
								}))
							}), /* @__PURE__ */ a("p", {
								class: "muted small",
								children: "위에서부터 앱 홈 메인 배너에 나오는 순서예요. 위 · 아래 화살표를 누르면 바로 저장돼요. 사진이 없는 배너는 앱이 종류 그림으로 보여요."
							})]
						}),
						ended.length ? /* @__PURE__ */ a("section", {
							class: "box",
							children: [/* @__PURE__ */ a("button", {
								class: "fold",
								type: "button",
								"aria-expanded": showEnded,
								onClick: () => setShowEnded(!showEnded),
								children: [
									"끝난 배너 ",
									ended.length,
									" ",
									showEnded ? "▾" : "▸"
								]
							}), showEnded ? /* @__PURE__ */ a("ul", {
								class: "banner-list",
								children: ended.map((banner, index) => /* @__PURE__ */ a(Row, {
									banner,
									why: null,
									index,
									count: ended.length
								}))
							}) : null]
						}) : null
					] });
				}
			}),
			toast
		]
	});
}
mount(/* @__PURE__ */ a(BannersPage, {}));
