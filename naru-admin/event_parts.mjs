import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { PhonePreview, Sheet } from "./parts.mjs";
import { CATEGORY_LABEL, HIDE_REASON_LABEL, appText, hideError, period, shown } from "./data.mjs";
import { CATEGORIES, HIDE_REASONS } from "./contract.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/event_parts.tsx
function CategorySheet({ row, busy, onSave, onClose }) {
	const [pick, setPick] = d(row.category);
	return /* @__PURE__ */ a(Sheet, {
		title: `종류 고치기 — ${row.title}`,
		onClose,
		children: [/* @__PURE__ */ a("fieldset", {
			class: "radios",
			children: [/* @__PURE__ */ a("legend", {
				class: "muted",
				children: [
					"지금: ",
					CATEGORY_LABEL[row.category],
					row.categoryOverridden ? " (고친 값)" : ""
				]
			}), CATEGORIES.map((category) => /* @__PURE__ */ a("label", { children: [/* @__PURE__ */ a("input", {
				type: "radio",
				name: "category",
				checked: pick === category,
				onChange: () => setPick(category)
			}), CATEGORY_LABEL[category]] }))]
		}), /* @__PURE__ */ a("div", {
			class: "sheet-foot",
			children: [/* @__PURE__ */ a("button", {
				class: "btn quiet",
				type: "button",
				onClick: onClose,
				children: "취소"
			}), /* @__PURE__ */ a("button", {
				class: "btn primary",
				type: "button",
				disabled: pick === row.category || busy,
				onClick: () => onSave(pick),
				children: "저장"
			})]
		})]
	});
}
function HideSheet({ row, busy, onHide, onClose }) {
	const [reason, setReason] = d(null);
	const [note, setNote] = d("");
	const error = hideError(reason, note);
	const tooLong = [...note.trim()].length > 50;
	return /* @__PURE__ */ a(Sheet, {
		title: `숨기기 — ${row.title}`,
		onClose,
		children: [
			/* @__PURE__ */ a("fieldset", {
				class: "radios",
				children: [/* @__PURE__ */ a("legend", {
					class: "muted",
					children: "숨기면 앱에서 바로 빠져요. 전체 행사에서 언제든 다시 공개할 수 있어요."
				}), HIDE_REASONS.map((item) => /* @__PURE__ */ a("label", { children: [/* @__PURE__ */ a("input", {
					type: "radio",
					name: "hide",
					checked: reason === item,
					onChange: () => setReason(item)
				}), HIDE_REASON_LABEL[item]] }))]
			}),
			/* @__PURE__ */ a("label", {
				class: "field",
				children: [/* @__PURE__ */ a("span", { children: ["한 줄", reason === "other" ? " (필수)" : ""] }), /* @__PURE__ */ a("input", {
					value: note,
					maxLength: 60,
					placeholder: "예: 같은 행사가 두 출처에서 들어옴",
					"aria-invalid": tooLong,
					onInput: (event) => setNote(event.currentTarget.value)
				})]
			}),
			tooLong ? /* @__PURE__ */ a("p", {
				class: "bad small",
				role: "alert",
				children: [50, "자까지 쓸 수 있어요"]
			}) : null,
			/* @__PURE__ */ a("div", {
				class: "sheet-foot",
				children: [/* @__PURE__ */ a("button", {
					class: "btn quiet",
					type: "button",
					onClick: onClose,
					children: "취소"
				}), /* @__PURE__ */ a("button", {
					class: "btn danger",
					type: "button",
					disabled: Boolean(error) || busy,
					onClick: () => reason && onHide(reason, note.trim() || null),
					children: "숨기기"
				})]
			})
		]
	});
}
function EventPreview({ event, onClose }) {
	const [lang, setLang] = d("ko");
	const text = appText({ ko: event.detail?.overview ?? "" }, lang);
	const photo = event.detail?.images[0] ?? event.image;
	const title = lang === "en" && event.titleEn ? event.titleEn : event.title;
	return /* @__PURE__ */ a(PhonePreview, {
		title: "앱 미리보기 — 행사 상세",
		lang,
		onLang: setLang,
		onClose,
		note: text.fallback ? "그 언어 글이 없어 한국어 글이 보여요" : void 0,
		children: [photo ? /* @__PURE__ */ a("img", {
			class: "app-photo",
			src: photo.thumbnailUrl ?? photo.url,
			alt: "",
			referrerpolicy: "no-referrer"
		}) : /* @__PURE__ */ a("div", {
			class: "app-photo",
			children: "사진 없음 · 종류 그림"
		}), /* @__PURE__ */ a("div", {
			class: "app-body",
			children: [
				/* @__PURE__ */ a("span", {
					class: "app-kind",
					children: CATEGORY_LABEL[event.category]
				}),
				/* @__PURE__ */ a("h3", { children: title }),
				/* @__PURE__ */ a("p", { children: [
					period(event.startDate, event.endDate),
					" · ",
					shown(event.place)
				] }),
				/* @__PURE__ */ a("h4", { children: "가는 법" }),
				/* @__PURE__ */ a("p", {
					class: "muted",
					children: "앱이 공연장 기준으로 채워요"
				}),
				/* @__PURE__ */ a("h4", { children: "소개" }),
				/* @__PURE__ */ a("p", { children: text.text ?? /* @__PURE__ */ a("span", {
					class: "muted",
					children: "소개 글이 없어요"
				}) })
			]
		})]
	});
}
export { CategorySheet, EventPreview, HideSheet };
