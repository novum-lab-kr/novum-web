import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useRef as T, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { api, errorText } from "./api.mjs";
import { STALE, latestOnly } from "./bug_reports_data.mjs";
import { Lines, vars } from "./charts.mjs";
import { mount, useShell } from "./frame.mjs";
import { avatarText, consentLine, consentText, developerAct, facts, lastText, logLine, pageInfo, placeRow, provider, shares, ticketLine, withdrawName } from "./members_data.mjs";
import { Say, useSend } from "./send.mjs";
import { dayLabel, moment } from "./time.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/members.tsx
var count = (value) => value.toLocaleString("ko-KR");
function Shares({ title, items, empty }) {
	const filled = items.filter((item) => item.count > 0);
	return /* @__PURE__ */ a("section", {
		class: "paper",
		children: [
			/* @__PURE__ */ a("h2", { children: title }),
			filled.length ? /* @__PURE__ */ a("div", {
				class: "share",
				role: "img",
				"aria-label": filled.map((item) => `${item.name} ${item.count}명`).join(", "),
				children: filled.map((item) => /* @__PURE__ */ a("u", { style: vars({
					"--v": item.count,
					"--c": item.color
				}) }, item.name))
			}) : null,
			items.map((item) => /* @__PURE__ */ a("p", { children: [
				/* @__PURE__ */ a("span", {
					class: "key",
					style: vars({ "--c": item.color })
				}),
				item.name,
				" ",
				count(item.count)
			] }, item.name)),
			items.length ? null : /* @__PURE__ */ a("p", {
				class: "sub",
				children: empty
			})
		]
	});
}
function Stats({ stats }) {
	const { withdraw: out, daily } = stats, first = daily[0];
	const left = new Map(out.daily.map((item) => [item.day, item.count]));
	return /* @__PURE__ */ a("div", {
		class: "three after",
		children: [
			/* @__PURE__ */ a("section", {
				class: "paper",
				children: [
					/* @__PURE__ */ a("div", {
						class: "hd",
						children: [/* @__PURE__ */ a("h2", { children: [
							"회원 ",
							count(stats.total),
							"명"
						] }), /* @__PURE__ */ a("span", {
							class: "sub",
							children: [
								"최근 ",
								daily.length,
								"일"
							]
						})]
					}),
					/* @__PURE__ */ a("p", {
						class: "sub",
						children: [
							"가입 오늘 ",
							count(stats.today),
							", 7일 ",
							count(stats.week),
							", 30일 ",
							count(stats.month),
							". 탈퇴 오늘 ",
							count(out.today),
							", 7일 ",
							count(out.week),
							", 30일 ",
							count(out.month),
							", 모두 ",
							count(out.total)
						]
					}),
					first ? /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a(Lines, {
						label: `최근 ${daily.length}일 날마다 가입과 탈퇴. 오늘 가입 ${stats.today}명, 탈퇴 ${out.today}명`,
						lines: [{
							name: `가입 ${stats.today}`,
							color: "var(--ink)",
							values: daily.map((item) => item.count)
						}, {
							name: `탈퇴 ${out.today}`,
							color: "#ef7c1c",
							values: daily.map((item) => left.get(item.day) ?? 0)
						}]
					}), /* @__PURE__ */ a("div", {
						class: "axis",
						children: [/* @__PURE__ */ a("span", { children: dayLabel(first.day) }), /* @__PURE__ */ a("span", { children: "오늘" })]
					})] }) : null
				]
			}),
			/* @__PURE__ */ a(Shares, {
				title: "로그인 방법",
				items: shares(stats.providers, (item) => provider(item.provider)),
				empty: "아직 회원 없음"
			}),
			/* @__PURE__ */ a(Shares, {
				title: "탈퇴 사유",
				items: shares(out.reasons, (item) => withdrawName(item.reason)),
				empty: "아직 탈퇴 없음"
			})
		]
	});
}
function Photo({ id }) {
	const [state, setState] = d("hidden");
	if (state === "failed") return /* @__PURE__ */ a("span", {
		class: "bad",
		children: "사진을 못 받았어요"
	});
	if (state === "shown") return /* @__PURE__ */ a("img", {
		class: "photo",
		alt: "회원이 올린 프로필 사진",
		width: "120",
		height: "120",
		src: `/api/admin/members/${id}/avatar`,
		onError: () => setState("failed")
	});
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("button", {
			class: "link",
			type: "button",
			onClick: () => setState("shown"),
			children: "사진 보기"
		}),
		" ",
		/* @__PURE__ */ a("span", {
			class: "sub",
			children: "볼 때마다 기록"
		})
	] });
}
function Places({ id, refresh }) {
	const { busy, message, send } = useSend();
	const [asked, setAsked] = d(false), [reason, setReason] = d(""), [places, setPlaces] = d(null);
	if (!asked) return /* @__PURE__ */ a("button", {
		class: "link",
		type: "button",
		onClick: () => setAsked(true),
		children: "이유 적고 보기"
	});
	return /* @__PURE__ */ a("form", {
		onSubmit: (event) => {
			event.preventDefault();
			send(reason.trim() ? "" : "보는 이유를 적어 주세요", async () => {
				const body = await api(`/members/${id}/places`, "POST", { reason: reason.trim() });
				setPlaces(body.places);
				refresh();
				return "열람 기록을 남겼어요";
			});
		},
		children: [
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "place-why",
				children: "보는 이유 (기록에 남음)"
			}),
			/* @__PURE__ */ a("input", {
				id: "place-why",
				maxlength: 200,
				value: reason,
				onInput: (event) => setReason(event.currentTarget.value)
			}),
			/* @__PURE__ */ a(Say, { message }),
			/* @__PURE__ */ a("div", {
				class: "acts",
				children: /* @__PURE__ */ a("button", {
					class: "soft",
					type: "submit",
					disabled: busy,
					children: "장소 보기"
				})
			}),
			places?.map((place) => {
				const [name, from, to] = placeRow(place);
				return /* @__PURE__ */ a("p", { children: [
					/* @__PURE__ */ a("b", { children: name }),
					/* @__PURE__ */ a("br", {}),
					"출발 ",
					from,
					/* @__PURE__ */ a("br", {}),
					"도착 ",
					to
				] }, place.id);
			})
		]
	});
}
function Actions({ member, refresh, removed }) {
	const { busy, message, send } = useSend();
	const [why, setWhy] = d(""), [again, setAgain] = d("");
	const reason = why.trim(), path = `/members/${member.id}`, developer = developerAct(member);
	const act = (job) => send(reason ? "" : "이유를 적어 주세요", async () => {
		const done = await job();
		setWhy("");
		refresh();
		return done;
	});
	const logout = () => act(async () => `로그인 기기 ${(await api(`${path}/logout`, "POST", { reason })).sessions}대에서 로그아웃했어요`);
	const clearPhoto = () => act(async () => {
		await api(`${path}/avatar`, "POST", { reason });
		return "사진을 내렸어요(기본 캐릭터로)";
	});
	const resetName = () => act(async () => `닉네임을 '${(await api(`${path}/name`, "POST", { reason })).name}'(으)로 되돌렸어요`);
	const toggleDeveloper = () => act(async () => {
		await api(`${path}/developer`, "POST", {
			on: developer.turnOn,
			reason
		});
		return developer.turnOn ? "개발자로 지정했어요" : "개발자에서 해제했어요";
	});
	const withdraw = () => {
		const problem = !reason ? "이유를 적어 주세요" : again.trim() === String(member.id) ? "" : "확인용 회원번호가 맞지 않아요";
		send(problem, async () => {
			const { removed: gone } = await api(path, "DELETE", {
				reason,
				confirm: again.trim()
			});
			const text = `${member.id}번 회원을 탈퇴 처리했어요(승차권 ${gone.tickets}장, 로그인 기기 ${gone.sessions}대 삭제)`;
			removed(text);
			return text;
		});
	};
	return /* @__PURE__ */ a("details", { children: [
		/* @__PURE__ */ a("summary", { children: "회원 조치" }),
		/* @__PURE__ */ a("label", {
			class: "sub",
			for: "why",
			children: "이유 (필수, 200자까지, 기록에 남음)"
		}),
		/* @__PURE__ */ a("input", {
			id: "why",
			maxlength: 200,
			value: why,
			onInput: (event) => setWhy(event.currentTarget.value)
		}),
		/* @__PURE__ */ a(Say, { message }),
		/* @__PURE__ */ a("div", {
			class: "acts",
			children: [
				/* @__PURE__ */ a("button", {
					class: "soft",
					type: "button",
					disabled: busy,
					title: "모든 기기에서 로그아웃돼요. 회원 정보와 승차권은 그대로예요",
					onClick: logout,
					children: "강제 로그아웃"
				}),
				/* @__PURE__ */ a("button", {
					class: "soft",
					type: "button",
					disabled: busy || member.avatar?.type !== "photo",
					title: "올린 사진 파일을 지우고 기본 캐릭터로 되돌려요",
					onClick: clearPhoto,
					children: "사진 내리기"
				}),
				/* @__PURE__ */ a("button", {
					class: "soft",
					type: "button",
					disabled: busy,
					title: "로그인 방법의 기본 이름(카카오 사용자 등)으로 되돌려요",
					onClick: resetName,
					children: "닉네임 초기화"
				}),
				developer.locked ? null : /* @__PURE__ */ a("button", {
					class: "soft",
					type: "button",
					disabled: busy,
					title: developer.text,
					onClick: toggleDeveloper,
					children: developer.turnOn ? "개발자 지정" : "개발자 해제"
				})
			]
		}),
		developer.locked ? /* @__PURE__ */ a("p", {
			class: "sub",
			children: developer.text
		}) : null,
		/* @__PURE__ */ a("p", {
			class: "sub",
			children: "탈퇴 처리하면 회원 정보, 로그인, 승차권, 올린 사진이 모두 지워지고 되돌릴 수 없어요"
		}),
		/* @__PURE__ */ a("label", {
			class: "sub",
			for: "again",
			children: "탈퇴 처리하려면 회원번호를 다시 입력"
		}),
		/* @__PURE__ */ a("input", {
			id: "again",
			inputmode: "numeric",
			autocomplete: "off",
			value: again,
			onInput: (event) => setAgain(event.currentTarget.value)
		}),
		/* @__PURE__ */ a("div", {
			class: "acts",
			children: /* @__PURE__ */ a("button", {
				class: "soft bad",
				type: "button",
				disabled: busy,
				onClick: withdraw,
				children: "탈퇴 처리"
			})
		})
	] });
}
var Lined = ({ title, lines }) => /* @__PURE__ */ a("details", { children: [/* @__PURE__ */ a("summary", { children: [
	title,
	" ",
	lines.length,
	"건"
] }), lines.length ? /* @__PURE__ */ a("ul", {
	class: "rows",
	children: lines.map((line, index) => /* @__PURE__ */ a("li", { children: line }, index))
}) : /* @__PURE__ */ a("p", {
	class: "sub",
	style: { paddingBottom: 12 },
	children: "아직 없음"
})] });
function Detail({ member, refresh, removed }) {
	const photo = member.avatar?.type === "photo";
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("div", {
			class: "hd",
			children: [/* @__PURE__ */ a("h2", { children: member.name }), /* @__PURE__ */ a("span", {
				class: "sub",
				children: [member.id, "번"]
			})]
		}),
		/* @__PURE__ */ a("table", {
			style: { marginTop: 8 },
			children: /* @__PURE__ */ a("tbody", { children: [
				facts(member).map(([name, value]) => /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", {
					scope: "row",
					class: "sub",
					style: { width: "34%" },
					children: name
				}), /* @__PURE__ */ a("td", {
					class: "l",
					style: { width: "66%" },
					children: value
				})] }, name)),
				/* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", {
					scope: "row",
					class: "sub",
					children: "프로필 사진"
				}), /* @__PURE__ */ a("td", {
					class: "l",
					children: photo ? /* @__PURE__ */ a(Photo, { id: member.id }) : avatarText(member.avatar)
				})] }),
				member.ticketList.length ? /* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", {
					scope: "row",
					class: "sub",
					children: "저장한 장소"
				}), /* @__PURE__ */ a("td", {
					class: "l",
					children: /* @__PURE__ */ a(Places, {
						id: member.id,
						refresh
					})
				})] }) : null,
				/* @__PURE__ */ a("tr", { children: [/* @__PURE__ */ a("th", {
					scope: "row",
					class: "sub",
					children: [
						"승차권 ",
						member.tickets,
						"장"
					]
				}), /* @__PURE__ */ a("td", {
					class: "l",
					children: member.ticketList.length ? member.ticketList.map((ticket) => /* @__PURE__ */ a("div", { children: ticketLine(ticket) }, ticket.id)) : "없음"
				})] })
			] })
		}),
		/* @__PURE__ */ a(Lined, {
			title: "위치 동의 기록",
			lines: (member.locationConsentLog ?? []).map((item) => consentLine(item))
		}),
		/* @__PURE__ */ a(Lined, {
			title: "관리 기록",
			lines: member.log.map((item) => logLine(item))
		}),
		/* @__PURE__ */ a(Actions, {
			member,
			refresh,
			removed
		})
	] });
}
function MembersPage() {
	const shell = useShell();
	const [stats, setStats] = d(null), [statsError, setStatsError] = d(null);
	const [list, setList] = d(null), [listError, setListError] = d(null), [query, setQuery] = d("");
	const [picked, setPicked] = d(null), [member, setMember] = d(null), [detailError, setDetailError] = d(null);
	const [gone, setGone] = d(null);
	const opening = T(latestOnly()).current, listing = T(latestOnly()).current;
	const loadStats = () => {
		api("/members/stats").then((body) => {
			setStats(body);
			setStatsError(null);
		}, (error) => {
			if (!shell.failed(error)) setStatsError(errorText(error));
		});
	};
	async function loadList(wanted, page) {
		try {
			const path = `/members?q=${encodeURIComponent(wanted)}&page=${page}`;
			const body = await listing(path, () => api(path));
			if (body !== STALE) {
				setList(body);
				setListError(null);
			}
		} catch (error) {
			if (!shell.failed(error)) setListError(errorText(error));
		}
	}
	async function loadMember(id) {
		try {
			const body = await opening(String(id), () => api(`/members/${id}`));
			if (body !== STALE) {
				setMember(body);
				setDetailError(null);
			}
		} catch (error) {
			if (!shell.failed(error)) setDetailError(errorText(error));
		}
	}
	const open = (id) => {
		setPicked(id);
		setMember(null);
		setDetailError(null);
		setGone(null);
		loadMember(id);
	};
	const close = () => {
		setPicked(null);
		setMember(null);
		setDetailError(null);
	};
	const page = list?.page ?? 1;
	A(() => {
		loadStats();
		loadList("", 1);
		const asked = new URLSearchParams(location.search).get("id");
		if (asked && /^[0-9]{1,12}$/.test(asked)) open(Number(asked));
	}, []);
	A(() => {
		document.querySelector("#app").dataset.open = picked == null ? "no" : "yes";
		if (picked != null && innerWidth <= 760) scrollTo(0, 0);
	}, [picked]);
	const info = list && pageInfo(list, page);
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("h1", {
			class: "away",
			children: "회원"
		}),
		statsError ? /* @__PURE__ */ a("p", {
			class: "paper bad",
			role: "alert",
			children: statsError
		}) : null,
		stats ? /* @__PURE__ */ a(Stats, { stats }) : null,
		/* @__PURE__ */ a("div", {
			class: "member",
			children: [/* @__PURE__ */ a("section", {
				class: "paper list",
				children: [
					gone ? /* @__PURE__ */ a("p", {
						class: "good",
						role: "status",
						children: gone
					}) : null,
					/* @__PURE__ */ a("form", {
						role: "search",
						onSubmit: (event) => {
							event.preventDefault();
							const wanted = String(new FormData(event.currentTarget).get("q") ?? "").trim();
							setQuery(wanted);
							loadList(wanted, 1);
						},
						children: [/* @__PURE__ */ a("label", {
							class: "sub",
							for: "q",
							children: "닉네임이나 회원번호"
						}), /* @__PURE__ */ a("div", {
							class: "find",
							children: [/* @__PURE__ */ a("input", {
								id: "q",
								name: "q",
								type: "search",
								maxlength: 40
							}), /* @__PURE__ */ a("button", {
								class: "soft",
								type: "submit",
								children: "찾기"
							})]
						})]
					}),
					listError ? /* @__PURE__ */ a("p", {
						class: "bad",
						role: "alert",
						children: listError
					}) : null,
					list ? /* @__PURE__ */ a("div", {
						class: "wide",
						children: /* @__PURE__ */ a("table", { children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: { width: "12%" },
								children: "번호"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								class: "l",
								style: { width: "24%" },
								children: "닉네임"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								class: "l pc",
								style: { width: "11%" },
								children: "로그인"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								class: "pc",
								style: { width: "12%" },
								children: "가입"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								class: "pc",
								style: { width: "9%" },
								children: "승차권"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								style: { width: "14%" },
								children: "최근"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								class: "pc",
								style: { width: "7%" },
								children: "기기"
							}),
							/* @__PURE__ */ a("th", {
								scope: "col",
								class: "pc",
								style: { width: "11%" },
								children: "위치 동의"
							})
						] }) }), /* @__PURE__ */ a("tbody", { children: list.members.map((row) => /* @__PURE__ */ a("tr", {
							class: row.id === picked ? "on" : "",
							children: [
								/* @__PURE__ */ a("td", { children: row.id }),
								/* @__PURE__ */ a("td", {
									class: "l",
									children: [/* @__PURE__ */ a("button", {
										class: "link",
										type: "button",
										onClick: () => open(row.id),
										children: row.name
									}), row.developer ? /* @__PURE__ */ a(M, { children: [" ", /* @__PURE__ */ a("span", {
										class: "sub",
										children: "개발자"
									})] }) : null]
								}),
								/* @__PURE__ */ a("td", {
									class: "l pc",
									children: provider(row.provider)
								}),
								/* @__PURE__ */ a("td", {
									class: "pc day",
									children: moment(row.createdAt).replace(/ [0-9:]+$/, "")
								}),
								/* @__PURE__ */ a("td", {
									class: "pc",
									children: row.tickets
								}),
								/* @__PURE__ */ a("td", {
									class: "day",
									children: lastText(row.lastLogin)
								}),
								/* @__PURE__ */ a("td", {
									class: "pc",
									children: row.sessions
								}),
								/* @__PURE__ */ a("td", {
									class: "pc",
									children: consentText(row.locationConsent)
								})
							]
						}, row.id)) })] })
					}) : listError ? null : /* @__PURE__ */ a("p", {
						class: "sub",
						children: "불러오는 중"
					}),
					list && !list.members.length ? /* @__PURE__ */ a("p", {
						class: "note",
						children: query ? "찾는 회원이 없어요" : "아직 회원이 없어요"
					}) : null,
					info ? /* @__PURE__ */ a("div", {
						class: "title",
						style: { paddingTop: 12 },
						children: [
							/* @__PURE__ */ a("button", {
								class: "soft",
								type: "button",
								disabled: !info.prev,
								onClick: () => loadList(query, page - 1),
								children: "이전"
							}),
							/* @__PURE__ */ a("span", {
								class: "sub",
								children: info.text
							}),
							/* @__PURE__ */ a("button", {
								class: "soft",
								type: "button",
								disabled: !info.next,
								onClick: () => loadList(query, page + 1),
								children: "다음"
							})
						]
					}) : null
				]
			}), /* @__PURE__ */ a("section", {
				class: "paper detail",
				"aria-label": "회원 상세",
				children: [
					picked == null ? /* @__PURE__ */ a("p", {
						class: "sub",
						children: "목록에서 회원을 고르세요"
					}) : /* @__PURE__ */ a("button", {
						class: "soft back",
						type: "button",
						onClick: close,
						children: "목록"
					}),
					detailError ? /* @__PURE__ */ a("p", {
						class: "bad",
						role: "alert",
						children: detailError
					}) : null,
					member ? /* @__PURE__ */ a(Detail, {
						member,
						refresh: () => {
							loadMember(member.id);
							loadList(query, page);
						},
						removed: (text) => {
							close();
							setGone(text);
							loadStats();
							loadList(query, page);
						}
					}, member.id) : null,
					picked != null && !member && !detailError ? /* @__PURE__ */ a("p", {
						class: "sub",
						children: "불러오는 중"
					}) : null
				]
			})]
		})
	] });
}
mount("members", /* @__PURE__ */ a(MembersPage, {}));
