import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useRef as T, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { api, errorText } from "./api.mjs";
import { STALE, dayText, eventRows, facts, latestOnly, memberText, pageInfo, rowNote, terms } from "./bug_reports_data.mjs";
import { Bars, Track } from "./charts.mjs";
import { mount, useShell } from "./frame.mjs";
import { Say, useSend } from "./send.mjs";
import { dayLabel, moment } from "./time.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/bug_reports.tsx
var FIRST_EVENTS = 5;
function Counts({ summary }) {
	const { daily, versions } = summary, most = Math.max(1, ...versions.map((item) => item.count)), today = daily.at(-1);
	return /* @__PURE__ */ a("div", {
		class: "half tight",
		children: [today ? /* @__PURE__ */ a("div", { children: [
			/* @__PURE__ */ a("p", {
				class: "sub",
				children: [
					"최근 ",
					daily.length,
					"일"
				]
			}),
			/* @__PURE__ */ a(Bars, {
				height: 72,
				values: daily.map((item) => item.count),
				titles: daily.map((item) => `${dayLabel(item.day)} ${item.count}건`),
				label: `최근 ${daily.length}일 버그 신고, 오늘 ${today.count}건`
			}),
			/* @__PURE__ */ a("div", {
				class: "axis",
				children: [/* @__PURE__ */ a("span", { children: dayLabel(daily[0].day) }), /* @__PURE__ */ a("span", { children: [
					"오늘 ",
					today.count,
					"건"
				] })]
			})
		] }) : null, versions.length ? /* @__PURE__ */ a("div", { children: [/* @__PURE__ */ a("p", {
			class: "sub",
			children: "앱 버전별"
		}), /* @__PURE__ */ a("div", {
			class: "meters",
			children: versions.slice(0, 3).map((item) => /* @__PURE__ */ a("div", {
				class: "meter",
				children: [
					/* @__PURE__ */ a("span", { children: item.version ?? "기록 없음" }),
					/* @__PURE__ */ a(Track, { share: item.count / most }),
					/* @__PURE__ */ a("span", { children: [item.count.toLocaleString("ko-KR"), "건"] })
				]
			}, item.version))
		})] }) : null]
	});
}
var Facts = ({ rows }) => /* @__PURE__ */ a(M, { children: rows.map(([name, value]) => /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", {
	scope: "row",
	class: "sub",
	style: { width: "34%" },
	children: name
}), /* @__PURE__ */ a("td", {
	class: "l",
	style: { width: "66%" },
	children: value
})] }, name)) });
var Events = ({ rows }) => /* @__PURE__ */ a("table", { children: /* @__PURE__ */ a("tbody", { children: rows.map((row, index) => /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("td", {
	class: row.failed ? "l bad" : "l",
	style: { width: "34%" },
	children: row.time
}), /* @__PURE__ */ a("td", {
	class: row.failed ? "l bad" : "l",
	style: { width: "66%" },
	children: [[
		row.kind,
		row.text,
		row.count
	].filter(Boolean).join(" "), row.stack ? /* @__PURE__ */ a("pre", {
		class: "stack",
		children: row.stack
	}) : null]
})] }, index)) }) });
function Remove({ id, removed }) {
	const { busy, message, send } = useSend();
	const [typed, setTyped] = d("");
	return /* @__PURE__ */ a("details", { children: [/* @__PURE__ */ a("summary", { children: "신고 지우기" }), /* @__PURE__ */ a("form", {
		onSubmit: (event) => {
			event.preventDefault();
			send(typed.trim() === id ? "" : "신고 번호가 맞지 않아요", async () => {
				await api(`/bug-reports/${encodeURIComponent(id)}`, "DELETE");
				removed();
				return "지웠어요";
			});
		},
		children: [
			/* @__PURE__ */ a("p", {
				class: "sub",
				children: "글과 앱 사용 기록이 서버에서 지워지고 되돌릴 수 없어요"
			}),
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "again",
				children: "지우려면 신고 번호를 다시 입력"
			}),
			/* @__PURE__ */ a("input", {
				id: "again",
				autocomplete: "off",
				value: typed,
				onInput: (event) => setTyped(event.currentTarget.value)
			}),
			/* @__PURE__ */ a(Say, { message }),
			/* @__PURE__ */ a("div", {
				class: "acts",
				children: /* @__PURE__ */ a("button", {
					class: "soft bad",
					type: "submit",
					disabled: busy,
					children: "신고 지우기"
				})
			})
		]
	})] });
}
function Detail({ report, removed }) {
	const [all, setAll] = d(false);
	const rows = eventRows(report.log), failed = rows.filter((row) => row.failed), latest = rows.toReversed();
	const places = rows.filter((row) => row.place), shown = all ? latest : latest.slice(0, FIRST_EVENTS);
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("div", {
			class: "hd",
			children: [/* @__PURE__ */ a("h2", { children: ["신고 ", report.id] }), /* @__PURE__ */ a("span", {
				class: "sub",
				children: moment(report.at)
			})]
		}),
		/* @__PURE__ */ a("p", {
			class: "said",
			children: report.text
		}),
		/* @__PURE__ */ a("table", { children: /* @__PURE__ */ a("tbody", { children: [/* @__PURE__ */ a(Facts, { rows: facts(report) }), /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", {
			scope: "row",
			class: "sub",
			children: "회원"
		}), /* @__PURE__ */ a("td", {
			class: "l",
			children: report.memberId == null ? memberText(null) : /* @__PURE__ */ a("a", {
				href: `/admin/members?id=${report.memberId}`,
				children: [memberText(report.memberId), " 회원 상세 보기"]
			})
		})] })] }) }),
		failed.length ? /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("h3", {
			style: { paddingTop: 14 },
			children: [
				"신고 전 실패 ",
				failed.length.toLocaleString("ko-KR"),
				"건"
			]
		}), /* @__PURE__ */ a(Events, { rows: failed.slice(-FIRST_EVENTS).reverse() })] }) : null,
		/* @__PURE__ */ a("details", { children: [
			/* @__PURE__ */ a("summary", { children: [
				"앱 사용 기록 ",
				rows.length.toLocaleString("ko-KR"),
				"건"
			] }),
			rows.length ? /* @__PURE__ */ a(Events, { rows: shown }) : /* @__PURE__ */ a("p", {
				class: "sub",
				children: "기록이 없어요"
			}),
			shown.length < rows.length ? /* @__PURE__ */ a("div", {
				class: "acts",
				children: /* @__PURE__ */ a("button", {
					class: "soft",
					type: "button",
					onClick: () => setAll(true),
					children: [(rows.length - shown.length).toLocaleString("ko-KR"), "건 더 보기"]
				})
			}) : null
		] }),
		/* @__PURE__ */ a("details", { children: [/* @__PURE__ */ a("summary", { children: "좌표와 약관 판" }), /* @__PURE__ */ a("table", { children: /* @__PURE__ */ a("tbody", { children: [
			/* @__PURE__ */ a(Facts, { rows: terms(report) }),
			places.map((row, index) => /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", {
				scope: "row",
				class: "sub",
				children: row.time
			}), /* @__PURE__ */ a("td", {
				class: "l",
				children: row.place
			})] }, index)),
			places.length ? null : /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", {
				scope: "row",
				class: "sub",
				children: "좌표"
			}), /* @__PURE__ */ a("td", {
				class: "l",
				children: "기록 없음"
			})] })
		] }) })] }),
		/* @__PURE__ */ a(Remove, {
			id: report.id,
			removed
		})
	] });
}
function ReportsPage() {
	const shell = useShell();
	const [summary, setSummary] = d(null), [days, setDays] = d([]);
	const [day, setDay] = d(""), [list, setList] = d(null), [listError, setListError] = d(null);
	const [picked, setPicked] = d(null), [report, setReport] = d(null), [detailError, setDetailError] = d(null);
	const opening = T(latestOnly()).current, listing = T(latestOnly()).current;
	const loadSummary = () => {
		api("/bug-reports/summary").then((body) => {
			setSummary(body);
			shell.count("reports", body.unseen);
		}, shell.failed);
		api("/bug-reports?page=1").then((body) => setDays(body.days), shell.failed);
	};
	async function loadList(wanted, page) {
		try {
			const path = wanted ? `/bug-reports?day=${encodeURIComponent(wanted)}&page=${page}` : `/bug-reports/recent?page=${page}`;
			const body = await listing(path, () => api(path));
			if (body !== STALE) {
				setList(body);
				setListError(null);
			}
		} catch (error) {
			if (!shell.failed(error)) setListError(errorText(error));
		}
	}
	async function markSeen(id) {
		try {
			const seen = await api(`/bug-reports/${encodeURIComponent(id)}/seen`, "POST");
			setList((prev) => prev && {
				...prev,
				reports: prev.reports.map((row) => row.id === id ? {
					...row,
					...seen
				} : row)
			});
			loadSummary();
		} catch (error) {
			if (!shell.failed(error)) setDetailError(`봤음으로 표시하지 못했어요. ${errorText(error)}`);
		}
	}
	async function open(id) {
		setPicked(id);
		setReport(null);
		setDetailError(null);
		try {
			const body = await opening(id, () => api(`/bug-reports/${encodeURIComponent(id)}`));
			if (body === STALE) return;
			setReport(body);
			markSeen(id);
		} catch (error) {
			if (!shell.failed(error)) setDetailError(errorText(error));
		}
	}
	const close = () => {
		setPicked(null);
		setReport(null);
		setDetailError(null);
	};
	const refresh = () => {
		loadSummary();
		loadList(day, list?.page ?? 1);
	};
	A(() => {
		loadSummary();
		loadList("", 1);
		const asked = new URLSearchParams(location.search).get("id");
		if (asked) open(asked);
	}, []);
	A(() => {
		document.querySelector("#app").dataset.open = picked ? "yes" : "no";
		if (picked && innerWidth <= 760) scrollTo(0, 0);
	}, [picked]);
	const pager = list && pageInfo(list), thisYear = days[0]?.slice(0, 4);
	return /* @__PURE__ */ a("div", {
		class: "member",
		children: [/* @__PURE__ */ a("section", {
			class: "paper list",
			children: [
				/* @__PURE__ */ a("div", {
					class: "hd",
					children: [/* @__PURE__ */ a("h1", { children: "버그 신고" }), /* @__PURE__ */ a("button", {
						class: "soft",
						type: "button",
						onClick: refresh,
						children: "다시 보기"
					})]
				}),
				summary ? /* @__PURE__ */ a(Counts, { summary }) : null,
				/* @__PURE__ */ a("label", {
					class: "sub",
					for: "day",
					children: "날짜"
				}),
				/* @__PURE__ */ a("select", {
					id: "day",
					value: day,
					onChange: (event) => {
						const wanted = event.currentTarget.value;
						setDay(wanted);
						loadList(wanted, 1);
					},
					children: [/* @__PURE__ */ a("option", {
						value: "",
						children: "모든 날짜"
					}), days.map((item) => /* @__PURE__ */ a("option", {
						value: item,
						children: dayText(item, thisYear)
					}, item))]
				}),
				listError ? /* @__PURE__ */ a("p", {
					class: "bad",
					role: "alert",
					children: listError
				}) : null,
				list ? /* @__PURE__ */ a("ul", {
					class: "rows",
					children: list.reports.map((row) => /* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("a", {
						class: row.id === picked ? "on" : "",
						href: `/admin/bug-reports?id=${encodeURIComponent(row.id)}`,
						onClick: (event) => {
							if (event.metaKey || event.ctrlKey || event.shiftKey) return;
							event.preventDefault();
							open(row.id);
						},
						children: [/* @__PURE__ */ a("b", { children: row.text }), /* @__PURE__ */ a("span", {
							class: "sub",
							children: rowNote(row)
						})]
					}) }, row.id))
				}) : listError ? null : /* @__PURE__ */ a("p", {
					class: "sub",
					children: "불러오는 중"
				}),
				list && !list.reports.length ? /* @__PURE__ */ a("p", {
					class: "note",
					children: "받은 신고가 없어요"
				}) : null,
				pager && (pager.prev || pager.next) ? /* @__PURE__ */ a("div", {
					class: "pager",
					children: [
						/* @__PURE__ */ a("span", {
							class: "sub",
							children: pager.text
						}),
						/* @__PURE__ */ a("button", {
							class: "soft",
							type: "button",
							disabled: !pager.prev,
							onClick: () => loadList(day, list.page - 1),
							children: "이전"
						}),
						/* @__PURE__ */ a("button", {
							class: "soft",
							type: "button",
							disabled: !pager.next,
							onClick: () => loadList(day, list.page + 1),
							children: "다음"
						})
					]
				}) : null
			]
		}), /* @__PURE__ */ a("section", {
			class: "paper detail",
			"aria-label": "신고 상세",
			children: [
				picked ? /* @__PURE__ */ a("button", {
					class: "soft back",
					type: "button",
					onClick: close,
					children: "목록"
				}) : null,
				detailError ? /* @__PURE__ */ a("p", {
					class: "bad",
					role: "alert",
					children: detailError
				}) : null,
				report ? /* @__PURE__ */ a(Detail, {
					report,
					removed: () => {
						close();
						refresh();
					}
				}, report.id) : null,
				picked && !report && !detailError ? /* @__PURE__ */ a("p", {
					class: "sub",
					children: "불러오는 중"
				}) : null,
				picked ? null : /* @__PURE__ */ a("p", {
					class: "sub",
					children: "목록에서 신고를 고르세요"
				}),
				/* @__PURE__ */ a("p", {
					class: "sub",
					style: { paddingTop: 10 },
					children: "열면 관리 기록에 남고, 받은 지 90일 뒤 지워짐"
				})
			]
		})]
	});
}
mount("bug-reports", /* @__PURE__ */ a(ReportsPage, {}));
