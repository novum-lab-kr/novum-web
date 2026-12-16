import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Loaded, Pager, Shell, go, mount, useApi } from "./parts.mjs";
import { api } from "./api.mjs";
import { changeReason, changeValue, fieldLabel, kstTime, pages } from "./data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/changes.tsx
var KINDS = [
	"event",
	"banner",
	"season_spot_text",
	"season_spot_image"
];
var KIND_LABEL = {
	event: "행사",
	banner: "배너",
	season_spot_text: "소개 글",
	season_spot_image: "명소 사진"
};
function targetHref(change) {
	if (change.targetKind === "season_spot_image") return null;
	if (change.targetKind === "event") return go("./review.html", { id: change.targetId });
	if (change.targetKind === "season_spot_text") return go("./spot.html", { id: change.targetId });
	return change.field === "order" ? go("./banners.html") : go("./banner.html", { id: change.targetId });
}
function TargetName({ change }) {
	const href = targetHref(change);
	return href ? /* @__PURE__ */ a("a", {
		href,
		children: change.targetName
	}) : /* @__PURE__ */ a("span", { children: change.targetName });
}
function ChangesPage() {
	const [kind, setKind] = d(null);
	const [page, setPage] = d(1);
	const { load, reload } = useApi(() => api.changes(kind, page), [kind, page]);
	const pick = (next) => {
		setKind(next);
		setPage(1);
	};
	return /* @__PURE__ */ a(Shell, {
		active: "changes",
		title: "변경 이력",
		children: [
			/* @__PURE__ */ a("h1", { children: "변경 이력" }),
			/* @__PURE__ */ a("div", {
				class: "tabs",
				role: "tablist",
				"aria-label": "대상",
				children: [/* @__PURE__ */ a("button", {
					role: "tab",
					type: "button",
					"aria-selected": kind === null,
					onClick: () => pick(null),
					children: "전체"
				}), KINDS.map((item) => /* @__PURE__ */ a("button", {
					role: "tab",
					type: "button",
					"aria-selected": kind === item,
					onClick: () => pick(item),
					children: KIND_LABEL[item]
				}))]
			}),
			/* @__PURE__ */ a(Loaded, {
				load,
				retry: () => reload(),
				children: (data) => {
					if (!data.items.length) return /* @__PURE__ */ a(Empty, { text: "고친 기록이 없어요" });
					return /* @__PURE__ */ a("section", {
						class: "box",
						children: [
							/* @__PURE__ */ a("ul", {
								class: "change-list",
								children: data.items.map((change) => /* @__PURE__ */ a("li", { children: [
									/* @__PURE__ */ a("span", {
										class: "muted",
										children: kstTime(change.at)
									}),
									/* @__PURE__ */ a("span", {
										class: "wide-cell muted",
										children: change.operator.login
									}),
									/* @__PURE__ */ a("span", { children: [
										/* @__PURE__ */ a("b", { children: fieldLabel(change.field) }),
										" · ",
										/* @__PURE__ */ a(TargetName, { change })
									] }),
									/* @__PURE__ */ a("span", { children: [
										changeValue(change, change.before),
										" → ",
										changeValue(change, change.after)
									] }),
									/* @__PURE__ */ a("span", {
										class: "muted",
										children: change.reason ? `이유: ${changeReason(change.reason)}` : ""
									})
								] }))
							}),
							/* @__PURE__ */ a(Pager, {
								page: data.page,
								pages: pages(data.total, data.pageSize),
								total: data.total,
								onPage: setPage
							}),
							/* @__PURE__ */ a("p", {
								class: "muted small",
								children: "기록은 지우지 않아요."
							})
						]
					});
				}
			})
		]
	});
}
mount(/* @__PURE__ */ a(ChangesPage, {}));
