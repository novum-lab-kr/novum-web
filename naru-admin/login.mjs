import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { ErrorBar, go, mount, preview } from "./parts.mjs";
import { ApiError, api, errorText } from "./api.mjs";
import { minutesLeft } from "./data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/login.tsx
function LoginPage() {
	const [login, setLogin] = d("");
	const [password, setPassword] = d("");
	const [show, setShow] = d(false);
	const [busy, setBusy] = d(false);
	const [error, setError] = d(null);
	const [locked, setLocked] = d(preview.demo && preview.state === "locked" ? 540 : null);
	if (locked != null) return /* @__PURE__ */ a("div", {
		class: "login-box",
		children: [
			/* @__PURE__ */ a("h1", { children: [/* @__PURE__ */ a("img", {
				class: "logo",
				src: "./naru-logo.png",
				alt: "",
				width: "40",
				height: "40"
			}), "나루 어드민"] }),
			/* @__PURE__ */ a("p", {
				class: "lock",
				role: "alert",
				children: [
					"로그인을 잠시 막았어요 · ",
					minutesLeft(locked),
					"분 뒤 다시 해 주세요"
				]
			}),
			/* @__PURE__ */ a("button", {
				class: "btn quiet wide",
				type: "button",
				onClick: () => {
					setLocked(null);
					setError(null);
				},
				children: "로그인 화면으로"
			})
		]
	});
	const submit = async (event) => {
		event.preventDefault();
		if (!login.trim() || !password || busy) return;
		setBusy(true);
		setError(null);
		try {
			await api.login(login.trim(), password);
			location.href = go("./index.html");
		} catch (failure) {
			if (failure instanceof ApiError && failure.code === "ADMIN_LOGIN_LOCKED") setLocked(failure.retryAfterSeconds ?? 60);
			else setError(errorText(failure));
			setPassword("");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ a("form", {
		class: "login-box",
		onSubmit: submit,
		children: [
			/* @__PURE__ */ a("h1", { children: [/* @__PURE__ */ a("img", {
				class: "logo",
				src: "./naru-logo.png",
				alt: "",
				width: "40",
				height: "40"
			}), "나루 어드민"] }),
			preview.state === "ended" ? /* @__PURE__ */ a("p", {
				class: "notice",
				role: "status",
				children: "로그인이 끝났어요 · 다시 로그인해 주세요"
			}) : null,
			error ? /* @__PURE__ */ a(ErrorBar, { text: error }) : null,
			/* @__PURE__ */ a("label", {
				class: "field",
				children: [/* @__PURE__ */ a("span", { children: "아이디" }), /* @__PURE__ */ a("input", {
					name: "login",
					autocomplete: "username",
					value: login,
					onInput: (event) => setLogin(event.currentTarget.value),
					required: true
				})]
			}),
			/* @__PURE__ */ a("label", {
				class: "field",
				children: [/* @__PURE__ */ a("span", { children: "비밀번호" }), /* @__PURE__ */ a("span", {
					class: "pw",
					children: [show ? /* @__PURE__ */ a("input", {
						name: "password",
						type: "text",
						autocomplete: "current-password",
						value: password,
						onInput: (event) => setPassword(event.currentTarget.value),
						required: true
					}) : /* @__PURE__ */ a("input", {
						name: "password",
						type: "password",
						autocomplete: "current-password",
						value: password,
						onInput: (event) => setPassword(event.currentTarget.value),
						required: true
					}), /* @__PURE__ */ a("button", {
						class: "icon-btn",
						type: "button",
						"aria-label": show ? "비밀번호 가리기" : "비밀번호 보이기",
						"aria-pressed": show,
						onClick: () => setShow(!show),
						children: show ? "🙈" : "👁"
					})]
				})]
			}),
			/* @__PURE__ */ a("button", {
				class: "btn primary wide",
				type: "submit",
				disabled: !login.trim() || !password || busy,
				children: busy ? "확인 중…" : "로그인"
			}),
			/* @__PURE__ */ a("p", {
				class: "muted small",
				children: "운영자 계정만 들어올 수 있어요. 앱 회원 계정으로는 들어올 수 없어요."
			})
		]
	});
}
mount(/* @__PURE__ */ a(LoginPage, {}));
