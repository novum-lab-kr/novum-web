import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useRef as T, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Icon, Loaded, PhonePreview, Sheet, Shell, go, mount, useApi, useSave } from "./parts.mjs";
import { ApiError, api } from "./api.mjs";
import { BODY_MAX, LANG_LABEL, LANG_NAME, SPOT_STATUS_LABEL, TEXT_LICENSE_LABEL, appText, changedLangs, draftLangs, hiddenTexts, imageLicense, langLocked, period, publishedTexts, putText, seenAt, shown, textAction, textErrors, webUrl } from "./data.mjs";
import { LANGS, TEXT_LICENSES } from "./contract.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/spot.tsx
var spotId = new URLSearchParams(location.search).get("id") ?? "";
var blank = () => ({
	body: "",
	refs: [{
		name: "",
		url: ""
	}],
	license: "own"
});
var toForm = (text) => text ? {
	body: text.body,
	refs: text.refs.length ? text.refs : [{
		name: "",
		url: ""
	}],
	license: text.license
} : blank();
var formsOf = (texts) => ({
	ko: toForm(texts.ko),
	en: toForm(texts.en),
	ja: toForm(texts.ja)
});
var toText = (form) => ({
	body: form.body.trim(),
	refs: form.refs.filter((ref) => ref.name.trim() || ref.url.trim()).map((ref) => ({
		name: ref.name.trim(),
		url: ref.url.trim()
	})),
	license: form.license
});
var TITLE_KEY = {
	en: "titleEn",
	ja: "titleJa"
};
var tabState = (text) => {
	if (!text) return "아직";
	return text.status === "draft" ? SPOT_STATUS_LABEL.draft : "✓";
};
var saveLabelOf = (lang, status) => {
	if (status === "draft") return `${LANG_LABEL[lang]} 고쳐서 공개`;
	return `${LANG_LABEL[lang]} 저장`;
};
var titleIn = (spot, lang) => (lang === "ko" ? null : spot[TITLE_KEY[lang]]) ?? spot.title;
function SpotPreview({ spot, forms, saved, onClose }) {
	const [lang, setLang] = d("ko");
	const text = appText({
		ko: forms.ko.body,
		en: forms.en.body,
		ja: forms.ja.body
	}, lang);
	const refs = toText(text.fallback ? forms.ko : forms[lang]).refs;
	const draft = saved[text.fallback ? "ko" : lang]?.status === "draft";
	const notes = [text.fallback ? "그 언어 글이 없어 한국어 글이 보여요" : null, draft ? "확인 대기 글이라 공개해야 앱에 나가요" : null].filter(Boolean);
	return /* @__PURE__ */ a(PhonePreview, {
		title: "앱 미리보기 — 계절 명소",
		lang,
		onLang: setLang,
		onClose,
		note: notes.length ? notes.join(" · ") : void 0,
		children: [/* @__PURE__ */ a("div", {
			class: "app-photo",
			children: "사진"
		}), /* @__PURE__ */ a("div", {
			class: "app-body",
			children: [
				/* @__PURE__ */ a("span", {
					class: "app-kind",
					children: ["계절 명소 · ", period(spot.startDate, spot.endDate)]
				}),
				/* @__PURE__ */ a("h3", { children: titleIn(spot, lang) }),
				/* @__PURE__ */ a("h4", { children: "소개" }),
				/* @__PURE__ */ a("p", {
					class: "pre",
					children: text.text ?? /* @__PURE__ */ a("span", {
						class: "muted",
						children: "소개 글이 없어요"
					})
				}),
				refs.length ? /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("h4", { children: "참고한 곳" }), refs.map((ref) => /* @__PURE__ */ a("p", {
					class: "small",
					children: ref.name
				}))] }) : null
			]
		})]
	});
}
function Photos({ images, busy, onPublish, onDelete }) {
	return /* @__PURE__ */ a("section", {
		class: "box",
		children: [
			/* @__PURE__ */ a("h2", { children: "사진" }),
			!images.length ? /* @__PURE__ */ a("p", {
				class: "muted",
				children: "사진이 없어요"
			}) : /* @__PURE__ */ a("ul", {
				class: "spot-photos",
				children: images.map((image) => /* @__PURE__ */ a("li", { children: [
					/* @__PURE__ */ a("img", {
						class: "thumb",
						src: image.thumbnailUrl ?? image.url,
						alt: `${image.placeName} 사진`,
						referrerpolicy: "no-referrer"
					}),
					/* @__PURE__ */ a("span", {
						class: "grow",
						children: [
							/* @__PURE__ */ a("b", { children: image.placeName }),
							/* @__PURE__ */ a("br", {}),
							/* @__PURE__ */ a("span", {
								class: "muted small",
								children: ["TourAPI · ", imageLicense(image) ?? "이용 조건 확인 필요"]
							})
						]
					}),
					/* @__PURE__ */ a("span", {
						class: image.status === "draft" ? "tag pending" : "tag public",
						children: SPOT_STATUS_LABEL[image.status]
					}),
					/* @__PURE__ */ a("span", {
						class: "row",
						children: [image.status === "draft" ? /* @__PURE__ */ a("button", {
							class: "btn primary small",
							type: "button",
							disabled: busy,
							onClick: () => onPublish(image),
							children: "공개"
						}) : null, /* @__PURE__ */ a("button", {
							class: "btn quiet small danger-text",
							type: "button",
							disabled: busy,
							onClick: () => onDelete(image),
							children: image.status === "draft" ? "버리기" : "내리기"
						})]
					})
				] }))
			}),
			/* @__PURE__ */ a("p", {
				class: "muted small",
				children: "명소에서 2km 안 가장 가까운 관광지(TourAPI)의 공공누리 1 · 3유형 사진이에요. 같은 곳인지 보고 공개해 주세요."
			})
		]
	});
}
function Editor({ detail, onSaved }) {
	const { spot } = detail;
	const { run, busy, bar, toast } = useSave();
	const [saved, setSaved] = d(detail.texts);
	const [images, setImages] = d(detail.images);
	const [dropping, setDropping] = d(null);
	const [forms, setForms] = d(() => formsOf(detail.texts));
	const [lang, setLang] = d("ko");
	const [tried, setTried] = d(false);
	const [sheet, setSheet] = d(null);
	const form = forms[lang];
	const base = formsOf(saved);
	const dirtyIn = (item) => JSON.stringify(toText(forms[item])) !== JSON.stringify(toText(base[item]));
	const dirty = LANGS.some(dirtyIn);
	const dirtyNow = T(dirtyIn);
	dirtyNow.current = dirtyIn;
	const savedNow = T(saved);
	savedNow.current = saved;
	const [rereading, setRereading] = d(false);
	const [hidden, setHidden] = d({});
	const unhide = (item) => setHidden((state) => {
		const next = { ...state };
		delete next[item];
		return next;
	});
	const locked = langLocked(saved.ko?.license ?? null, lang);
	const current = saved[lang];
	const action = textAction(current?.status ?? null, dirtyIn(lang));
	const errors = textErrors(form, lang, Boolean(saved.en || saved.ja));
	const set = (change) => setForms({
		...forms,
		[lang]: {
			...form,
			...change
		}
	});
	const setRef = (index, change) => set({ refs: form.refs.map((ref, at) => at === index ? {
		...ref,
		...change
	} : ref) });
	const reread = async () => {
		setRereading(true);
		try {
			const fresh = await api.spot(spot.id);
			const before = savedNow.current;
			const old = formsOf(before);
			const server = formsOf(fresh.texts);
			const keep = (item, form) => JSON.stringify(toText(form)) === JSON.stringify(toText(old[item])) ? server[item] : form;
			setForms((state) => ({
				ko: keep("ko", state.ko),
				en: keep("en", state.en),
				ja: keep("ja", state.ja)
			}));
			const dirtyThen = dirtyNow.current;
			setHidden((state) => hiddenTexts(state, before, fresh.texts, dirtyThen));
			setSaved(fresh.texts);
			const first = changedLangs(before, fresh.texts)[0];
			if (first) setLang(first);
		} catch {} finally {
			setRereading(false);
		}
	};
	const publishAll = async () => {
		if (busy || rereading) return;
		const drafts = draftLangs(saved);
		const seen = seenAt(saved);
		const publish = () => {
			const edited = drafts.find((item) => dirtyNow.current(item));
			return edited ? Promise.reject(new ApiError(409, "TEXT_EDITED", `${LANG_NAME[edited]} 초안을 고쳤어요 · [${LANG_LABEL[edited]} 고쳐서 공개]를 먼저 눌러 주세요`)) : api.publishTexts(spot.id, seen);
		};
		await run(publish, "글을 모두 공개했어요", () => {
			setSaved((state) => publishedTexts(state, seen));
		}, (error) => {
			if (error instanceof ApiError && error.code === "ADMIN_TEXT_CHANGED") reread();
		});
	};
	const submit = async () => {
		const at = lang;
		setTried(true);
		if (errors.length || busy || rereading) return;
		const text = toText(form);
		const draft = current?.status === "draft";
		let fresh = null;
		const put = async () => {
			await api.putText(spot.id, at, text);
			fresh = await api.spot(spot.id).then((latest) => latest.texts[at], () => null);
		};
		await run(put, draft ? `${LANG_NAME[at]} 글을 고쳐 공개했어요` : `${LANG_NAME[at]} 글을 저장했어요`, () => {
			setSaved((state) => ({
				...state,
				[at]: putText(text, fresh, (/* @__PURE__ */ new Date()).toISOString())
			}));
			setForms((current) => ({
				...current,
				[at]: toForm(text)
			}));
			unhide(at);
			setTried(false);
			onSaved();
		});
	};
	const remove = async () => {
		setSheet(null);
		const at = lang;
		await run(() => api.deleteText(spot.id, at), `${LANG_NAME[at]} 글을 지웠어요`, () => {
			setSaved((state) => ({
				...state,
				[at]: null
			}));
			setForms((current) => ({
				...current,
				[at]: blank()
			}));
			unhide(at);
		});
	};
	const publishImage = (image) => run(() => api.publishImage(spot.id, image.id), `사진을 공개했어요 · ${image.placeName}`, () => {
		setImages((list) => list.map((item) => item.id === image.id ? {
			...item,
			status: "public"
		} : item));
	});
	const dropImage = async () => {
		const image = dropping;
		setDropping(null);
		if (!image) return;
		await run(() => api.deleteImage(spot.id, image.id), image.status === "draft" ? "사진 후보를 버렸어요" : "사진을 내렸어요", () => {
			setImages((list) => list.filter((item) => item.id !== image.id));
		});
	};
	const source = webUrl(spot.sourceUrl);
	const serverText = hidden[lang];
	const saveLabel = saveLabelOf(lang, current?.status ?? null);
	return /* @__PURE__ */ a(M, { children: [
		bar,
		/* @__PURE__ */ a("div", {
			class: "crumb",
			children: /* @__PURE__ */ a("a", {
				href: go("./spots.html"),
				onClick: (event) => {
					if (dirty) {
						event.preventDefault();
						setSheet("leave");
					}
				},
				children: "← 계절 명소"
			})
		}),
		/* @__PURE__ */ a("h1", { children: [
			spot.title,
			" ",
			/* @__PURE__ */ a("span", {
				class: "muted",
				children: period(spot.startDate, spot.endDate)
			})
		] }),
		/* @__PURE__ */ a("p", {
			class: "muted small",
			children: [
				[spot.region, spot.place].filter(Boolean).join(" · ") || "—",
				" · 날짜 출처 ",
				source ? /* @__PURE__ */ a("a", {
					href: source,
					target: "_blank",
					rel: "noopener noreferrer",
					children: shown(spot.sourceName)
				}) : shown(spot.sourceName)
			]
		}),
		/* @__PURE__ */ a("div", {
			class: "tabs",
			role: "tablist",
			"aria-label": "언어",
			children: LANGS.map((item) => /* @__PURE__ */ a("button", {
				role: "tab",
				type: "button",
				"aria-selected": lang === item,
				onClick: () => {
					setLang(item);
					setTried(false);
				},
				children: [
					LANG_LABEL[item],
					" ",
					tabState(saved[item]),
					dirtyIn(item) ? " ·" : ""
				]
			}))
		}),
		/* @__PURE__ */ a("section", {
			class: "box",
			children: [
				current?.status === "draft" ? /* @__PURE__ */ a("p", {
					class: "warn",
					role: "status",
					children: [current.author === "ai" ? "AI 가 쓴 초안이에요" : "확인 대기 글이에요", " · 앱에 아직 안 나가요. 읽어 보고 그대로 공개하거나 고쳐서 공개해 주세요."]
				}) : null,
				serverText === null ? /* @__PURE__ */ a("p", {
					class: "warn",
					role: "status",
					children: "고치는 동안 이 글이 지워졌어요 · 저장하면 다시 생겨요"
				}) : null,
				serverText ? /* @__PURE__ */ a("div", {
					class: "warn",
					role: "status",
					children: [
						/* @__PURE__ */ a("b", { children: "고치는 동안 이 글이 바뀌었어요 · 저장하면 아래 글을 덮어요" }),
						/* @__PURE__ */ a("p", {
							class: "pre",
							children: serverText.body
						}),
						serverText.refs.map((ref) => /* @__PURE__ */ a("p", {
							class: "small",
							children: [
								ref.name,
								" · ",
								ref.url
							]
						})),
						/* @__PURE__ */ a("p", {
							class: "small",
							children: ["글 출처 · ", TEXT_LICENSE_LABEL[serverText.license]]
						})
					]
				}) : null,
				locked ? /* @__PURE__ */ a("p", {
					class: "warn",
					role: "status",
					children: "한국어 글이 공공누리 3유형이라 번역해 올릴 수 없어요"
				}) : null,
				/* @__PURE__ */ a("label", {
					class: "field",
					children: [/* @__PURE__ */ a("span", { children: [
						LANG_NAME[lang],
						" 소개 글 ",
						/* @__PURE__ */ a("span", {
							class: "muted small",
							children: [
								[...form.body].length.toLocaleString("ko-KR"),
								"/",
								BODY_MAX.toLocaleString("ko-KR")
							]
						})
					] }), /* @__PURE__ */ a("textarea", {
						rows: 8,
						disabled: locked,
						value: form.body,
						placeholder: "공식 자료를 참고해 자기 말로 써 주세요",
						onInput: (event) => set({ body: event.currentTarget.value })
					})]
				}),
				lang !== "ko" && !saved[lang] ? /* @__PURE__ */ a("p", {
					class: "muted small",
					children: "비워 두면 앱에 한국어 글이 보여요."
				}) : null
			]
		}),
		/* @__PURE__ */ a("section", {
			class: "box",
			children: [
				/* @__PURE__ */ a("h2", { children: [
					"참고한 곳 (필수 · ",
					10,
					"개까지)"
				] }),
				form.refs.map((ref, index) => /* @__PURE__ */ a("div", {
					class: "row ref-row",
					children: [
						/* @__PURE__ */ a("input", {
							type: "text",
							value: ref.name,
							maxLength: 100,
							placeholder: "이름(예: 창원시청)",
							"aria-label": `참고한 곳 ${index + 1} 이름`,
							disabled: locked,
							onInput: (event) => setRef(index, { name: event.currentTarget.value })
						}),
						/* @__PURE__ */ a("input", {
							class: "grow",
							type: "url",
							value: ref.url,
							maxLength: 500,
							placeholder: "https://",
							"aria-label": `참고한 곳 ${index + 1} 링크`,
							disabled: locked,
							onInput: (event) => setRef(index, { url: event.currentTarget.value })
						}),
						/* @__PURE__ */ a("button", {
							class: "icon-btn",
							type: "button",
							"aria-label": `참고한 곳 ${index + 1} 빼기`,
							disabled: locked || form.refs.length === 1,
							onClick: () => set({ refs: form.refs.filter((_, at) => at !== index) }),
							children: /* @__PURE__ */ a(Icon, { name: "close" })
						})
					]
				})),
				/* @__PURE__ */ a("button", {
					class: "btn quiet small",
					type: "button",
					disabled: locked || form.refs.length >= 10,
					onClick: () => set({ refs: [...form.refs, {
						name: "",
						url: ""
					}] }),
					children: "+ 참고한 곳"
				}),
				/* @__PURE__ */ a("h2", { children: "글 출처" }),
				/* @__PURE__ */ a("select", {
					value: form.license,
					"aria-label": "글 출처",
					disabled: locked,
					onChange: (event) => set({ license: TEXT_LICENSES.find((item) => item === event.currentTarget.value) ?? "own" }),
					children: TEXT_LICENSES.map((item) => /* @__PURE__ */ a("option", {
						value: item,
						children: TEXT_LICENSE_LABEL[item]
					}))
				}),
				/* @__PURE__ */ a("p", {
					class: "muted small",
					children: "공공누리 4유형 · 블로그 · 위키 글은 옮기지 않아요. 3유형은 한국어로만 올릴 수 있어요."
				})
			]
		}),
		/* @__PURE__ */ a(Photos, {
			images,
			busy,
			onPublish: (image) => {
				publishImage(image);
			},
			onDelete: setDropping
		}),
		tried && errors.length ? /* @__PURE__ */ a("ul", {
			class: "errors",
			role: "alert",
			children: errors.map((error) => /* @__PURE__ */ a("li", { children: error }))
		}) : null,
		/* @__PURE__ */ a("div", {
			class: "sticky-cta",
			children: [
				/* @__PURE__ */ a("button", {
					class: "btn quiet",
					type: "button",
					onClick: () => setSheet("preview"),
					children: "앱 미리보기"
				}),
				/* @__PURE__ */ a("span", { class: "sp" }),
				saved[lang] ? /* @__PURE__ */ a("button", {
					class: "btn quiet danger-text",
					type: "button",
					disabled: busy,
					onClick: () => setSheet("delete"),
					children: [LANG_LABEL[lang], " 글 지우기"]
				}) : null,
				draftLangs(saved).length ? /* @__PURE__ */ a("button", {
					class: action === "publish" ? "btn primary" : "btn quiet",
					type: "button",
					disabled: busy || rereading,
					onClick: publishAll,
					children: "글 모두 공개"
				}) : null,
				action === "save" ? /* @__PURE__ */ a("button", {
					class: "btn primary",
					type: "button",
					disabled: busy || rereading || locked,
					onClick: submit,
					children: saveLabel
				}) : null
			]
		}),
		sheet === "preview" ? /* @__PURE__ */ a(SpotPreview, {
			spot,
			forms,
			saved,
			onClose: () => setSheet(null)
		}) : null,
		sheet === "leave" ? /* @__PURE__ */ a(Sheet, {
			title: "저장하지 않고 나갈까요?",
			onClose: () => setSheet(null),
			children: [/* @__PURE__ */ a("p", { children: "고친 글이 저장되지 않아요." }), /* @__PURE__ */ a("div", {
				class: "sheet-foot",
				children: [/* @__PURE__ */ a("button", {
					class: "btn quiet",
					type: "button",
					onClick: () => setSheet(null),
					children: "계속 쓰기"
				}), /* @__PURE__ */ a("a", {
					class: "btn danger",
					href: go("./spots.html"),
					children: "나가기"
				})]
			})]
		}) : null,
		sheet === "delete" ? /* @__PURE__ */ a(Sheet, {
			title: `${LANG_NAME[lang]} 글을 지울까요?`,
			onClose: () => setSheet(null),
			children: [/* @__PURE__ */ a("p", { children: [lang === "ko" ? "한국어 글이 없으면 앱에 소개가 나가지 않아요." : "앱에는 한국어 글이 보여요.", saved[lang]?.author === "ai" ? " 지운 AI 초안은 다시 만들지 않아요." : ""] }), /* @__PURE__ */ a("div", {
				class: "sheet-foot",
				children: [/* @__PURE__ */ a("button", {
					class: "btn quiet",
					type: "button",
					onClick: () => setSheet(null),
					children: "그대로 두기"
				}), /* @__PURE__ */ a("button", {
					class: "btn danger",
					type: "button",
					onClick: remove,
					children: "지우기"
				})]
			})]
		}) : null,
		dropping ? /* @__PURE__ */ a(Sheet, {
			title: dropping.status === "draft" ? "사진 후보를 버릴까요?" : "사진을 내릴까요?",
			onClose: () => setDropping(null),
			children: [/* @__PURE__ */ a("p", { children: [dropping.placeName, " 사진을 지워요. 지운 사진은 AI 가 다시 넣지 않아요."] }), /* @__PURE__ */ a("div", {
				class: "sheet-foot",
				children: [/* @__PURE__ */ a("button", {
					class: "btn quiet",
					type: "button",
					onClick: () => setDropping(null),
					children: "그대로 두기"
				}), /* @__PURE__ */ a("button", {
					class: "btn danger",
					type: "button",
					onClick: dropImage,
					children: dropping.status === "draft" ? "버리기" : "내리기"
				})]
			})]
		}) : null,
		toast
	] });
}
function SpotPage() {
	const { load, reload } = useApi(() => api.spot(spotId), []);
	const missing = /* @__PURE__ */ a(Empty, {
		text: "계절 명소를 찾지 못했어요",
		action: /* @__PURE__ */ a("a", {
			class: "btn quiet",
			href: go("./spots.html"),
			children: "계절 명소로"
		})
	});
	return /* @__PURE__ */ a(Shell, {
		active: "spots",
		title: "소개 글 편집",
		children: spotId ? /* @__PURE__ */ a(Loaded, {
			load,
			retry: () => reload(),
			notFound: missing,
			children: (detail) => /* @__PURE__ */ a(Editor, {
				detail,
				onSaved: () => void 0
			})
		}) : missing
	});
}
mount(/* @__PURE__ */ a(SpotPage, {}));
