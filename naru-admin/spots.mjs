import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Loaded, Shell, go, mount, useApi } from "./parts.mjs";
import { api } from "./api.mjs";
import { LANG_LABEL, LANG_NAME, SEASON_NAME, bySeason, hasDraft, koShown, nameMatches, period, shown } from "./data.mjs";
import { LANGS } from "./contract.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/spots.tsx
var params = new URLSearchParams(location.search);
var missingParam = params.get("missing");
var startFilter = params.get("draft") === "1" ? "draft" : LANGS.find((lang) => lang === missingParam) ?? "all";
var shownIn = (spot, filter) => {
	if (filter === "all") return true;
	if (filter === "draft") return hasDraft(spot);
	return !spot.texts[filter];
};
function LangCell({ status }) {
	if (status === "public") return /* @__PURE__ */ a("span", {
		class: "ok",
		children: "✓"
	});
	if (status === "draft") return /* @__PURE__ */ a("span", {
		class: "tag pending",
		children: "확인 대기"
	});
	return /* @__PURE__ */ a("span", {
		class: "tag",
		children: "아직"
	});
}
var emptyText = (filter, typed) => {
	if (typed.trim()) return `「${typed.trim()}」 이름의 명소가 없어요`;
	if (filter === "draft") return "확인 대기 글 · 사진이 없어요";
	return "이 언어 글은 모두 채웠어요";
};
function SpotsPage() {
	const { load, reload } = useApi(() => api.spots(), []);
	const [filter, setFilter] = d(startFilter);
	const [typed, setTyped] = d("");
	return /* @__PURE__ */ a(Shell, {
		active: "spots",
		title: "계절 명소",
		children: [/* @__PURE__ */ a("h1", { children: "계절 명소 소개 글" }), /* @__PURE__ */ a(Loaded, {
			load,
			retry: () => reload(),
			children: ({ items, missing }) => {
				if (!items.length) return /* @__PURE__ */ a(Empty, { text: "계절 명소가 없어요" });
				const list = items.filter((spot) => shownIn(spot, filter) && nameMatches(spot, typed));
				return /* @__PURE__ */ a(M, { children: [
					/* @__PURE__ */ a("div", {
						class: "toolbar",
						children: /* @__PURE__ */ a("input", {
							type: "search",
							class: "grow",
							placeholder: "명소 이름으로 찾기",
							"aria-label": "명소 이름으로 찾기",
							value: typed,
							onInput: (event) => setTyped(event.currentTarget.value)
						})
					}),
					/* @__PURE__ */ a("div", {
						class: "tabs",
						role: "tablist",
						"aria-label": "거르기",
						children: [
							/* @__PURE__ */ a("button", {
								role: "tab",
								type: "button",
								"aria-selected": filter === "all",
								onClick: () => setFilter("all"),
								children: ["전체 ", items.length]
							}),
							/* @__PURE__ */ a("button", {
								role: "tab",
								type: "button",
								"aria-selected": filter === "draft",
								onClick: () => setFilter("draft"),
								children: ["확인 대기 ", items.filter(hasDraft).length]
							}),
							LANGS.map((lang) => /* @__PURE__ */ a("button", {
								role: "tab",
								type: "button",
								"aria-selected": filter === lang,
								onClick: () => setFilter(lang),
								children: [
									LANG_NAME[lang],
									" 아직 ",
									missing[lang]
								]
							}))
						]
					}),
					!list.length ? /* @__PURE__ */ a(Empty, { text: emptyText(filter, typed) }) : bySeason(list).map((group) => /* @__PURE__ */ a("section", {
						class: "box",
						children: [/* @__PURE__ */ a("h2", {
							class: "list-head",
							children: [
								group.season ? SEASON_NAME[group.season] : "계절 모름",
								" ",
								/* @__PURE__ */ a("span", {
									class: "muted",
									children: group.spots.length
								})
							]
						}), /* @__PURE__ */ a("table", {
							class: "list",
							children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("th", { children: "이름" }),
								/* @__PURE__ */ a("th", {
									class: "wide-cell",
									children: "지역"
								}),
								/* @__PURE__ */ a("th", { children: "기간" }),
								LANGS.map((lang) => /* @__PURE__ */ a("th", { children: LANG_LABEL[lang] })),
								/* @__PURE__ */ a("th", { children: "사진" })
							] }) }), /* @__PURE__ */ a("tbody", { children: group.spots.map((spot) => /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("td", {
									class: "name",
									children: [/* @__PURE__ */ a("a", {
										href: go("./spot.html", { id: spot.id }),
										children: spot.title
									}), koShown(spot) ? null : /* @__PURE__ */ a("span", {
										class: "bad small",
										children: " · 앱에 소개 없음"
									})]
								}),
								/* @__PURE__ */ a("td", {
									class: "wide-cell",
									children: shown(spot.region)
								}),
								/* @__PURE__ */ a("td", {
									class: "nowrap",
									children: period(spot.startDate, spot.endDate)
								}),
								LANGS.map((lang) => /* @__PURE__ */ a("td", { children: /* @__PURE__ */ a(LangCell, { status: spot.textStatus[lang] }) })),
								/* @__PURE__ */ a("td", {
									class: "nowrap",
									children: [
										spot.images.public ? /* @__PURE__ */ a("span", { children: [spot.images.public, "장 "] }) : null,
										spot.images.draft ? /* @__PURE__ */ a("span", {
											class: "tag pending",
											children: ["확인 대기 ", spot.images.draft]
										}) : null,
										spot.images.public || spot.images.draft ? null : /* @__PURE__ */ a("span", {
											class: "muted",
											children: "—"
										})
									]
								})
							] })) })]
						})]
					}))
				] });
			}
		})]
	});
}
mount(/* @__PURE__ */ a(SpotsPage, {}));
