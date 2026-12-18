import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Loaded, PeriodTabs, Shell, mount, useApi } from "./parts.mjs";
import { api } from "./api.mjs";
import { counted, monthDay, num } from "./data.mjs";
import { Bars, ChartCard, Legend, Line } from "./charts.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/members.tsx
function MembersPage() {
	const [days, setDays] = d(7);
	const { load, reload } = useApi(() => api.members(days), [days]);
	return /* @__PURE__ */ a(Shell, {
		active: "members",
		title: "회원 통계",
		children: [/* @__PURE__ */ a("div", {
			class: "title-row",
			children: [/* @__PURE__ */ a("h1", { children: "회원 통계" }), /* @__PURE__ */ a(PeriodTabs, {
				days,
				onDays: setDays
			})]
		}), /* @__PURE__ */ a(Loaded, {
			load,
			retry: () => reload(),
			skeleton: 3,
			children: (stats) => {
				if (!stats.days.length) return /* @__PURE__ */ a(Empty, { text: "아직 숫자가 없어요" });
				const list = [...stats.days].reverse();
				const real = list.filter((day) => counted(day.day, stats.countingSince));
				const sum = (pick) => real.reduce((total, day) => total + pick(day), 0);
				const oldFirst = stats.days;
				const labels = oldFirst.map((day) => monthDay(day.day));
				const known = (day, value) => counted(day.day, stats.countingSince) ? value : null;
				const cell = (day, value) => counted(day.day, stats.countingSince) ? num(value) : /* @__PURE__ */ a("span", {
					class: "muted",
					children: "세기 전"
				});
				return /* @__PURE__ */ a(M, { children: [
					/* @__PURE__ */ a("section", {
						class: "stats",
						children: [
							/* @__PURE__ */ a("div", {
								class: "box stat",
								children: [/* @__PURE__ */ a("small", { children: "지금 회원" }), /* @__PURE__ */ a("b", { children: num(stats.members) })]
							}),
							/* @__PURE__ */ a("div", {
								class: "box stat",
								children: [/* @__PURE__ */ a("small", { children: [
									"가입 · ",
									days,
									"일"
								] }), /* @__PURE__ */ a("b", { children: real.length ? num(sum((day) => day.signups)) : "—" })]
							}),
							/* @__PURE__ */ a("div", {
								class: "box stat",
								children: [/* @__PURE__ */ a("small", { children: [
									"계정 삭제 · ",
									days,
									"일"
								] }), /* @__PURE__ */ a("b", { children: real.length ? num(sum((day) => day.deletions)) : "—" })]
							}),
							/* @__PURE__ */ a("div", {
								class: "box stat",
								children: [/* @__PURE__ */ a("small", { children: [
									"내 여행 담기 · ",
									days,
									"일"
								] }), /* @__PURE__ */ a("b", { children: real.length ? num(sum((day) => day.tripAdds)) : "—" })]
							})
						]
					}),
					/* @__PURE__ */ a("div", {
						class: "charts",
						children: [/* @__PURE__ */ a(ChartCard, {
							title: "날짜별 가입 · 삭제",
							children: [/* @__PURE__ */ a(Bars, {
								labels,
								series: [{
									name: "가입",
									tone: "c1",
									values: oldFirst.map((day) => known(day, day.signups))
								}, {
									name: "삭제",
									tone: "c2",
									values: oldFirst.map((day) => known(day, day.deletions))
								}],
								label: `${days}일 날짜별 가입 · 계정 삭제`
							}), /* @__PURE__ */ a(Legend, { items: [
								{
									label: "가입",
									tone: "c1"
								},
								{
									label: "삭제",
									tone: "c2"
								},
								{
									label: "세기 전",
									tone: "not-yet"
								}
							] })]
						}), /* @__PURE__ */ a(ChartCard, {
							title: "날짜별 내 여행 담기",
							children: [/* @__PURE__ */ a(Line, {
								labels,
								values: oldFirst.map((day) => known(day, day.tripAdds)),
								tone: "c3",
								name: "담기",
								label: `${days}일 날짜별 내 여행 담기`
							}), /* @__PURE__ */ a(Legend, { items: [{
								label: "담기",
								tone: "c3"
							}, {
								label: "세기 전",
								tone: "not-yet"
							}] })]
						})]
					}),
					/* @__PURE__ */ a("section", {
						class: "box",
						children: /* @__PURE__ */ a("table", {
							class: "list",
							children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("th", { children: "날짜" }),
								/* @__PURE__ */ a("th", {
									class: "n",
									children: "가입"
								}),
								/* @__PURE__ */ a("th", {
									class: "n",
									children: "삭제"
								}),
								/* @__PURE__ */ a("th", {
									class: "n",
									children: "담기"
								})
							] }) }), /* @__PURE__ */ a("tbody", { children: list.map((day) => /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("td", { children: monthDay(day.day) }),
								/* @__PURE__ */ a("td", {
									class: "n",
									children: cell(day, day.signups)
								}),
								/* @__PURE__ */ a("td", {
									class: "n",
									children: cell(day, day.deletions)
								}),
								/* @__PURE__ */ a("td", {
									class: "n",
									children: cell(day, day.tripAdds)
								})
							] })) })]
						})
					}),
					/* @__PURE__ */ a("p", {
						class: "muted small",
						children: ["회원 한 명씩은 보지 않아요 — 날짜별 숫자만 있어요.", stats.countingSince ? ` ${monthDay(stats.countingSince)}부터 셌어요.` : " 아직 세기 전이에요."]
					})
				] });
			}
		})]
	});
}
mount(/* @__PURE__ */ a(MembersPage, {}));
