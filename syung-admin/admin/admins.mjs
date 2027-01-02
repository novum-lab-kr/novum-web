import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { addProblem, logRow, loginText, passwordProblem } from "./admins_data.mjs";
import { api, errorText } from "./api.mjs";
import { mount, useShell } from "./frame.mjs";
import { Say, useSend } from "./send.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/admins.tsx
var read = (form, name) => String(new FormData(form).get(name) ?? "");
function Remove({ admin, done, cancel }) {
	const { busy, message, send } = useSend();
	const [typed, setTyped] = d("");
	const submit = (event) => {
		event.preventDefault();
		send(typed === admin.name ? "" : "지울 계정의 이름을 똑같이 적어 주세요", async () => {
			await api(`/admins/${encodeURIComponent(admin.name)}`, "DELETE");
			done();
			return "지웠어요";
		});
	};
	return /* @__PURE__ */ a("form", {
		class: "sure",
		"aria-label": `${admin.name} 지우기 확인`,
		onSubmit: submit,
		children: [
			/* @__PURE__ */ a("p", { children: /* @__PURE__ */ a("b", { children: [admin.name, " 계정을 지울까요?"] }) }),
			/* @__PURE__ */ a("p", {
				class: "sub",
				children: "이 계정은 모든 기기에서 바로 로그아웃되고 더 로그인할 수 없어요. 한 일의 기록은 남아요."
			}),
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "typed",
				children: "지우려면 이름을 다시 입력"
			}),
			/* @__PURE__ */ a("input", {
				id: "typed",
				autocomplete: "off",
				value: typed,
				onInput: (event) => setTyped(event.currentTarget.value)
			}),
			/* @__PURE__ */ a(Say, { message }),
			/* @__PURE__ */ a("div", {
				class: "acts",
				children: [/* @__PURE__ */ a("button", {
					class: "soft bad",
					type: "submit",
					disabled: busy,
					children: [admin.name, " 지우기"]
				}), /* @__PURE__ */ a("button", {
					class: "soft",
					type: "button",
					onClick: cancel,
					children: "취소"
				})]
			})
		]
	});
}
function Accounts({ admins, changed }) {
	const [asked, setAsked] = d(null), only = admins.length === 1;
	return /* @__PURE__ */ a("ul", {
		class: "who",
		children: admins.map((admin) => /* @__PURE__ */ a("li", { children: [
			/* @__PURE__ */ a("p", { children: [
				/* @__PURE__ */ a("b", { children: admin.name }),
				" ",
				admin.me ? /* @__PURE__ */ a("span", {
					class: "sub",
					children: "나"
				}) : null
			] }),
			/* @__PURE__ */ a("span", {
				class: "sub",
				children: loginText(admin)
			}),
			admin.me ? /* @__PURE__ */ a("span", {
				class: only ? "warn no" : "sub no",
				children: only ? "한 명뿐이라 지울 수 없음" : "나는 지울 수 없음"
			}) : /* @__PURE__ */ a("button", {
				class: "soft bad",
				type: "button",
				"aria-label": `${admin.name} 지우기`,
				"aria-expanded": asked === admin.name,
				onClick: () => setAsked(admin.name),
				children: "지우기"
			}),
			asked === admin.name ? /* @__PURE__ */ a(Remove, {
				admin,
				cancel: () => setAsked(null),
				done: () => {
					setAsked(null);
					changed();
				}
			}) : null
		] }, admin.name))
	});
}
function Add({ changed }) {
	const { busy, message, send } = useSend();
	const submit = (event) => {
		event.preventDefault();
		const form = event.currentTarget, name = read(form, "name").trim(), password = read(form, "password"), current = read(form, "current");
		send(addProblem(name, password, current), async () => {
			const added = await api("/admins", "POST", {
				name,
				password,
				current
			});
			form.reset();
			changed();
			return `${added.name} 계정을 추가했어요`;
		});
	};
	return /* @__PURE__ */ a("form", {
		class: "paper",
		onSubmit: submit,
		children: [
			/* @__PURE__ */ a("h2", { children: "관리자 추가" }),
			/* @__PURE__ */ a("p", {
				class: "sub",
				children: "모두 같은 일을 할 수 있어요"
			}),
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "new-name",
				children: "로그인할 이름"
			}),
			/* @__PURE__ */ a("input", {
				id: "new-name",
				name: "name",
				autocomplete: "off",
				maxlength: 20
			}),
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "new-pw",
				children: "첫 비밀번호 (8자 이상)"
			}),
			/* @__PURE__ */ a("input", {
				id: "new-pw",
				name: "password",
				type: "password",
				autocomplete: "new-password"
			}),
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "my-now",
				children: "내 지금 비밀번호"
			}),
			/* @__PURE__ */ a("input", {
				id: "my-now",
				name: "current",
				type: "password",
				autocomplete: "current-password"
			}),
			/* @__PURE__ */ a(Say, { message }),
			/* @__PURE__ */ a("div", {
				class: "acts",
				style: { paddingBottom: 3 },
				children: /* @__PURE__ */ a("button", {
					class: "go",
					type: "submit",
					disabled: busy,
					children: "관리자 추가"
				})
			})
		]
	});
}
function Password() {
	const { busy, message, send } = useSend();
	const submit = (event) => {
		event.preventDefault();
		const form = event.currentTarget, current = read(form, "current"), password = read(form, "password");
		send(passwordProblem(current, password, read(form, "again")), async () => {
			await api("/me/password", "POST", {
				current,
				password
			});
			location.href = "/admin/login.html?next=/admin/admins";
			return "바꿨어요. 새 비밀번호로 다시 로그인해 주세요";
		});
	};
	return /* @__PURE__ */ a("form", {
		class: "paper",
		onSubmit: submit,
		children: [
			/* @__PURE__ */ a("h2", { children: "내 비밀번호 바꾸기" }),
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "old-pw",
				children: "지금 비밀번호"
			}),
			/* @__PURE__ */ a("input", {
				id: "old-pw",
				name: "current",
				type: "password",
				autocomplete: "current-password"
			}),
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "my-pw",
				children: "새 비밀번호 (8자 이상)"
			}),
			/* @__PURE__ */ a("input", {
				id: "my-pw",
				name: "password",
				type: "password",
				autocomplete: "new-password"
			}),
			/* @__PURE__ */ a("label", {
				class: "sub",
				for: "my-pw2",
				children: "새 비밀번호 한 번 더"
			}),
			/* @__PURE__ */ a("input", {
				id: "my-pw2",
				name: "again",
				type: "password",
				autocomplete: "new-password"
			}),
			/* @__PURE__ */ a("p", {
				class: "note",
				children: "바꾸면 내 모든 기기에서 로그아웃돼요"
			}),
			/* @__PURE__ */ a(Say, { message }),
			/* @__PURE__ */ a("div", {
				class: "acts",
				style: { paddingBottom: 0 },
				children: /* @__PURE__ */ a("button", {
					class: "soft",
					type: "submit",
					disabled: busy,
					children: "비밀번호 바꾸기"
				})
			})
		]
	});
}
function AdminsPage() {
	const shell = useShell();
	const [admins, setAdmins] = d(null), [error, setError] = d(null);
	const [log, setLog] = d([]), [total, setTotal] = d(0), [page, setPage] = d(0), [logError, setLogError] = d(null);
	const loadLog = (wanted) => api(`/log?page=${wanted}`).then((body) => {
		setLog((prev) => wanted === 1 ? body.log : [...prev, ...body.log]);
		setTotal(body.total);
		setPage(wanted);
		setLogError(null);
	}, (cause) => {
		if (!shell.failed(cause)) setLogError(errorText(cause));
	});
	const load = () => {
		api("/admins").then((body) => {
			setAdmins(body.admins);
			setError(null);
		}, (cause) => {
			if (!shell.failed(cause)) setError(errorText(cause));
		});
		loadLog(1);
	};
	A(load, []);
	const names = admins?.map((admin) => admin.name) ?? [];
	return /* @__PURE__ */ a("div", {
		class: "duo",
		children: [/* @__PURE__ */ a("div", {
			class: "col",
			children: [/* @__PURE__ */ a("section", {
				class: "paper",
				children: [
					/* @__PURE__ */ a("h1", { children: "관리자 계정" }),
					error ? /* @__PURE__ */ a("p", {
						class: "bad",
						role: "alert",
						children: error
					}) : null,
					admins ? /* @__PURE__ */ a(Accounts, {
						admins,
						changed: load
					}) : error ? null : /* @__PURE__ */ a("p", {
						class: "sub",
						children: "불러오는 중"
					})
				]
			}), /* @__PURE__ */ a("section", {
				class: "paper last",
				children: [
					/* @__PURE__ */ a("div", {
						class: "hd",
						children: [/* @__PURE__ */ a("h2", { children: "관리 기록" }), /* @__PURE__ */ a("span", {
							class: "sub",
							children: "1년 뒤 지워짐"
						})]
					}),
					logError ? /* @__PURE__ */ a("p", {
						class: "bad",
						role: "alert",
						children: logError
					}) : null,
					/* @__PURE__ */ a("div", {
						class: "wide",
						children: /* @__PURE__ */ a("table", {
							class: "cards log",
							children: [/* @__PURE__ */ a("thead", { children: /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("th", {
									scope: "col",
									style: { width: "23%" },
									children: "언제"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									class: "l",
									style: { width: "16%" },
									children: "누가"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									class: "l",
									style: { width: "34%" },
									children: "한 일"
								}),
								/* @__PURE__ */ a("th", {
									scope: "col",
									class: "l",
									style: { width: "27%" },
									children: "이유"
								})
							] }) }), /* @__PURE__ */ a("tbody", { children: log.map((row) => logRow(row, admins ? names : [row.actor ?? ""])).map((line, index) => /* @__PURE__ */ a("tr", { children: [
								/* @__PURE__ */ a("td", { children: line.time }),
								/* @__PURE__ */ a("td", {
									class: "l",
									children: [line.who, line.gone ? /* @__PURE__ */ a(M, { children: [" ", /* @__PURE__ */ a("span", {
										class: "sub",
										children: "지운 계정"
									})] }) : null]
								}),
								/* @__PURE__ */ a("td", {
									class: "l",
									children: line.what
								}),
								/* @__PURE__ */ a("td", {
									class: "l",
									children: line.reason
								})
							] }, index)) })]
						})
					}),
					page && !log.length ? /* @__PURE__ */ a("p", {
						class: "note",
						children: "기록이 없어요"
					}) : null,
					log.length < total ? /* @__PURE__ */ a("div", {
						class: "acts",
						style: { paddingBottom: 0 },
						children: /* @__PURE__ */ a("button", {
							class: "soft",
							type: "button",
							onClick: () => loadLog(page + 1),
							children: "이전 기록 더 보기"
						})
					}) : null
				]
			})]
		}), /* @__PURE__ */ a("div", {
			class: "col",
			children: [/* @__PURE__ */ a(Add, { changed: load }), /* @__PURE__ */ a(Password, {})]
		})]
	});
}
mount("admins", /* @__PURE__ */ a(AdminsPage, {}));
