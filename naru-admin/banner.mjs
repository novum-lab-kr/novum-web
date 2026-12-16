import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { useEffect as A, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Empty, Loaded, PhonePreview, Shell, StatusTag, go, mount, useApi, useSave } from "./parts.mjs";
import { api } from "./api.mjs";
import { kstToday, period, periodErrors } from "./data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/banner.tsx
var idParam = new URLSearchParams(location.search).get("id");
var bannerId = idParam && /^\d+$/.test(idParam) ? Number(idParam) : null;
async function fetchEdit() {
	const [list, spots] = await Promise.all([api.banners(), api.spots()]);
	const banner = bannerId == null ? null : [...list.active, ...list.ended].find((item) => item.id === bannerId) ?? null;
	return {
		banner,
		live: list.active.filter((item) => item.status === "live" && item.id !== bannerId),
		spots: spots.items,
		missing: Boolean(idParam) && !banner,
		today: kstToday()
	};
}
function EventPicker({ onPick }) {
	const [typed, setTyped] = d("");
	const [found, setFound] = d(null);
	const [error, setError] = d(false);
	A(() => {
		const search = typed.trim();
		if (!search) {
			setFound(null);
			return;
		}
		let live = true;
		const timer = setTimeout(() => {
			api.events({ search }).then((data) => {
				if (live) {
					setFound(data.items);
					setError(false);
				}
			}, () => {
				if (live) setError(true);
			});
		}, 300);
		return () => {
			live = false;
			clearTimeout(timer);
		};
	}, [typed]);
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("input", {
			type: "search",
			class: "pick-search",
			placeholder: "행사 이름으로 찾기",
			"aria-label": "행사 이름으로 찾기",
			value: typed,
			onInput: (event) => setTyped(event.currentTarget.value)
		}),
		error ? /* @__PURE__ */ a("p", {
			class: "bad small",
			children: "찾지 못했어요 · 잠시 뒤 다시"
		}) : null,
		found?.length ? /* @__PURE__ */ a("ul", {
			class: "pick-list",
			children: found.map((row) => /* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("button", {
				type: "button",
				onClick: () => onPick({
					kind: "event",
					id: row.id,
					title: row.title,
					note: row.state === "public" ? null : "공개 상태가 아니라 앱에 안 나가요"
				}),
				children: [
					/* @__PURE__ */ a("b", { children: row.title }),
					" ",
					/* @__PURE__ */ a(StatusTag, { status: row.state }),
					" ",
					/* @__PURE__ */ a("span", {
						class: "muted small",
						children: period(row.startDate, row.endDate)
					})
				]
			}) }))
		}) : null,
		found && !found.length ? /* @__PURE__ */ a("p", {
			class: "muted small",
			children: "맞는 행사가 없어요"
		}) : null
	] });
}
function SpotPicker({ spots, today, onPick }) {
	const [typed, setTyped] = d("");
	const list = spots.filter((spot) => spot.endDate >= today && spot.title.includes(typed.trim()));
	return /* @__PURE__ */ a(M, { children: [
		/* @__PURE__ */ a("input", {
			type: "search",
			class: "pick-search",
			placeholder: "명소 이름으로 거르기",
			"aria-label": "명소 이름으로 거르기",
			value: typed,
			onInput: (event) => setTyped(event.currentTarget.value)
		}),
		/* @__PURE__ */ a("ul", {
			class: "pick-list",
			children: list.slice(0, 30).map((spot) => /* @__PURE__ */ a("li", { children: /* @__PURE__ */ a("button", {
				type: "button",
				onClick: () => onPick({
					kind: "season_spot",
					id: spot.id,
					title: spot.title,
					note: null
				}),
				children: [
					/* @__PURE__ */ a("b", { children: spot.title }),
					" ",
					/* @__PURE__ */ a("span", {
						class: "muted small",
						children: [
							spot.region ?? "",
							" · ",
							period(spot.startDate, spot.endDate)
						]
					})
				]
			}) }))
		}),
		list.length > 30 ? /* @__PURE__ */ a("p", {
			class: "muted small",
			children: [list.length - 30, "곳 더 있어요 · 이름으로 거르세요"]
		}) : null
	] });
}
function BannerPreview({ title, image, live, onClose }) {
	const slides = [...live.map((banner) => ({
		title: banner.target?.title ?? banner.targetId,
		image: banner.target?.image?.thumbnailUrl ?? banner.target?.image?.url ?? null
	})), {
		title,
		image
	}];
	const [at, setAt] = d(slides.length - 1);
	const slide = slides[at] ?? {
		title,
		image
	};
	return /* @__PURE__ */ a(PhonePreview, {
		title: "앱 미리보기 — 홈 메인 배너",
		onClose,
		children: [
			/* @__PURE__ */ a("div", {
				class: "app-banner",
				children: [slide.image ? /* @__PURE__ */ a("img", {
					class: "app-photo contain",
					src: slide.image,
					alt: "",
					referrerpolicy: "no-referrer"
				}) : /* @__PURE__ */ a("div", {
					class: "app-photo contain",
					children: "종류 그림"
				}), /* @__PURE__ */ a("b", { children: slide.title })]
			}),
			/* @__PURE__ */ a("div", {
				class: "dots",
				"aria-label": `${at + 1}/${slides.length}`,
				children: [
					slides.map((_, index) => /* @__PURE__ */ a("i", { class: index === at ? "on" : void 0 })),
					" ",
					/* @__PURE__ */ a("span", {
						class: "muted",
						children: [
							at + 1,
							"/",
							slides.length
						]
					})
				]
			}),
			/* @__PURE__ */ a("div", {
				class: "card-nav",
				children: [/* @__PURE__ */ a("button", {
					class: "btn quiet small",
					type: "button",
					onClick: () => setAt(Math.max(0, at - 1)),
					children: "←"
				}), /* @__PURE__ */ a("button", {
					class: "btn quiet small",
					type: "button",
					onClick: () => setAt(Math.min(slides.length - 1, at + 1)),
					children: "→"
				})]
			})
		]
	});
}
function Form({ edit }) {
	const { run, busy, bar, toast } = useSave();
	const banner = edit.banner;
	const [kind, setKind] = d("event");
	const [target, setTarget] = d(banner ? {
		kind: banner.targetKind,
		id: banner.targetId,
		title: banner.target?.title ?? banner.targetId,
		note: banner.target ? null : "대상이 사라졌어요"
	} : null);
	const [start, setStart] = d(banner?.startDate ?? edit.today);
	const [end, setEnd] = d(banner?.endDate ?? "");
	const [tried, setTried] = d(false);
	const [preview, setPreview] = d(false);
	const errors = [...target ? [] : ["연결할 행사나 계절 명소를 골라 주세요"], ...periodErrors(start, end, edit.today)];
	const taken = Boolean(banner?.takenDownAt);
	const back = () => setTimeout(() => {
		location.href = go("./banners.html");
	}, 700);
	const submit = async (event) => {
		event.preventDefault();
		setTried(true);
		if (errors.length || !target || busy) return;
		if (banner) await run(() => api.editBanner(banner.id, start, end), "기간을 바꿨어요", back);
		else await run(() => api.addBanner(target.kind, target.id, start, end), "배너를 넣었어요", back);
	};
	const takeDown = async () => {
		if (banner) await run(() => api.takeDown(banner.id), "내렸어요", back);
	};
	const image = banner?.target?.image;
	return /* @__PURE__ */ a("form", {
		onSubmit: submit,
		noValidate: true,
		children: [
			bar,
			taken ? /* @__PURE__ */ a("p", {
				class: "warn",
				children: "내린 배너예요 · 기간을 바꿀 수 없어요. 다시 내보내려면 새 배너로 넣어 주세요."
			}) : null,
			/* @__PURE__ */ a("div", {
				class: "form-grid",
				children: [/* @__PURE__ */ a("section", {
					class: "box",
					children: [
						/* @__PURE__ */ a("h2", { children: "연결 대상" }),
						target ? /* @__PURE__ */ a("div", {
							class: "row",
							children: [/* @__PURE__ */ a("span", {
								class: "grow",
								children: [
									/* @__PURE__ */ a("span", {
										class: "muted small",
										children: target.kind === "season_spot" ? "계절 명소" : "행사"
									}),
									/* @__PURE__ */ a("br", {}),
									/* @__PURE__ */ a("b", { children: target.title })
								]
							}), !banner ? /* @__PURE__ */ a("button", {
								class: "btn quiet small",
								type: "button",
								onClick: () => setTarget(null),
								children: "다시 고르기"
							}) : null]
						}) : /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("div", {
							class: "seg",
							role: "group",
							"aria-label": "대상 종류",
							children: [/* @__PURE__ */ a("button", {
								type: "button",
								class: kind === "event" ? "on" : void 0,
								"aria-pressed": kind === "event",
								onClick: () => setKind("event"),
								children: "행사"
							}), /* @__PURE__ */ a("button", {
								type: "button",
								class: kind === "season_spot" ? "on" : void 0,
								"aria-pressed": kind === "season_spot",
								onClick: () => setKind("season_spot"),
								children: "계절 명소"
							})]
						}), kind === "event" ? /* @__PURE__ */ a(EventPicker, { onPick: setTarget }) : /* @__PURE__ */ a(SpotPicker, {
							spots: edit.spots,
							today: edit.today,
							onPick: setTarget
						})] }),
						target?.note ? /* @__PURE__ */ a("p", {
							class: "bad small",
							children: target.note
						}) : null,
						banner ? /* @__PURE__ */ a("p", {
							class: "muted small",
							children: "대상은 바꿀 수 없어요 · 다른 대상이면 이 배너를 내리고 새로 넣어 주세요."
						}) : null,
						/* @__PURE__ */ a("p", {
							class: "muted small",
							children: "사진 · 제목은 대상의 것을 앱이 그대로 써요. 사진이 없으면 종류 그림으로 보여요."
						})
					]
				}), /* @__PURE__ */ a("section", {
					class: "box",
					children: [
						/* @__PURE__ */ a("h2", { children: "노출 기간" }),
						/* @__PURE__ */ a("div", {
							class: "row",
							children: [
								/* @__PURE__ */ a("input", {
									type: "date",
									"aria-label": "시작",
									value: start,
									disabled: taken,
									onInput: (event) => setStart(event.currentTarget.value)
								}),
								" ~",
								/* @__PURE__ */ a("input", {
									type: "date",
									"aria-label": "끝",
									value: end,
									min: edit.today,
									disabled: taken,
									onInput: (event) => setEnd(event.currentTarget.value)
								})
							]
						}),
						/* @__PURE__ */ a("p", {
							class: "muted small",
							children: "끝나는 날이 지나면 저절로 내려가요."
						})
					]
				})]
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
						disabled: !target,
						onClick: () => setPreview(true),
						children: "앱 미리보기"
					}),
					/* @__PURE__ */ a("span", { class: "sp" }),
					banner && !taken ? /* @__PURE__ */ a("button", {
						class: "btn quiet danger-text",
						type: "button",
						disabled: busy,
						onClick: takeDown,
						children: "내리기"
					}) : null,
					!taken ? /* @__PURE__ */ a("button", {
						class: "btn primary",
						type: "submit",
						disabled: busy,
						children: "저장"
					}) : null
				]
			}),
			preview && target ? /* @__PURE__ */ a(BannerPreview, {
				title: target.title,
				image: image?.thumbnailUrl ?? image?.url ?? null,
				live: edit.live,
				onClose: () => setPreview(false)
			}) : null,
			toast
		]
	});
}
function BannerPage() {
	const { load, reload } = useApi(fetchEdit, []);
	return /* @__PURE__ */ a(Shell, {
		active: "banners",
		title: idParam ? "배너 수정" : "배너 등록",
		children: [
			/* @__PURE__ */ a("div", {
				class: "crumb",
				children: /* @__PURE__ */ a("a", {
					href: go("./banners.html"),
					children: "← 홈 배너"
				})
			}),
			/* @__PURE__ */ a("h1", { children: idParam ? "배너 수정" : "배너 등록" }),
			/* @__PURE__ */ a(Loaded, {
				load,
				retry: () => reload(),
				children: (edit) => edit.missing ? /* @__PURE__ */ a(Empty, {
					text: "배너를 찾지 못했어요",
					action: /* @__PURE__ */ a("a", {
						class: "btn quiet",
						href: go("./banners.html"),
						children: "홈 배너로"
					})
				}) : /* @__PURE__ */ a(Form, { edit })
			})
		]
	});
}
mount(/* @__PURE__ */ a(BannerPage, {}));
