import { mount, useShell } from "./frame.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/more.tsx
function MorePage() {
	const { problems } = useShell().counts;
	return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [/* @__PURE__ */ a("h1", { children: "더보기" }), /* @__PURE__ */ a("ul", {
			class: "rows more",
			children: [
				/* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("a", {
					href: "/admin/learning",
					children: "학습"
				}) }),
				/* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("a", {
					href: "/admin/bus",
					children: "버스"
				}) }),
				/* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("a", {
					href: "/admin/status",
					children: ["서버 상태 ", problems ? /* @__PURE__ */ a("b", {
						class: "bad",
						children: [
							"문제 ",
							problems,
							"건"
						]
					}) : null]
				}) }),
				/* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("a", {
					href: "/admin/debug",
					children: "디버깅"
				}) }),
				/* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("a", {
					href: "/admin/admins",
					children: "관리자 계정"
				}) })
			]
		})]
	});
}
mount("more", /* @__PURE__ */ a(MorePage, {}));
