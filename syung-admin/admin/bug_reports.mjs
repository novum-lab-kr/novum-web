import { Fragment as M, createRef as $, render as K } from "./npm/preact/dist/preact.mjs";
import { when } from "./members_data.mjs";
import { STALE, appText, dayText, eventRows, facts, latestOnly, memberText, pageInfo } from "./bug_reports_data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/bug_reports.tsx
var day = "";
var page = 1;
var picked = null;
var view = {
	login: false,
	day: "",
	days: [],
	pager: {
		text: "",
		prev: false,
		next: false
	},
	rows: null,
	on: null,
	shown: false,
	title: "신고",
	report: null,
	confirm: "",
	msg: {
		text: "",
		ok: null
	},
	deleted: false
};
var main = document.querySelector("main");
var detailRef = $();
function set(patch) {
	view = {
		...view,
		...patch
	};
	K(/* @__PURE__ */ a(BugReportsPage, {}), main);
}
var say = (text, ok = false) => set({ msg: {
	text,
	ok
} });
async function api(path, options = {}) {
	const init = {
		credentials: "same-origin",
		...options
	};
	if (options.method && options.method !== "GET") init.headers = { "X-Requested-With": "syung" };
	const response = await fetch("/api/admin" + path, init);
	if (response.status === 401) {
		set({ login: true });
		throw new Error("로그인이 필요해요");
	}
	set({ login: false });
	if (response.status === 204) return null;
	const body = await response.json().catch(() => ({}));
	if (!response.ok) throw new Error(body.error?.message || `요청 실패(${response.status})`);
	return body;
}
var message = (error) => error.message;
async function loadList() {
	try {
		const body = await api(`/bug-reports?day=${encodeURIComponent(day)}&page=${page}`);
		day = body.day;
		set({
			day: body.day,
			days: body.days,
			pager: pageInfo(body),
			rows: { reports: body.reports },
			on: picked
		});
	} catch (error) {
		set({ rows: { error: message(error) } });
	}
}
var pickDay = (event) => {
	day = event.currentTarget.value;
	page = 1;
	loadList();
};
var pickRow = (target) => {
	const row = target.closest("tr[data-id]");
	if (row?.dataset.id) openReport(row.dataset.id);
};
var opening = latestOnly();
async function openReport(id) {
	picked = id;
	set({
		on: id,
		confirm: "",
		msg: {
			text: "",
			ok: null
		},
		deleted: false,
		report: null
	});
	try {
		const report = await opening(id, () => api(`/bug-reports/${encodeURIComponent(id)}`));
		if (report === STALE) return;
		set({
			shown: true,
			title: `신고 ${report.id}`,
			report
		});
	} catch (error) {
		set({
			shown: true,
			title: message(error)
		});
		return;
	}
	detailRef.current.scrollIntoView({
		behavior: "smooth",
		block: "start"
	});
}
async function removeReport() {
	const id = picked;
	if (!id || view.confirm.trim() !== id) return say("확인용 신고 번호가 맞지 않아요");
	try {
		await api(`/bug-reports/${encodeURIComponent(id)}`, { method: "DELETE" });
		say("지웠어요", true);
		set({
			title: `신고 ${id} · 지워짐`,
			deleted: true,
			confirm: ""
		});
		picked = null;
		loadList();
	} catch (error) {
		say(message(error));
	}
}
function ReportList() {
	const { rows } = view;
	if (!rows) return /* @__PURE__ */ a("tr", { children: /* @__PURE__ */ a("td", {
		colSpan: 6,
		children: "불러오는 중"
	}) });
	if ("error" in rows) return /* @__PURE__ */ a("tr", { children: /* @__PURE__ */ a("td", {
		colSpan: 6,
		children: rows.error
	}) });
	if (!rows.reports.length) return /* @__PURE__ */ a("tr", { children: /* @__PURE__ */ a("td", {
		colSpan: 6,
		children: "이날 받은 신고가 없어요"
	}) });
	return /* @__PURE__ */ a(M, { children: rows.reports.map((report) => /* @__PURE__ */ a("tr", {
		tabIndex: 0,
		"data-id": report.id,
		class: report.id === view.on ? "on" : void 0,
		children: [
			/* @__PURE__ */ a("td", { children: when(report.at) }),
			/* @__PURE__ */ a("td", {
				class: "clip",
				children: report.text
			}),
			/* @__PURE__ */ a("td", { children: appText(report.app) }),
			/* @__PURE__ */ a("td", {
				class: "n",
				children: report.events.toLocaleString("ko-KR")
			}),
			/* @__PURE__ */ a("td", { children: report.location ? "예" : "아니오" }),
			/* @__PURE__ */ a("td", { children: memberText(report.memberId) })
		]
	})) });
}
function Message() {
	const { text, ok } = view.msg;
	let cls = "msg";
	if (ok != null) cls = ok ? "msg ok" : "msg err";
	return /* @__PURE__ */ a("div", {
		class: cls,
		id: "delMsg",
		role: "status",
		children: text
	});
}
function Detail() {
	const { report } = view;
	const rows = report ? eventRows(report.log) : [];
	return /* @__PURE__ */ a("section", {
		class: "box",
		id: "detail",
		"aria-label": "신고 상세",
		hidden: !view.shown,
		ref: detailRef,
		children: [/* @__PURE__ */ a("h2", {
			id: "dTitle",
			children: view.title
		}), report && /* @__PURE__ */ a(M, { children: [
			/* @__PURE__ */ a("dl", {
				class: "facts",
				id: "dFacts",
				children: facts(report).map(([label, value]) => /* @__PURE__ */ a("div", { children: [/* @__PURE__ */ a("dt", { children: label }), /* @__PURE__ */ a("dd", { children: value })] }))
			}),
			report.memberId != null && /* @__PURE__ */ a("p", {
				class: "note",
				children: /* @__PURE__ */ a("a", {
					href: `/admin/members?id=${report.memberId}`,
					children: [report.memberId, "번 회원 상세 보기"]
				})
			}),
			/* @__PURE__ */ a("h3", { children: "사용자가 쓴 글" }),
			/* @__PURE__ */ a("div", {
				class: "said",
				id: "dText",
				children: report.text
			}),
			/* @__PURE__ */ a("h3", { children: "앱 사용 기록 · 폰 시각 차례" }),
			/* @__PURE__ */ a("div", {
				class: "tw",
				children: /* @__PURE__ */ a("table", {
					class: "events",
					children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
						/* @__PURE__ */ a("th", { children: "폰 시각" }),
						/* @__PURE__ */ a("th", { children: "종류" }),
						/* @__PURE__ */ a("th", { children: "내용" }),
						/* @__PURE__ */ a("th", { children: "좌표" }),
						/* @__PURE__ */ a("th", {
							class: "n",
							children: "되풀이"
						})
					] }) }), /* @__PURE__ */ a("tbody", {
						id: "dEvents",
						children: rows.length ? rows.map((row) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("td", { children: row.time }),
							/* @__PURE__ */ a("td", { children: row.kind }),
							/* @__PURE__ */ a("td", { children: [row.text, row.stack && /* @__PURE__ */ a("pre", {
								class: "stack",
								children: row.stack
							})] }),
							/* @__PURE__ */ a("td", { children: row.place }),
							/* @__PURE__ */ a("td", {
								class: "n",
								children: row.count
							})
						] })) : /* @__PURE__ */ a("tr", { children: /* @__PURE__ */ a("td", {
							colSpan: 5,
							children: "기록이 없어요"
						}) })
					})]
				})
			}),
			/* @__PURE__ */ a("h3", { children: "지우기" }),
			/* @__PURE__ */ a("div", {
				class: "act danger",
				children: [
					/* @__PURE__ */ a("p", { children: "이 신고(글 · 앱 사용 기록)가 서버에서 지워지고 되돌릴 수 없어요. 확인을 위해 신고 번호를 한 번 더 적어 주세요." }),
					/* @__PURE__ */ a("div", {
						class: "row",
						children: [/* @__PURE__ */ a("input", {
							id: "delConfirm",
							placeholder: "신고 번호 다시 입력",
							"aria-label": "확인용 신고 번호",
							value: view.confirm,
							onInput: (event) => set({ confirm: event.currentTarget.value }),
							disabled: view.deleted
						}), /* @__PURE__ */ a("button", {
							class: "btn danger",
							type: "button",
							id: "delBtn",
							disabled: view.deleted,
							onClick: removeReport,
							children: "지우기"
						})]
					}),
					/* @__PURE__ */ a(Message, {})
				]
			})
		] })]
	});
}
function BugReportsPage() {
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("p", {
			class: "login",
			id: "login",
			hidden: !view.login,
			children: ["로그인이 풀렸어요. ", /* @__PURE__ */ a("a", {
				href: "/admin/login.html?next=/admin/bug-reports",
				children: "다시 로그인"
			})]
		}),
		/* @__PURE__ */ a("section", {
			class: "box",
			"aria-label": "신고 목록",
			children: [
				/* @__PURE__ */ a("h2", { children: "버그 신고" }),
				/* @__PURE__ */ a("div", {
					class: "search",
					children: [/* @__PURE__ */ a("select", {
						id: "day",
						"aria-label": "받은 날",
						value: view.day,
						onChange: pickDay,
						children: view.days.map((item) => /* @__PURE__ */ a("option", {
							value: item,
							children: dayText(item)
						}))
					}), /* @__PURE__ */ a("button", {
						class: "btn quiet",
						type: "button",
						id: "reload",
						onClick: loadList,
						children: "다시 보기"
					})]
				}),
				/* @__PURE__ */ a("div", {
					class: "tw",
					children: /* @__PURE__ */ a("table", { children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
						/* @__PURE__ */ a("th", { children: "받은 때" }),
						/* @__PURE__ */ a("th", { children: "글(앞부분)" }),
						/* @__PURE__ */ a("th", { children: "앱" }),
						/* @__PURE__ */ a("th", {
							class: "n",
							children: "사건"
						}),
						/* @__PURE__ */ a("th", { children: "위치" }),
						/* @__PURE__ */ a("th", { children: "회원" })
					] }) }), /* @__PURE__ */ a("tbody", {
						class: "pick",
						id: "list",
						onClick: (event) => pickRow(event.target),
						onKeyDown: (event) => {
							if (event.key === "Enter") pickRow(event.target);
						},
						children: /* @__PURE__ */ a(ReportList, {})
					})] })
				}),
				/* @__PURE__ */ a("div", {
					class: "pager",
					children: [
						/* @__PURE__ */ a("span", {
							id: "pageText",
							children: view.pager.text
						}),
						/* @__PURE__ */ a("button", {
							class: "btn quiet",
							type: "button",
							id: "prev",
							disabled: !view.pager.prev,
							onClick: () => {
								page -= 1;
								loadList();
							},
							children: "이전"
						}),
						/* @__PURE__ */ a("button", {
							class: "btn quiet",
							type: "button",
							id: "next",
							disabled: !view.pager.next,
							onClick: () => {
								page += 1;
								loadList();
							},
							children: "다음"
						})
					]
				}),
				/* @__PURE__ */ a("p", {
					class: "note",
					children: "신고를 열면 좌표 · 회원번호가 보여서 볼 때마다 관리 기록에 남아요. 신고는 받은 날부터 90일 뒤 지워져요."
				})
			]
		}),
		/* @__PURE__ */ a(Detail, {})
	] });
}
main.textContent = "";
set({});
loadList();
