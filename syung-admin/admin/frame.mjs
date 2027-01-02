import { Fragment as M, createContext as R, render as K } from "./npm/preact/dist/preact.mjs";
import { useContext as j, useEffect as A, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { LoginError, api } from "./api.mjs";
import { dateTime } from "./time.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/frame.tsx
var ShellContext = R({
	counts: {},
	failed: () => false,
	count: () => {}
});
var useShell = () => j(ShellContext);
var MENU = [
	{
		page: "home",
		name: "홈"
	},
	{
		page: "bug-reports",
		name: "버그 신고",
		counted: "reports"
	},
	{
		page: "members",
		name: "회원"
	},
	{
		page: "learning",
		name: "학습"
	},
	{
		page: "bus",
		name: "버스"
	},
	{
		page: "status",
		name: "서버 상태",
		counted: "problems"
	},
	{
		page: "debug",
		name: "디버깅"
	}
];
var IN_MORE = [
	"learning",
	"bus",
	"status",
	"debug",
	"admins",
	"more"
];
var current = (on) => on ? "page" : void 0;
function Logo() {
	return /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("svg", {
		class: "logo",
		viewBox: "0 0 96 96",
		role: "img",
		"aria-label": "슝",
		children: [
			/* @__PURE__ */ a("rect", {
				class: "o",
				width: "96",
				height: "96",
				rx: "22"
			}),
			/* @__PURE__ */ a("rect", {
				class: "t",
				x: "36",
				y: "34",
				width: "42",
				height: "28",
				rx: "14"
			}),
			/* @__PURE__ */ a("circle", {
				class: "h",
				cx: "66",
				cy: "48",
				r: "5"
			}),
			/* @__PURE__ */ a("path", {
				class: "l",
				d: "M16 38h14M12 48h18M16 58h14",
				fill: "none",
				"stroke-width": "6",
				"stroke-linecap": "round"
			})
		]
	}), /* @__PURE__ */ a("b", {
		class: "word",
		children: [
			/* @__PURE__ */ a("span", { children: "ㅅ" }),
			"슈슝",
			/* @__PURE__ */ a("span", { children: "~" })
		]
	})] });
}
function Frame({ page, loginNote, children }) {
	const [login, setLogin] = d(false);
	const [counts, setCounts] = d({});
	const [now, setNow] = d(Date.now);
	const count = (kind, value) => setCounts((prev) => prev[kind] === value ? prev : {
		...prev,
		[kind]: value
	});
	const failed = (error) => {
		const out = error instanceof LoginError;
		if (out) setLogin(true);
		return out;
	};
	A(() => {
		const load = () => {
			setNow(Date.now());
			api("/bug-reports/summary").then((body) => {
				setLogin(false);
				count("reports", body.unseen);
			}, failed);
			api("/status").then((body) => count("problems", body.problems.length), failed);
		};
		load();
		const timer = setInterval(() => {
			if (!document.hidden) load();
		}, 6e4);
		return () => clearInterval(timer);
	}, []);
	const badge = (kind) => kind && counts[kind] ? /* @__PURE__ */ a("span", {
		class: kind === "problems" ? "n err" : "n",
		"aria-label": `${counts[kind]}건`,
		children: counts[kind]
	}) : null;
	return /* @__PURE__ */ a(ShellContext.Provider, {
		value: {
			counts,
			failed,
			count
		},
		children: [
			/* @__PURE__ */ a("header", {
				class: "head",
				children: [
					/* @__PURE__ */ a(Logo, {}),
					/* @__PURE__ */ a("nav", {
						class: "nav",
						"aria-label": "관리 메뉴",
						children: MENU.map((item) => /* @__PURE__ */ a("a", {
							href: `/admin/${item.page}`,
							"aria-current": current(item.page === page),
							children: [
								item.name,
								" ",
								badge(item.counted)
							]
						}))
					}),
					/* @__PURE__ */ a("div", {
						class: "end",
						children: [
							/* @__PURE__ */ a("span", {
								class: "pc",
								children: dateTime(now)
							}),
							/* @__PURE__ */ a("a", {
								class: "pc",
								href: "/admin/admins",
								"aria-current": current(page === "admins"),
								children: "관리자 계정"
							}),
							/* @__PURE__ */ a("form", {
								method: "post",
								action: "/api/logout",
								children: /* @__PURE__ */ a("button", {
									class: "out",
									type: "submit",
									children: "로그아웃"
								})
							})
						]
					})
				]
			}),
			/* @__PURE__ */ a("main", {
				class: "body",
				children: [login ? /* @__PURE__ */ a("p", {
					class: "paper bad",
					role: "alert",
					children: [
						"로그인이 풀렸어요. ",
						/* @__PURE__ */ a("a", {
							href: `/admin/login.html?next=/admin/${page}`,
							children: "다시 로그인"
						}),
						loginNote
					]
				}) : null, children]
			}),
			/* @__PURE__ */ a("nav", {
				class: "bottom",
				"aria-label": "관리 메뉴",
				children: [
					/* @__PURE__ */ a("a", {
						href: "/admin/home",
						"aria-current": current(page === "home"),
						children: "홈"
					}),
					/* @__PURE__ */ a("a", {
						href: "/admin/bug-reports",
						"aria-current": current(page === "bug-reports"),
						children: ["신고", counts.reports ? ` ${counts.reports}` : ""]
					}),
					/* @__PURE__ */ a("a", {
						href: "/admin/members",
						"aria-current": current(page === "members"),
						children: "회원"
					}),
					/* @__PURE__ */ a("a", {
						href: "/admin/more",
						"aria-current": current(IN_MORE.includes(page)),
						children: "더보기"
					})
				]
			})
		]
	});
}
function mount(page, children, loginNote = "") {
	const app = document.querySelector("#app");
	app.textContent = "";
	K(/* @__PURE__ */ a(Frame, {
		page,
		loginNote,
		children
	}), app);
}
export { mount, useShell };
