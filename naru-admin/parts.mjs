import { Fragment as M, render as K } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useRef as T, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { link, readPreview } from "./preview.mjs";
import { ApiError, api, errorText, setOnUnauthorized, setTransport } from "./api.mjs";
import { demoTransport } from "./demo.mjs";
import { LANG_LABEL, STATE_LABEL } from "./data.mjs";
import { LANGS } from "./contract.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/parts.tsx
var preview = readPreview(location.search);
var go = (href, params = {}) => link(href, preview, params);
if (preview.demo) setTransport(demoTransport(preview.state));
setOnUnauthorized(() => {
	if (!location.pathname.endsWith("/login.html")) location.href = go("./login.html", { state: "ended" });
});
function mount(page) {
	const root = document.getElementById("app");
	if (!root) return;
	root.textContent = "";
	K(page, root);
}
var ICON_PATHS = {
	menu: "M4 7h16M4 12h16M4 17h16",
	close: "m6 6 12 12M18 6 6 18",
	next: "m9 5 7 7-7 7",
	back: "m14 5-7 7 7 7",
	down: "m6 9 6 6 6-6",
	up: "m6 15 6-6 6 6",
	signOut: "M4 3h9v18H4zM4 8h9M4 13h9M8.5 3v18M15.5 12H21M18.5 9.5 21 12l-2.5 2.5"
};
function Icon({ name, small = false }) {
	return /* @__PURE__ */ a("svg", {
		class: small ? "icon sm" : "icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: name === "error" ? /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("circle", {
			cx: "12",
			cy: "12",
			r: "9"
		}), /* @__PURE__ */ a("path", { d: "M12 7.5V13M12 16.5h.01" })] }) : /* @__PURE__ */ a("path", { d: ICON_PATHS[name] })
	});
}
var MENUS = [
	["index", "메인"],
	["pending", "확인 대기"],
	["events", "전체 행사"],
	["banners", "홈 배너"],
	["spots", "계절 명소"],
	["collect", "수집 현황"],
	["members", "회원 통계"],
	["changes", "변경 이력"]
];
function MenuList({ active, pending }) {
	return /* @__PURE__ */ a("ul", {
		class: "menu",
		children: MENUS.map(([key, label]) => /* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("a", {
			href: go(`./${key}.html`),
			class: key === active ? "on" : void 0,
			"aria-current": key === active ? "page" : void 0,
			children: [label, key === "pending" && pending ? /* @__PURE__ */ a("span", {
				class: "count",
				children: pending
			}) : null]
		}) }))
	});
}
function Brand() {
	return /* @__PURE__ */ a("a", {
		class: "brand",
		href: go("./index.html"),
		children: [/* @__PURE__ */ a("img", {
			class: "logo",
			src: "./naru-logo.png",
			alt: "",
			width: "32",
			height: "32"
		}), "나루 어드민"]
	});
}
function Shell({ active, title, children }) {
	const [drawer, setDrawer] = d(false);
	const [notice, setNotice] = d(null);
	const [who, setWho] = d(null);
	const [pending, setPending] = d(null);
	A(() => {
		document.title = `${title} · 나루 어드민`;
	}, [title]);
	A(() => {
		api.me().then((data) => setWho(data.operator.login)).catch(() => void 0);
		api.review(null, 1).then((data) => setPending(data.total)).catch(() => void 0);
	}, []);
	A(() => {
		if (!drawer) return;
		const close = (event) => {
			if (event.key === "Escape") setDrawer(false);
		};
		addEventListener("keydown", close);
		return () => removeEventListener("keydown", close);
	}, [drawer]);
	const logout = async () => {
		try {
			await api.logout();
			location.href = go("./login.html");
		} catch (error) {
			setNotice(`로그아웃하지 못했어요 · ${errorText(error)}`);
		}
	};
	return /* @__PURE__ */ a("div", {
		class: "shell",
		children: [
			/* @__PURE__ */ a("header", {
				class: "top",
				children: [
					/* @__PURE__ */ a("button", {
						class: "icon-btn burger",
						type: "button",
						"aria-label": "메뉴 열기",
						"aria-expanded": drawer,
						"aria-controls": "drawer",
						onClick: () => setDrawer(true),
						children: /* @__PURE__ */ a(Icon, { name: "menu" })
					}),
					/* @__PURE__ */ a(Brand, {}),
					/* @__PURE__ */ a("span", { class: "sp" }),
					who ? /* @__PURE__ */ a("span", {
						class: "who",
						children: who
					}) : null,
					/* @__PURE__ */ a("button", {
						class: "btn quiet small top-logout",
						type: "button",
						onClick: logout,
						children: "로그아웃"
					})
				]
			}),
			/* @__PURE__ */ a("nav", {
				class: "lnb",
				"aria-label": "메뉴",
				children: [/* @__PURE__ */ a(Brand, {}), /* @__PURE__ */ a(MenuList, {
					active,
					pending
				})]
			}),
			/* @__PURE__ */ a("div", {
				class: drawer ? "drawer open" : "drawer",
				id: "drawer",
				hidden: !drawer,
				children: [/* @__PURE__ */ a("div", {
					class: "drawer-back",
					onClick: () => setDrawer(false)
				}), /* @__PURE__ */ a("nav", {
					class: "drawer-panel",
					"aria-label": "메뉴",
					children: [
						/* @__PURE__ */ a("div", {
							class: "drawer-head",
							children: [/* @__PURE__ */ a("button", {
								class: "icon-btn",
								type: "button",
								"aria-label": "메뉴 닫기",
								onClick: () => setDrawer(false),
								children: /* @__PURE__ */ a(Icon, { name: "close" })
							}), /* @__PURE__ */ a("b", {
								class: "brand",
								children: [/* @__PURE__ */ a("img", {
									class: "logo",
									src: "./naru-logo.png",
									alt: "",
									width: "32",
									height: "32"
								}), "나루 어드민"]
							})]
						}),
						/* @__PURE__ */ a(MenuList, {
							active,
							pending
						}),
						/* @__PURE__ */ a("button", {
							class: "drawer-logout",
							type: "button",
							onClick: logout,
							children: [/* @__PURE__ */ a(Icon, { name: "signOut" }), "로그아웃"]
						})
					]
				})]
			}),
			/* @__PURE__ */ a("main", {
				class: "page",
				children: [
					preview.demo ? /* @__PURE__ */ a("p", {
						class: "demo-bar",
						children: "미리보기 — 예시 값이에요. 실제 데이터가 아니고, 바꾼 것은 이 탭 안에서만 남아요."
					}) : null,
					notice ? /* @__PURE__ */ a(ErrorBar, {
						text: notice,
						onClose: () => setNotice(null)
					}) : null,
					children
				]
			})
		]
	});
}
function useApi(fetcher, deps) {
	const [load, setLoad] = d({ phase: "loading" });
	const [tick, setTick] = d(0);
	const quietRef = T(false);
	A(() => {
		let live = true;
		if (!quietRef.current) setLoad({ phase: "loading" });
		quietRef.current = false;
		fetcher().then((data) => {
			if (live) setLoad({
				phase: "ready",
				data
			});
		}, (error) => {
			if (live) setLoad({
				phase: "error",
				error
			});
		});
		return () => {
			live = false;
		};
	}, [...deps, tick]);
	const reload = (quiet = false) => {
		quietRef.current = quiet;
		setTick((value) => value + 1);
	};
	return {
		load,
		reload
	};
}
function Loaded({ load, retry, skeleton = 5, notFound, children }) {
	if (load.phase === "loading") return /* @__PURE__ */ a(Skeleton, { rows: skeleton });
	if (load.phase === "error") {
		if (notFound && load.error instanceof ApiError && load.error.status === 404) return /* @__PURE__ */ a(M, { children: notFound });
		return /* @__PURE__ */ a(LoadFail, {
			error: load.error,
			onRetry: retry
		});
	}
	return /* @__PURE__ */ a(M, { children: children(load.data) });
}
function Skeleton({ rows = 5 }) {
	return /* @__PURE__ */ a("div", {
		class: "skeleton",
		"aria-busy": "true",
		"aria-label": "불러오는 중",
		children: Array.from({ length: rows }, (_, index) => /* @__PURE__ */ a("div", {
			class: "sk-row",
			children: [
				/* @__PURE__ */ a("i", {}),
				/* @__PURE__ */ a("i", {}),
				/* @__PURE__ */ a("i", {})
			]
		}, index))
	});
}
function LoadFail({ error, onRetry }) {
	return /* @__PURE__ */ a("section", {
		class: "box fail",
		role: "alert",
		children: [
			/* @__PURE__ */ a(Icon, { name: "error" }),
			/* @__PURE__ */ a("span", {
				class: "grow",
				children: [
					/* @__PURE__ */ a("b", { children: "불러오지 못했어요" }),
					/* @__PURE__ */ a("br", {}),
					/* @__PURE__ */ a("span", {
						class: "muted small",
						children: errorText(error)
					})
				]
			}),
			/* @__PURE__ */ a("button", {
				class: "btn quiet small",
				type: "button",
				onClick: onRetry,
				children: "다시 시도"
			})
		]
	});
}
function Empty({ text, action }) {
	return /* @__PURE__ */ a("section", {
		class: "box empty",
		children: [/* @__PURE__ */ a("p", { children: text }), action]
	});
}
function ErrorBar({ text, onRetry, onClose }) {
	return /* @__PURE__ */ a("div", {
		class: "error-bar",
		role: "alert",
		children: [
			/* @__PURE__ */ a(Icon, { name: "error" }),
			/* @__PURE__ */ a("span", {
				class: "grow",
				children: text
			}),
			onRetry ? /* @__PURE__ */ a("button", {
				class: "btn quiet small",
				type: "button",
				onClick: onRetry,
				children: "다시 시도"
			}) : null,
			onClose ? /* @__PURE__ */ a("button", {
				class: "icon-btn",
				type: "button",
				"aria-label": "닫기",
				onClick: onClose,
				children: /* @__PURE__ */ a(Icon, { name: "close" })
			}) : null
		]
	});
}
function useSave() {
	const [failed, setFailed] = d(null);
	const [toast, setToast] = d(null);
	const [busy, setBusy] = d(false);
	const attempts = T(0);
	A(() => {
		if (!toast) return;
		const timer = setTimeout(() => setToast(null), 4e3);
		return () => clearTimeout(timer);
	}, [toast]);
	async function run(action, done, after, onError) {
		setBusy(true);
		try {
			await action();
			attempts.current = 0;
			setFailed(null);
			setToast(done);
			after?.();
			return true;
		} catch (error) {
			const network = error instanceof ApiError && (error.status === 0 || error.code === "NOT_API");
			attempts.current = network ? attempts.current + 1 : 0;
			let text = errorText(error);
			if (network) text = attempts.current >= 2 ? "저장하지 못했어요 · 서버 연결을 확인해 주세요" : "저장하지 못했어요 · 입력은 그대로 있어요";
			const retryable = network || error instanceof ApiError && error.status >= 500;
			setFailed({
				text,
				retry: retryable ? () => {
					run(action, done, after, onError);
				} : null
			});
			onError?.(error);
			return false;
		} finally {
			setBusy(false);
		}
	}
	return {
		run,
		busy,
		bar: failed ? /* @__PURE__ */ a(ErrorBar, {
			text: failed.text,
			onRetry: failed.retry ?? void 0,
			onClose: () => setFailed(null)
		}) : null,
		toast: toast ? /* @__PURE__ */ a("div", {
			class: "toast",
			role: "status",
			children: /* @__PURE__ */ a("span", { children: toast })
		}) : null
	};
}
function Sheet({ title, onClose, children, wide = false }) {
	const ref = T(null);
	A(() => {
		const dialog = ref.current;
		if (dialog && !dialog.open) dialog.showModal();
	}, []);
	return /* @__PURE__ */ a("dialog", {
		ref,
		class: wide ? "sheet wide" : "sheet",
		"aria-label": title,
		onCancel: (event) => {
			event.preventDefault();
			onClose();
		},
		onClick: (event) => {
			if (event.target === ref.current) onClose();
		},
		children: /* @__PURE__ */ a("div", {
			class: "sheet-in",
			children: [/* @__PURE__ */ a("div", {
				class: "sheet-head",
				children: [/* @__PURE__ */ a("h2", { children: title }), /* @__PURE__ */ a("button", {
					class: "icon-btn",
					type: "button",
					"aria-label": "닫기",
					onClick: onClose,
					children: /* @__PURE__ */ a(Icon, { name: "close" })
				})]
			}), children]
		})
	});
}
function PhonePreview({ title, note, lang, onLang, onClose, children }) {
	return /* @__PURE__ */ a(Sheet, {
		title,
		onClose,
		wide: true,
		children: [
			/* @__PURE__ */ a("div", {
				class: "pv-head",
				children: [/* @__PURE__ */ a("span", {
					class: "muted",
					children: note ?? "앱에 보일 모양이에요"
				}), lang && onLang ? /* @__PURE__ */ a("div", {
					class: "seg",
					role: "group",
					"aria-label": "언어",
					children: LANGS.map((item) => /* @__PURE__ */ a("button", {
						type: "button",
						class: item === lang ? "on" : void 0,
						"aria-pressed": item === lang,
						onClick: () => onLang(item),
						children: LANG_LABEL[item]
					}))
				}) : null]
			}),
			/* @__PURE__ */ a("div", {
				class: "phone",
				inert: true,
				children
			}),
			/* @__PURE__ */ a("div", {
				class: "sheet-foot",
				children: /* @__PURE__ */ a("button", {
					class: "btn",
					type: "button",
					onClick: onClose,
					children: "닫기"
				})
			})
		]
	});
}
function StatusTag({ status }) {
	return /* @__PURE__ */ a("span", {
		class: `tag ${status}`,
		children: [status === "hidden" ? /* @__PURE__ */ a("span", {
			"aria-hidden": "true",
			children: "⊘"
		}) : null, STATE_LABEL[status]]
	});
}
function Pager({ page, pages, total, onPage }) {
	if (pages <= 1) return /* @__PURE__ */ a("p", {
		class: "pager muted",
		children: [
			"총 ",
			total.toLocaleString("ko-KR"),
			"건"
		]
	});
	return /* @__PURE__ */ a("nav", {
		class: "pager",
		"aria-label": "쪽",
		children: [
			/* @__PURE__ */ a("button", {
				class: "btn quiet small",
				type: "button",
				disabled: page <= 1,
				onClick: () => onPage(page - 1),
				children: "이전"
			}),
			/* @__PURE__ */ a("span", { children: [
				page,
				" / ",
				pages,
				" · 총 ",
				total.toLocaleString("ko-KR"),
				"건"
			] }),
			/* @__PURE__ */ a("button", {
				class: "btn quiet small",
				type: "button",
				disabled: page >= pages,
				onClick: () => onPage(page + 1),
				children: "다음"
			})
		]
	});
}
function PeriodTabs({ days, onDays }) {
	return /* @__PURE__ */ a("div", {
		class: "seg",
		role: "group",
		"aria-label": "기간",
		children: [7, 30].map((item) => /* @__PURE__ */ a("button", {
			type: "button",
			class: item === days ? "on" : void 0,
			"aria-pressed": item === days,
			onClick: () => onDays(item),
			children: [item, "일"]
		}))
	});
}
export { Empty, ErrorBar, Icon, LoadFail, Loaded, Pager, PeriodTabs, PhonePreview, Sheet, Shell, Skeleton, StatusTag, go, mount, preview, useApi, useSave };
