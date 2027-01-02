import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { errorText, readLearning } from "./api.mjs";
import { Bars, Lines, Track, vars } from "./charts.mjs";
import { mount, useShell } from "./frame.mjs";
import { BUS_TYPES, CRITERIA, KINDS, busShown, busStep, byLineOrder, collectRows, dashed, events, firstStopLine, fmt, lineColor, lineTiers, meters, openPass, passed, pct, scoreDelta, scoreRows, scoreTitle, scores, seconds, sightings, stopRows, verdictRows } from "./learning_data.mjs";
import { dayLabel, isoMoment } from "./time.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/learning.tsx
var TABS = [
	"판정",
	"예측 오차",
	"배운 값",
	"수집"
];
var WEEK = 7;
var number = (value) => value.toLocaleString("ko-KR");
function Long({ items, first, more, children }) {
	const [all, setAll] = d(false);
	return /* @__PURE__ */ a(M, { children: [children(all ? items : items.slice(0, first)), items.length > first && !all ? /* @__PURE__ */ a("div", {
		class: "acts",
		children: /* @__PURE__ */ a("button", {
			class: "soft",
			type: "button",
			onClick: () => setAll(true),
			children: more
		})
	}) : null] });
}
function Seg({ label, names, value, pick }) {
	return /* @__PURE__ */ a("div", {
		class: "seg",
		role: "group",
		"aria-label": label,
		children: names.map((name) => /* @__PURE__ */ a("button", {
			type: "button",
			"aria-pressed": name === value,
			onClick: () => pick(name),
			children: name
		}, name))
	});
}
var LineName = ({ line }) => /* @__PURE__ */ a("span", {
	class: "line",
	style: vars({ "--c": lineColor(line) }),
	children: line
});
var Value = ({ judged }) => judged.over ? /* @__PURE__ */ a("b", {
	class: "warn",
	children: judged.text
}) : /* @__PURE__ */ a(M, { children: judged.text });
function WeekBars({ days, what }) {
	const week = days.slice(-WEEK), last = week.at(-1);
	if (!last) return null;
	return /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a(Bars, {
		values: week.map((day) => day.count),
		titles: week.map((day) => `${dayLabel(day.date)} ${number(day.count)}건`),
		label: `최근 ${week.length}일 ${what}, 마지막 날 ${fmt(last.count)}건`
	}), /* @__PURE__ */ a("div", {
		class: "axis",
		children: [/* @__PURE__ */ a("span", { children: dayLabel(week[0].date) }), /* @__PURE__ */ a("span", { children: dayLabel(last.date) })]
	})] });
}
function Verdict({ learning }) {
	const last = (learning.replay?.days ?? []).at(-1), criteria = learning.replay?.criteria ?? CRITERIA;
	const windows = last?.windows.filter((win) => win.events) ?? [];
	if (!last || !windows.length) return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [/* @__PURE__ */ a("h2", { children: "오픈 기준" }), /* @__PURE__ */ a("p", {
			class: "sub",
			children: last ? `${dayLabel(dashed(last.day))} 위치 자료가 없어 판정하지 못함` : "아직 판정한 날이 없음. 매일 03:10에 매김"
		})]
	});
	return /* @__PURE__ */ a("div", {
		class: "two",
		children: [/* @__PURE__ */ a("section", {
			class: "paper",
			children: [
				/* @__PURE__ */ a("h2", { children: [
					"오픈 기준 ",
					windows.length,
					"칸 중 ",
					openPass(windows, criteria),
					"칸 통과"
				] }),
				/* @__PURE__ */ a("p", {
					class: "sub",
					children: [
						dayLabel(dashed(last.day)),
						" 열차 90%의 도착 오차. 점선이 기준 ",
						criteria.p90,
						"초"
					]
				}),
				/* @__PURE__ */ a("div", {
					class: "meters",
					children: windows.map((win, index) => {
						const tail = win.arrive?.p90, text = `${win.window} ${seconds(tail)}`;
						return /* @__PURE__ */ a("div", {
							class: "meter",
							children: [
								windows[index - 1]?.line === win.line ? /* @__PURE__ */ a("span", {}) : /* @__PURE__ */ a(LineName, { line: win.line }),
								/* @__PURE__ */ a(Track, {
									share: (tail ?? 0) / (criteria.p90 * 5 / 3),
									color: lineColor(win.line),
									goal: .6
								}),
								tail != null && tail > criteria.p90 ? /* @__PURE__ */ a("b", {
									class: "warn",
									children: text
								}) : /* @__PURE__ */ a("span", { children: text })
							]
						}, `${win.line} ${win.window}`);
					})
				})
			]
		}), /* @__PURE__ */ a("section", {
			class: "paper",
			children: [
				/* @__PURE__ */ a("h2", { children: windows.every((win) => passed(win, criteria)) ? "모두 통과" : "못 미친 칸부터" }),
				/* @__PURE__ */ a("p", {
					class: "sub",
					children: [
						"치우침 ±",
						criteria.bias,
						"초, 가운데 ",
						criteria.absMedian,
						"초, 90% ",
						criteria.p90,
						"초 안이고 역 사이에서 10초 넘는 멈춤이 ",
						criteria.stalls ? `${criteria.stalls}번 이하면` : "없으면",
						" 통과"
					]
				}),
				/* @__PURE__ */ a("div", {
					class: "wide",
					children: /* @__PURE__ */ a("table", {
						class: "verdict",
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:15%",
								children: "노선"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								class: "l",
								style: "width:11%",
								children: "판정"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:8%",
								children: "열차"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:11%",
								children: "도착 치우침"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:14%",
								children: "도착 가운데, 90%"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:11%",
								children: "출발 치우침"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:14%",
								children: "출발 가운데, 90%"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:7%",
								children: "멈춤"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:9%",
								children: "맞춘 사건"
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: verdictRows(windows, criteria).map((row) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "row",
								children: row.name.split(" ").map((word, index) => /* @__PURE__ */ a("span", {
									class: index ? "sub block" : "",
									children: word
								}, word))
							}),
							/* @__PURE__ */ a("td", {
								class: row.passed ? "l good" : "l warn",
								children: row.passed ? "통과" : "못 미침"
							}),
							/* @__PURE__ */ a("td", { children: row.trains }),
							row.cells.map((cell) => /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a(Value, { judged: cell.bias }) }), /* @__PURE__ */ a("td", { children: [
								/* @__PURE__ */ a(Value, { judged: cell.middle }),
								", ",
								/* @__PURE__ */ a(Value, { judged: cell.tail })
							] })] })),
							/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a(Value, { judged: row.stalls }) }),
							/* @__PURE__ */ a("td", { children: row.matched })
						] }, row.name)) })]
					})
				}),
				/* @__PURE__ */ a("details", { children: [/* @__PURE__ */ a("summary", { children: "판정하는 방법" }), /* @__PURE__ */ a("p", {
					class: "sub",
					style: { paddingBottom: 12 },
					children: "날마다 노선별 출근, 평시, 퇴근 30분을 그날 쓰던 학습 값으로 다시 그려, 위치 자료가 나중에 알려 준 도착 · 출발 시각과 견준다. +는 슝이 늦은 것. 위치 자료의 도착은 실제로 서는 때보다 조금 이를 수 있어 치우침은 실제 탑승 비교와 함께 본다."
				})] })
			]
		})]
	});
}
function Errors({ learning }) {
	const history = learning.history ?? [], list = scores(history), last = list.at(-1), week = list.slice(-WEEK), rows = scoreRows(history);
	const values = week.flatMap((item) => item.cur == null ? [item.cand] : [item.cand, item.cur]), tail = last?.kinds.p90, means = last?.kinds.means;
	return /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("section", {
		class: "paper",
		children: [/* @__PURE__ */ a("h2", { children: last ? scoreTitle(last) : "예측 오차" }), last ? /* @__PURE__ */ a(M, { children: [
			/* @__PURE__ */ a("p", {
				class: "sub",
				children: [
					dayLabel(last.day),
					" 채점. ",
					scoreDelta(last)
				]
			}),
			/* @__PURE__ */ a(Lines, {
				floor: Math.floor(Math.min(...values)) - 1,
				label: `최근 ${week.length}일 예측 오차 평균, ${week[0].cand}초에서 ${last.cand}초`,
				lines: [{
					name: "쓰던 값",
					color: "var(--sub)",
					values: week.map((item) => item.cur)
				}, {
					name: `새 값 ${last.cand}초`,
					color: "#00a84d",
					values: week.map((item) => item.cand)
				}]
			}),
			/* @__PURE__ */ a("div", {
				class: "axis",
				children: [/* @__PURE__ */ a("span", { children: [
					dayLabel(week[0].day),
					" ",
					week[0].cand,
					"초"
				] }), /* @__PURE__ */ a("span", { children: dayLabel(last.day) })]
			}),
			/* @__PURE__ */ a("p", {
				class: "note",
				children: [
					"열차 움직임 ",
					number(last.n ?? 0),
					"건의 절반은 ",
					seconds(last.kinds.all),
					" 안쪽",
					tail == null ? "" : `, 90%는 ${seconds(tail)} 안쪽`,
					"으로 맞힘. ",
					means ? `평균은 ${KINDS.filter(([kind]) => means[kind] != null).map(([kind, name]) => `${name} ${seconds(means[kind])}`).join(", ")}.` : ""
				]
			})
		] }) : /* @__PURE__ */ a("p", {
			class: "sub",
			children: "채점 기록 없음"
		})]
	}), rows.length ? /* @__PURE__ */ a("section", {
		class: "paper",
		children: [
			/* @__PURE__ */ a("h2", { children: "날마다 채점한 오차" }),
			/* @__PURE__ */ a("p", {
				class: "sub",
				children: "쓰던 값→새로 배운 값. 마지막 칸만 평균이고 나머지는 중앙값"
			}),
			/* @__PURE__ */ a(Long, {
				items: rows,
				first: WEEK,
				more: "이전 날 더 보기",
				children: (shown) => /* @__PURE__ */ a("div", {
					class: "wide",
					children: /* @__PURE__ */ a("table", {
						class: "cards daily",
						style: "min-width:860px",
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:12%",
								children: "채점한 날"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:12%",
								children: "건수"
							}),
							KINDS.map(([, name]) => /* @__PURE__ */ a("th", {
								scope: "col",
								children: name
							}, name)),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:13%",
								children: "전체 중앙값"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:13%",
								children: "전체 평균"
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: shown.map((row) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "row",
								children: dayLabel(row.day)
							}),
							/* @__PURE__ */ a("td", { children: row.count }),
							row.cells.map((cell) => /* @__PURE__ */ a("td", { children: cell })),
							/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a("b", { children: row.mean }) })
						] }, row.day)) })]
					})
				})
			}),
			/* @__PURE__ */ a("p", {
				class: "note",
				children: "채점하는 열차가 날마다 달라 날짜끼리는 난이도도 섞인다. 나아졌는지는 같은 날의 두 값으로 본다."
			})
		]
	}) : null] });
}
var percent = (pace) => {
	const value = pct(pace);
	return `${value > 0 ? "+" : ""}${value}%`;
};
function Learned({ value, fallback, show }) {
	if (value != null) return /* @__PURE__ */ a(M, { children: show(value) });
	return /* @__PURE__ */ a("span", {
		class: "sub",
		children: fallback == null ? "–" : show(fallback)
	});
}
function Stops({ learning }) {
	const latest = learning.latest ?? {}, stations = latest.stations ?? {};
	const lines = Object.keys(stations).filter((line) => stations[line].length).sort(byLineOrder);
	const [picked, setPicked] = d(null);
	if (!lines.length) return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [/* @__PURE__ */ a("h2", { children: "역별 머무는 시간" }), /* @__PURE__ */ a("p", {
			class: "sub",
			children: "기록 없음"
		})]
	});
	const line = picked ?? firstStopLine(latest, lines), { rows, summary } = stopRows(latest, line);
	const own = rows.filter((row) => row.own).sort((left, right) => right.use - left.use).slice(0, 5), most = Math.max(1, ...own.map((row) => row.use));
	return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [
			/* @__PURE__ */ a("h2", { children: "역별 머무는 시간" }),
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "line",
				children: "노선"
			}),
			/* @__PURE__ */ a("select", {
				id: "line",
				value: line,
				onChange: (event) => setPicked(event.currentTarget.value),
				children: lines.map((name) => /* @__PURE__ */ a("option", {
					value: name,
					children: name
				}, name))
			}),
			/* @__PURE__ */ a("p", {
				class: "note",
				children: summary
			}),
			own.length ? /* @__PURE__ */ a("div", {
				class: "meters",
				children: own.map((row) => /* @__PURE__ */ a("div", {
					class: "meter",
					children: [
						/* @__PURE__ */ a("span", { children: row.name }),
						/* @__PURE__ */ a(Track, {
							share: row.use / most,
							color: lineColor(line)
						}),
						/* @__PURE__ */ a("b", { children: [row.use, "초"] })
					]
				}, row.name))
			}) : null,
			/* @__PURE__ */ a(Long, {
				items: rows,
				first: 8,
				more: `${rows.length}개 역 모두 보기`,
				children: (shown) => /* @__PURE__ */ a("div", {
					class: "wide",
					children: /* @__PURE__ */ a("table", {
						style: "min-width:400px",
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:26%",
								children: "역"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:18%",
								children: "잰 횟수"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:15%",
								children: "잰 시간"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:15%",
								children: "지도 값"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "상태"
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: shown.map((row) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "row",
								children: row.name
							}),
							/* @__PURE__ */ a("td", { children: !row.times && row.runs ? /* @__PURE__ */ a("span", {
								class: "sub",
								children: ["도착 ", number(row.runs)]
							}) : number(row.times) }),
							/* @__PURE__ */ a("td", { children: seconds(row.sec) }),
							/* @__PURE__ */ a("td", { children: row.own ? /* @__PURE__ */ a("b", { children: [row.use, "초"] }) : /* @__PURE__ */ a("span", {
								class: "sub",
								children: [row.use, "초"]
							}) }),
							/* @__PURE__ */ a("td", {
								class: row.status[0],
								children: row.status[1]
							})
						] }, row.name)) })]
					})
				})
			}, line),
			/* @__PURE__ */ a("details", { children: [/* @__PURE__ */ a("summary", { children: "배우는 방법" }), /* @__PURE__ */ a("p", {
				class: "sub",
				style: { paddingBottom: 12 },
				children: "지난 8일 동안 도착해서 출발할 때까지를 잰 값. 30번 넘게 재고 노선 평균과 5초 넘게 다른 역만 따로 배우고 나머지는 노선 평균을 쓴다. 출발 신호가 없는 역(코레일 구간)은 다음 역에 얼마나 늦게 닿는지로 추정해 다음 구간의 시간표 오차도 섞인다. 지도 값은 30~180초 안으로 자른다."
			})] })
		]
	});
}
function Values({ learning }) {
	const latest = learning.latest ?? {}, fallback = latest.default ?? {}, tiers = lineTiers(latest, learning.history ?? []);
	const all = tiers.flatMap((tier) => tier.lines.map((item) => ({
		...item,
		tier
	}))).sort((left, right) => byLineOrder(left.line, right.line));
	if (!all.length) return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [/* @__PURE__ */ a("h2", { children: "배운 값" }), /* @__PURE__ */ a("p", {
			class: "sub",
			children: "기록 없음"
		})]
	});
	return /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("section", {
		class: "paper",
		children: [/* @__PURE__ */ a("h2", { children: [
			"노선 ",
			all.length,
			"개 중 ",
			tiers[0].lines.length,
			"개를 충분히 배움"
		] }), /* @__PURE__ */ a("div", {
			class: "states",
			children: [...tiers].reverse().map((tier) => /* @__PURE__ */ a("div", { children: [
				/* @__PURE__ */ a("h3", { children: [
					tier.name,
					" ",
					tier.lines.length
				] }),
				/* @__PURE__ */ a("span", {
					class: "sub",
					children: tier.hint
				}),
				/* @__PURE__ */ a("p", { children: tier.lines.map(({ line }) => /* @__PURE__ */ a(LineName, { line }, line)) })
			] }, tier.name))
		})]
	}), /* @__PURE__ */ a("div", {
		class: "half learned",
		children: [/* @__PURE__ */ a("section", {
			class: "paper",
			children: [
				/* @__PURE__ */ a("h2", { children: "노선별 배운 값" }),
				/* @__PURE__ */ a("p", {
					class: "sub",
					children: "속도는 시간표 대비(+는 느림). 흐린 값은 기록이 모자라 쓰는 기본값"
				}),
				/* @__PURE__ */ a(Long, {
					items: all,
					first: 9,
					more: `나머지 ${all.length - 9}개 노선 보기`,
					children: (shown) => /* @__PURE__ */ a("div", {
						class: "wide",
						children: /* @__PURE__ */ a("table", {
							style: "min-width:640px",
							children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("th", {
									scope: "col",
									style: "width:21%",
									children: "노선"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									class: "l",
									style: "width:15%",
									children: "상태"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "속도"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "출퇴근"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "머무름"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "진입→도착"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "배운 역"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "잰 구간"
								})
							] }) }), /* @__PURE__ */ a("tbody", { children: shown.map(({ line, values, count, tier }) => /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("th", {
									scope: "row",
									children: /* @__PURE__ */ a(LineName, { line })
								}),
								/* @__PURE__ */ a("td", {
									class: `l ${tier.cls}`,
									children: tier.name
								}),
								/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a(Learned, {
									value: values.pace,
									fallback: fallback.pace,
									show: percent
								}) }),
								/* @__PURE__ */ a("td", { children: values.rushPace == null ? /* @__PURE__ */ a("span", {
									class: "sub",
									children: "평소대로"
								}) : percent(values.rushPace) }),
								/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a(Learned, {
									value: values.zone,
									fallback: fallback.zone,
									show: seconds
								}) }),
								/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a(Learned, {
									value: values.approach,
									fallback: fallback.approach,
									show: seconds
								}) }),
								/* @__PURE__ */ a("td", { children: Object.keys(values.stops ?? {}).length || "–" }),
								/* @__PURE__ */ a("td", { children: number(count) })
							] }, line)) })]
						})
					})
				})
			]
		}), /* @__PURE__ */ a(Stops, { learning })]
	})] });
}
var FEEDS = [["samples", "도착정보"], ["position", "열차 위치"]];
function Collected({ learning, days }) {
	const last = days.at(-1), total = days.reduce((sum, day) => sum + sightings(day), 0), used = days.reduce((sum, day) => sum + events(day), 0);
	if (!last) return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [/* @__PURE__ */ a("h2", { children: "수집" }), /* @__PURE__ */ a("p", {
			class: "sub",
			children: "기록 없음"
		})]
	});
	return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [
			/* @__PURE__ */ a("h2", { children: [
				"하루 ",
				fmt(sightings(last)),
				" 건, ",
				days.length,
				"일 동안 ",
				fmt(total),
				" 건"
			] }),
			/* @__PURE__ */ a("p", {
				class: "sub",
				children: [
					"새로 본 열차 움직임 수. 학습에 쓰인 비율 ",
					total ? Math.round(used / total * 100) : 0,
					"%(",
					fmt(used),
					" 건)"
				]
			}),
			/* @__PURE__ */ a(WeekBars, {
				days: days.map((day) => ({
					date: day.date,
					count: sightings(day)
				})),
				what: "새로 본 열차 움직임"
			}),
			/* @__PURE__ */ a(Long, {
				items: collectRows(days, learning.history ?? []),
				first: WEEK,
				more: "이전 날 더 보기",
				children: (shown) => /* @__PURE__ */ a("div", {
					class: "wide",
					children: /* @__PURE__ */ a("table", {
						style: "min-width:860px",
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:13%",
								children: "날짜"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "도착정보"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "열차 위치"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "새 움직임"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "학습용"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:19%",
								children: "채점 평균"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:12%",
								children: "결과"
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: shown.map((row) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "row",
								children: dayLabel(row.day)
							}),
							/* @__PURE__ */ a("td", { children: row.arrivals }),
							/* @__PURE__ */ a("td", { children: row.positions }),
							/* @__PURE__ */ a("td", { children: row.moves }),
							/* @__PURE__ */ a("td", { children: row.used }),
							/* @__PURE__ */ a("td", { children: row.score }),
							/* @__PURE__ */ a("td", {
								class: row.result === "반영" ? "good" : "",
								children: row.result
							})
						] }, row.day)) })]
					})
				})
			}),
			/* @__PURE__ */ a("details", { children: [
				/* @__PURE__ */ a("summary", { children: "도착정보와 열차 위치 따로 보기" }),
				/* @__PURE__ */ a("p", {
					class: "sub",
					children: "새 움직임은 같은 열차가 같은 역 · 상태로 되풀이된 것을 뺀 수, 학습용은 그중 자기 시각이 있어 시간을 잴 수 있는 수"
				}),
				/* @__PURE__ */ a("div", {
					class: "wide",
					children: /* @__PURE__ */ a("table", {
						style: "min-width:640px",
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "날짜"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								class: "l",
								children: "자료"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "받은 기록"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "새 움직임"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "학습용"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "열차 수"
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: [...days].reverse().flatMap((day) => FEEDS.map(([key, name], index) => {
							const feed = day[key] ?? {};
							return /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("th", {
									scope: "row",
									children: index ? "" : dayLabel(day.date)
								}),
								/* @__PURE__ */ a("td", {
									class: "l",
									children: name
								}),
								/* @__PURE__ */ a("td", { children: number(feed.records ?? 0) }),
								/* @__PURE__ */ a("td", { children: number(feed.sightings ?? 0) }),
								/* @__PURE__ */ a("td", { children: number(feed.event ?? 0) }),
								/* @__PURE__ */ a("td", { children: number(feed.trains ?? 0) })
							] }, `${day.date} ${key}`);
						})) })]
					})
				})
			] })
		]
	});
}
function BusErrors({ bus }) {
	const list = (bus.scores ?? []).filter((item) => item.results?.pace), shown = busShown(list), learned = bus.pace?.routes ?? [];
	const ways = [
		["배운 빠르기", "pace"],
		["최근 속도", "recent"],
		["그대로 둠", "none"]
	];
	const most = Math.max(1, ...ways.map(([, key]) => shown?.results[key]?.gap30?.meanAbs ?? 0));
	return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [
			/* @__PURE__ */ a("h2", { children: shown ? `거리 오차 평균 ${meters(shown.results.pace.gap30)}` : "거리 오차" }),
			shown ? /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("p", {
				class: "sub",
				children: [
					dayLabel(shown.date),
					" 배운 노선 ",
					shown.trainedRoutes ?? 0,
					"개, 30초마다 받을 때 그린 자리와 실제 자리의 거리"
				]
			}), /* @__PURE__ */ a("div", {
				class: "meters",
				children: ways.map(([name, key]) => /* @__PURE__ */ a("div", {
					class: "meter",
					children: [
						/* @__PURE__ */ a("span", { children: name }),
						/* @__PURE__ */ a(Track, { share: (shown.results[key]?.gap30?.meanAbs ?? 0) / most }),
						/* @__PURE__ */ a("span", { children: meters(shown.results[key]?.gap30) })
					]
				}, key))
			})] }) : /* @__PURE__ */ a("p", {
				class: "sub",
				children: list.length || learned.length ? "채점할 기록이 더 쌓여야 함" : "아직 배우기 전이라 채점 없음"
			}),
			learned.length ? /* @__PURE__ */ a("details", { children: [
				/* @__PURE__ */ a("summary", { children: [
					"배운 노선 ",
					learned.length,
					"개"
				] }),
				/* @__PURE__ */ a("p", {
					class: "sub",
					children: [bus.pace?.days ?? 0, "일 기록으로 배움. 지도는 이 노선을 그 시간대에 배운 빠르기로, 나머지는 최근 2분 속도로 앞질러 그린다"]
				}),
				/* @__PURE__ */ a("ul", {
					class: "rows",
					children: [...learned].sort((left, right) => right.hours - left.hours).map((route) => /* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("div", {
						class: "hd",
						children: [/* @__PURE__ */ a("b", { children: [/* @__PURE__ */ a("span", {
							class: "key",
							style: vars({ "--c": route.color || "#888" })
						}), route.name] }), /* @__PURE__ */ a("span", {
							class: "sub",
							children: [route.hours, "시간대"]
						})]
					}) }, route.name))
				})
			] }) : null
		]
	});
}
function BusScores({ bus }) {
	const list = (bus.scores ?? []).filter((item) => item.results?.pace).reverse();
	if (!list.length) return null;
	return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [
			/* @__PURE__ */ a("h2", { children: "날마다 채점한 거리 오차" }),
			/* @__PURE__ */ a(Long, {
				items: list,
				first: WEEK,
				more: "이전 날 더 보기",
				children: (shown) => /* @__PURE__ */ a("div", {
					class: "wide",
					children: /* @__PURE__ */ a("table", {
						style: "min-width:760px",
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "채점한 날"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "배운 노선"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "그대로 둠"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "최근 속도"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "배운 빠르기"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: "width:26%",
								children: "드물게 받을 때 최근 속도→배운 빠르기"
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: shown.map(({ date, trainedRoutes, results }) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "row",
								children: dayLabel(date)
							}),
							/* @__PURE__ */ a("td", { children: [trainedRoutes ?? 0, "개"] }),
							/* @__PURE__ */ a("td", { children: meters(results.none?.gap30) }),
							/* @__PURE__ */ a("td", { children: meters(results.recent?.gap30) }),
							/* @__PURE__ */ a("td", { children: /* @__PURE__ */ a("b", { children: meters(results.pace?.gap30) }) }),
							/* @__PURE__ */ a("td", { children: results.pace?.["gap60+"]?.n ? `${meters(results.recent?.["gap60+"])}→${meters(results.pace["gap60+"])}` : "–" })
						] }, date)) })]
					})
				})
			}),
			/* @__PURE__ */ a("details", { children: [/* @__PURE__ */ a("summary", { children: "채점하는 방법" }), /* @__PURE__ */ a("p", {
				class: "sub",
				style: { paddingBottom: 12 },
				children: "그날 받은 버스 위치를 화면처럼 다시 그려 1초마다 거리를 잰다. 배운 빠르기는 그 전날까지의 기록으로만 배운 값이다. 드물게는 1분 넘게 띄엄띄엄 받는 노선이다. 실제 자리는 받은 위치 사이를 이은 값이라 신호나 정류장에서 선 것이 빠져 실제 오차는 조금 더 크다. 배운 노선이 그날 다닌 노선과 겹친 만큼만 매긴다."
			})] })
		]
	});
}
var STEPS = [
	"기록 모으기",
	"구간마다 배우기",
	"날마다 채점"
];
function BusLearning({ bus, today }) {
	const days = (bus.days ?? []).filter((day) => day.date < today), last = days.at(-1), routes = bus.routes ?? [], step = busStep(bus);
	const rows = days.reduce((sum, day) => sum + day.rows, 0), calls = days.reduce((sum, day) => sum + day.calls, 0);
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("div", {
			class: "half",
			children: [/* @__PURE__ */ a("section", {
				class: "paper",
				children: [
					/* @__PURE__ */ a("h2", { children: [
						"버스는 3단계 중 ",
						step,
						"단계, ",
						STEPS[step - 1]
					] }),
					/* @__PURE__ */ a("p", {
						class: "sub",
						children: [last ? `하루 ${fmt(last.rows)} 건, ${days.length}일 동안 ${fmt(rows)} 건(${fmt(calls)}번 부름), 모은 노선 ${routes.length}개` : "모은 기록 없음. 오늘 모은 기록은 내일 03:10에 들어옴", step === 1 && last ? `. 7일 중 ${Math.min(days.length, 7)}일 모음` : ""]
					}),
					/* @__PURE__ */ a(WeekBars, {
						days: days.map((day) => ({
							date: day.date,
							count: day.rows
						})),
						what: "모은 버스 기록"
					})
				]
			}), /* @__PURE__ */ a(BusErrors, { bus })]
		}),
		/* @__PURE__ */ a(BusScores, { bus }),
		/* @__PURE__ */ a("section", {
			class: "paper",
			children: [
				/* @__PURE__ */ a("h2", { children: "노선별 수집" }),
				/* @__PURE__ */ a("p", {
					class: "sub",
					children: "05~24시에 번갈아 부르고, 지도에서 누가 버스를 보고 있으면 잠깐 쉼"
				}),
				routes.length ? /* @__PURE__ */ a(Long, {
					items: routes,
					first: 10,
					more: `나머지 ${routes.length - 10}개 노선 보기`,
					children: (shown) => /* @__PURE__ */ a("div", {
						class: "wide",
						children: /* @__PURE__ */ a("table", {
							style: "min-width:520px",
							children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "노선"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									class: "l",
									children: "종류"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "부른 횟수"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "본 버스"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									children: "모은 날"
								})
							] }) }), /* @__PURE__ */ a("tbody", { children: shown.map((route) => /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("th", {
									scope: "row",
									children: [/* @__PURE__ */ a("span", {
										class: "key",
										style: vars({ "--c": route.color || "#888" })
									}), route.name]
								}),
								/* @__PURE__ */ a("td", {
									class: "l",
									children: BUS_TYPES[route.type ?? ""] ?? "–"
								}),
								/* @__PURE__ */ a("td", { children: number(route.calls) }),
								/* @__PURE__ */ a("td", { children: [number(route.buses), "대"] }),
								/* @__PURE__ */ a("td", { children: [route.days, "일"] })
							] }, route.name)) })]
						})
					})
				}) : /* @__PURE__ */ a("p", {
					class: "sub",
					children: "모은 노선 없음"
				}),
				days.length ? /* @__PURE__ */ a("details", { children: [/* @__PURE__ */ a("summary", { children: "날짜별 수집" }), /* @__PURE__ */ a("div", {
					class: "wide",
					children: /* @__PURE__ */ a("table", {
						style: "min-width:520px",
						children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "날짜"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "부른 횟수"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "받은 기록"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "본 버스"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								children: "노선"
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: [...days].reverse().map((day) => /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "row",
								children: dayLabel(day.date)
							}),
							/* @__PURE__ */ a("td", { children: number(day.calls) }),
							/* @__PURE__ */ a("td", { children: number(day.rows) }),
							/* @__PURE__ */ a("td", { children: [number(day.buses), "대"] }),
							/* @__PURE__ */ a("td", { children: [day.routes, "개"] })
						] }, day.date)) })]
					})
				})] }) : null
			]
		})
	] });
}
var startsBus = () => new URLSearchParams(location.search).get("tab") === "bus" || location.hash === "#bus";
function LearningPage() {
	const shell = useShell();
	const [learning, setLearning] = d(null);
	const [error, setError] = d(null);
	const [kind, setKind] = d(startsBus() ? "버스" : "지하철");
	const [tab, setTab] = d("판정");
	A(() => {
		readLearning().then(setLearning, (cause) => {
			if (!shell.failed(cause)) setError(errorText(cause));
		});
	}, []);
	const pickKind = (next) => {
		setKind(next);
		history.replaceState(null, "", next === "버스" ? "?tab=bus" : location.pathname);
	};
	const today = (learning?.generatedAt ?? "").slice(0, 10), days = (learning?.days ?? []).filter((day) => day.date < today);
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("div", {
			class: "title",
			children: [/* @__PURE__ */ a("div", {
				class: "acts",
				style: {
					padding: 0,
					alignItems: "center"
				},
				children: [/* @__PURE__ */ a("h1", { children: "학습" }), /* @__PURE__ */ a(Seg, {
					label: "교통",
					names: ["지하철", "버스"],
					value: kind,
					pick: pickKind
				})]
			}), kind === "지하철" ? /* @__PURE__ */ a(Seg, {
				label: "학습 내용",
				names: TABS,
				value: tab,
				pick: (name) => setTab(name)
			}) : null]
		}),
		error ? /* @__PURE__ */ a("p", {
			class: "paper bad",
			role: "alert",
			children: error
		}) : null,
		learning ? /* @__PURE__ */ a(M, { children: [
			kind === "버스" ? /* @__PURE__ */ a(BusLearning, {
				bus: learning.bus ?? {},
				today
			}) : null,
			kind === "지하철" && tab === "판정" ? /* @__PURE__ */ a(Verdict, { learning }) : null,
			kind === "지하철" && tab === "예측 오차" ? /* @__PURE__ */ a(Errors, { learning }) : null,
			kind === "지하철" && tab === "배운 값" ? /* @__PURE__ */ a(Values, { learning }) : null,
			kind === "지하철" && tab === "수집" ? /* @__PURE__ */ a(Collected, {
				learning,
				days
			}) : null,
			/* @__PURE__ */ a("p", {
				class: "sub",
				children: [isoMoment(learning.generatedAt), " 채점. 매일 03:10에 한 번 바뀌고 오늘 기록은 내일 들어옴"]
			})
		] }) : error ? null : /* @__PURE__ */ a("p", {
			class: "sub",
			children: "불러오는 중"
		})
	] });
}
mount("learning", /* @__PURE__ */ a(LearningPage, {}));
