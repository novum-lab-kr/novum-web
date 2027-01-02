import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { api, errorText, readLearning } from "./api.mjs";
import { rowNote } from "./bug_reports_data.mjs";
import { Bars, Lines, Track, vars } from "./charts.mjs";
import { barHeights } from "./charts_data.mjs";
import { mount, useShell } from "./frame.mjs";
import { changeText, count, errorDays, lineErrors, totals } from "./home_data.mjs";
import { lineColor } from "./learning_data.mjs";
import { callLines } from "./status_data.mjs";
import { dayLabel } from "./time.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/home.tsx
function useLoad(read) {
	const shell = useShell();
	const [loaded, setLoaded] = d({
		body: null,
		error: null
	});
	A(() => {
		const load = () => read().then((body) => setLoaded({
			body,
			error: null
		}), (error) => {
			if (!shell.failed(error)) setLoaded((prev) => ({
				...prev,
				error: errorText(error)
			}));
		});
		load();
		const timer = setInterval(() => {
			if (!document.hidden) load();
		}, 6e4);
		return () => clearInterval(timer);
	}, []);
	return loaded;
}
function Card({ title, link, loaded, children }) {
	return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [
			/* @__PURE__ */ a("div", {
				class: "hd",
				children: [/* @__PURE__ */ a("h2", { children: title }), link ? /* @__PURE__ */ a("a", {
					class: "sub",
					href: link[0],
					children: link[1]
				}) : null]
			}),
			loaded.error ? /* @__PURE__ */ a("p", {
				class: "bad",
				role: "alert",
				children: loaded.error
			}) : null,
			loaded.body ? children : loaded.error ? null : /* @__PURE__ */ a("p", {
				class: "sub",
				children: "불러오는 중"
			})
		]
	});
}
var Axis = ({ from, to }) => /* @__PURE__ */ a("div", {
	class: "axis",
	children: [/* @__PURE__ */ a("span", { children: from }), /* @__PURE__ */ a("span", { children: to })]
});
function Problems({ status }) {
	const problems = status.body?.problems ?? [];
	let title = "서버 상태";
	if (status.body) title = problems.length ? `서버 문제 ${problems.length}건` : "서버 문제 없음";
	return /* @__PURE__ */ a(Card, {
		title,
		link: ["/admin/status", "서버 상태 보기"],
		loaded: status,
		children: problems.length ? /* @__PURE__ */ a("ul", {
			class: "rows",
			children: problems.map((problem) => /* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("a", {
				href: "/admin/status",
				children: /* @__PURE__ */ a("b", {
					class: "bad",
					children: problem.text
				})
			}) }, problem.key))
		}) : null
	});
}
function Reports({ recent, summary }) {
	const unseen = recent.body?.unseen ?? 0, fresh = (recent.body?.reports ?? []).filter((report) => !report.seenAt).slice(0, 5);
	const daily = summary.body?.daily ?? [];
	let title = "버그 신고";
	if (recent.body) title = unseen ? `새 버그 신고 ${count(unseen)}건` : "새 버그 신고 없음";
	return /* @__PURE__ */ a(Card, {
		title,
		link: ["/admin/bug-reports", "신고 보기"],
		loaded: recent,
		children: [
			/* @__PURE__ */ a("ul", {
				class: "rows",
				children: fresh.map((report, index) => /* @__PURE__ */ a("li", {
					class: index > 1 ? "pc" : "",
					children: /* @__PURE__ */ a("a", {
						href: `/admin/bug-reports?id=${encodeURIComponent(report.id)}`,
						children: [/* @__PURE__ */ a("b", { children: report.text.slice(0, 80) }), /* @__PURE__ */ a("span", {
							class: "sub",
							children: rowNote({
								...report,
								seenAt: report.at
							})
						})]
					})
				}, report.id))
			}),
			summary.error ? /* @__PURE__ */ a("p", {
				class: "bad",
				children: summary.error
			}) : null,
			daily.length ? /* @__PURE__ */ a(M, { children: [
				/* @__PURE__ */ a("h3", {
					style: { paddingTop: 16 },
					children: [
						"최근 ",
						daily.length,
						"일 신고"
					]
				}),
				/* @__PURE__ */ a(Bars, {
					height: 112,
					values: daily.map((item) => item.count),
					titles: daily.map((item) => `${dayLabel(item.day)} ${item.count}건`),
					label: `최근 ${daily.length}일 버그 신고, 오늘 ${daily.at(-1).count}건`
				}),
				/* @__PURE__ */ a(Axis, {
					from: dayLabel(daily[0].day),
					to: `오늘 ${count(daily.at(-1).count)}건`
				})
			] }) : null
		]
	});
}
function Usage({ overview }) {
	const usage = overview.body?.usage ?? [], today = usage.at(-1), days = usage.slice(-14), week = usage.slice(-7);
	return /* @__PURE__ */ a("div", {
		class: "half",
		children: [/* @__PURE__ */ a(Card, {
			title: today ? `오늘 쓴 회원 ${count(today.members)}명` : "오늘 쓴 회원",
			loaded: overview,
			children: [/* @__PURE__ */ a("p", {
				class: "sub",
				children: "로그인한 회원만 셈"
			}), days.length ? /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a(Bars, {
				values: days.map((item) => item.members),
				titles: days.map((item) => `${dayLabel(item.day)} ${count(item.members)}명`),
				label: `최근 ${days.length}일 날마다 쓴 회원, 오늘 ${today.members}명`
			}), /* @__PURE__ */ a(Axis, {
				from: dayLabel(days[0].day),
				to: "오늘"
			})] }) : null]
		}), /* @__PURE__ */ a(Card, {
			title: today ? `길찾기 ${count(today.routes)}번, 승차권 ${count(today.tickets)}번` : "길찾기와 승차권",
			loaded: overview,
			children: [/* @__PURE__ */ a("p", {
				class: "sub",
				children: "오늘 로그인한 회원만"
			}), week.length ? /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a(Lines, {
				label: `최근 ${week.length}일 길찾기와 승차권 횟수`,
				lines: [{
					name: "길찾기",
					color: "var(--ink)",
					values: week.map((item) => item.routes)
				}, {
					name: "승차권",
					color: "#ef7c1c",
					values: week.map((item) => item.tickets)
				}]
			}), /* @__PURE__ */ a(Axis, {
				from: dayLabel(week[0].day),
				to: "오늘"
			})] }) : null]
		})]
	});
}
function Members({ stats }) {
	const body = stats.body, joined = (body?.daily ?? []).slice(-14);
	const left = new Map((body?.withdraw.daily ?? []).map((item) => [item.day, item.count]));
	const leaves = joined.map((item) => left.get(item.day) ?? 0);
	const tall = barHeights(joined.map((item) => item.count)), deep = barHeights(leaves);
	return /* @__PURE__ */ a(Card, {
		title: body ? `회원 ${count(body.total)}명` : "회원",
		link: ["/admin/members", "회원 보기"],
		loaded: stats,
		children: body ? /* @__PURE__ */ a(M, { children: [
			/* @__PURE__ */ a("p", {
				class: "sub",
				children: [
					"오늘 가입 ",
					count(body.today),
					"명, 탈퇴 ",
					count(body.withdraw.today),
					"명. 30일 가입 ",
					count(body.month),
					"명, 탈퇴 ",
					count(body.withdraw.month),
					"명"
				]
			}),
			/* @__PURE__ */ a("div", {
				class: "pair",
				role: "img",
				"aria-label": `최근 ${joined.length}일 가입은 위 막대, 탈퇴는 아래 막대`,
				children: joined.map((item, index) => /* @__PURE__ */ a("span", {
					title: `${dayLabel(item.day)} 가입 ${item.count}명, 탈퇴 ${leaves[index]}명`,
					children: [/* @__PURE__ */ a("u", { style: vars({ "--i": tall[index] }) }), /* @__PURE__ */ a("s", { style: vars({ "--o": leaves[index] ? deep[index] : 0 }) })]
				}, item.day))
			}),
			/* @__PURE__ */ a(Axis, {
				from: "위 가입, 아래 탈퇴",
				to: "오늘"
			})
		] }) : null
	});
}
function LearningCards({ learning, status }) {
	const days = errorDays(learning.body?.history), last = days.at(-1), errors = lineErrors(learning.body?.replay);
	const low = Math.min(...days.map((item) => item.seconds)), calls = callLines(status.body?.calls ?? []).slice(0, 3);
	return {
		learning: /* @__PURE__ */ a(Card, {
			title: last ? `학습 오차 ${last.seconds}초` : "학습 오차",
			link: ["/admin/learning", "학습 보기"],
			loaded: learning,
			children: last ? /* @__PURE__ */ a(M, { children: [
				/* @__PURE__ */ a("p", {
					class: "sub",
					children: changeText(days)
				}),
				/* @__PURE__ */ a(Lines, {
					floor: Math.max(0, low - 2),
					label: `최근 ${days.length}번 학습 오차 평균, ${days[0].seconds}초에서 ${last.seconds}초`,
					lines: [{
						name: `${last.seconds}초`,
						color: "#00a84d",
						values: days.map((item) => item.seconds)
					}]
				}),
				/* @__PURE__ */ a(Axis, {
					from: `${dayLabel(days[0].day)} ${days[0].seconds}초`,
					to: dayLabel(last.day)
				})
			] }) : /* @__PURE__ */ a("p", {
				class: "sub",
				children: "채점 기록 없음"
			})
		}),
		lines: /* @__PURE__ */ a("section", {
			class: "paper",
			children: [/* @__PURE__ */ a("div", {
				class: "hd",
				children: [/* @__PURE__ */ a("h2", { children: "노선별 오차" }), errors ? /* @__PURE__ */ a("span", {
					class: "sub",
					children: [
						errors.total,
						"칸 중 ",
						errors.passed,
						"칸 통과"
					]
				}) : null]
			}), errors ? /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("div", {
				class: "meters",
				children: errors.lines.map((item) => /* @__PURE__ */ a("div", {
					class: "meter",
					children: [
						/* @__PURE__ */ a("span", { children: [/* @__PURE__ */ a("span", {
							class: "line",
							style: vars({ "--c": lineColor(item.line) }),
							children: item.line
						}), /* @__PURE__ */ a("small", {
							class: "sub block",
							children: item.window
						})] }),
						/* @__PURE__ */ a(Track, {
							share: item.share,
							color: lineColor(item.line),
							goal: item.goal
						}),
						/* @__PURE__ */ a("span", {
							class: item.passed ? "good" : "warn",
							children: item.text
						})
					]
				}, item.line + item.window))
			}), /* @__PURE__ */ a("p", {
				class: "sub",
				style: { paddingTop: 14 },
				children: [
					"열차 90%의 도착 오차. 점선이 기준 ",
					errors.goal,
					"초"
				]
			})] }) : /* @__PURE__ */ a("p", {
				class: "sub",
				children: learning.error ?? (learning.body ? "채점 기록 없음" : "불러오는 중")
			})]
		}),
		calls: /* @__PURE__ */ a(Card, {
			title: "바깥 API 하루 한도",
			link: ["/admin/status", "서버 상태 보기"],
			loaded: status,
			children: /* @__PURE__ */ a("div", {
				class: "meters api",
				children: calls.map((line) => /* @__PURE__ */ a("div", {
					class: "meter",
					children: [
						/* @__PURE__ */ a("span", { children: line.label }),
						/* @__PURE__ */ a(Track, {
							share: line.share ?? 0,
							color: line.level === "bad" ? "#b3261e" : void 0
						}),
						/* @__PURE__ */ a("b", {
							class: line.level === "bad" ? "bad" : "",
							children: line.share == null ? "기록 없음" : `${Math.round(line.share * 100)}%`
						})
					]
				}, line.key))
			})
		})
	};
}
function HomePage() {
	const shell = useShell();
	const status = useLoad(() => api("/status")), recent = useLoad(() => api("/bug-reports/recent?page=1"));
	const summary = useLoad(() => api("/bug-reports/summary")), overview = useLoad(() => api("/overview"));
	const stats = useLoad(() => api("/members/stats")), learning = useLoad(readLearning);
	A(() => {
		if (status.body) shell.count("problems", status.body.problems.length);
	}, [status.body]);
	A(() => {
		if (recent.body) shell.count("reports", recent.body.unseen);
	}, [recent.body]);
	const cards = LearningCards({
		learning,
		status
	});
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("h1", {
			class: "away",
			children: "홈"
		}),
		/* @__PURE__ */ a("div", {
			class: "two",
			children: [/* @__PURE__ */ a("div", {
				class: "col",
				children: [/* @__PURE__ */ a(Problems, { status }), /* @__PURE__ */ a(Reports, {
					recent,
					summary
				})]
			}), /* @__PURE__ */ a("div", {
				class: "col",
				children: [
					/* @__PURE__ */ a(Usage, { overview }),
					/* @__PURE__ */ a("div", {
						class: "half",
						children: [/* @__PURE__ */ a(Members, { stats }), cards.learning]
					}),
					/* @__PURE__ */ a("div", {
						class: "half",
						children: [cards.lines, cards.calls]
					})
				]
			})]
		}),
		/* @__PURE__ */ a(Card, {
			title: "지금까지 쌓인 수",
			loaded: overview,
			children: overview.body ? /* @__PURE__ */ a("ul", {
				class: "rows totals",
				children: totals(overview.body).map((item) => /* @__PURE__ */ a("li", { children: [/* @__PURE__ */ a("b", { children: [
					item.name,
					" ",
					item.value
				] }), /* @__PURE__ */ a("span", {
					class: "sub",
					children: item.note
				})] }, item.name))
			}) : null
		})
	] });
}
mount("home", /* @__PURE__ */ a(HomePage, {}));
