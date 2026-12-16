import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Loaded, Shell, go, mount, useApi } from "./parts.mjs";
import { api } from "./api.mjs";
import { LANG_LABEL, LANG_NAME, period, shown } from "./data.mjs";
import { LANGS } from "./contract.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/spots.tsx
var missingParam = new URLSearchParams(location.search).get("missing");
var startFilter = LANGS.find((lang) => lang === missingParam) ?? "all";
function SpotsPage() {
	const { load, reload } = useApi(() => api.spots(), []);
	const [filter, setFilter] = d(startFilter);
	return /* @__PURE__ */ a(Shell, {
		active: "spots",
		title: "계절 명소",
		children: [/* @__PURE__ */ a("h1", { children: "계절 명소 소개 글" }), /* @__PURE__ */ a(Loaded, {
			load,
			retry: () => reload(),
			children: ({ items, missing }) => {
				if (!items.length) return /* @__PURE__ */ a(Empty, { text: "계절 명소가 없어요" });
				const list = items.filter((spot) => filter === "all" || !spot.texts[filter]);
				return /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("div", {
					class: "tabs",
					role: "tablist",
					"aria-label": "언어 거르기",
					children: [/* @__PURE__ */ a("button", {
						role: "tab",
						type: "button",
						"aria-selected": filter === "all",
						onClick: () => setFilter("all"),
						children: ["전체 ", items.length]
					}), LANGS.map((lang) => /* @__PURE__ */ a("button", {
						role: "tab",
						type: "button",
						"aria-selected": filter === lang,
						onClick: () => setFilter(lang),
						children: [
							LANG_NAME[lang],
							" 아직 ",
							missing[lang]
						]
					}))]
				}), !list.length ? /* @__PURE__ */ a(Empty, { text: "이 언어 글은 모두 채웠어요" }) : /* @__PURE__ */ a("section", {
					class: "box",
					children: /* @__PURE__ */ a("table", {
						class: "list",
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", { children: "이름" }),
							/* @__PURE__ */ a("th", {
								class: "wide-cell",
								children: "지역"
							}),
							/* @__PURE__ */ a("th", { children: "기간" }),
							LANGS.map((lang) => /* @__PURE__ */ a("th", { children: LANG_LABEL[lang] }))
						] }) }), /* @__PURE__ */ a("tbody", { children: list.map((spot) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("td", {
								class: "name",
								children: [/* @__PURE__ */ a("a", {
									href: go("./spot.html", { id: spot.id }),
									children: spot.title
								}), spot.texts.ko ? null : /* @__PURE__ */ a("span", {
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
							LANGS.map((lang) => /* @__PURE__ */ a("td", { children: spot.texts[lang] ? /* @__PURE__ */ a("span", {
								class: "ok",
								children: "✓"
							}) : /* @__PURE__ */ a("span", {
								class: "tag pending",
								children: "아직"
							}) }))
						] })) })]
					})
				})] });
			}
		})]
	});
}
mount(/* @__PURE__ */ a(SpotsPage, {}));
