import { useEffect as A, useRef as T, useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { Pager, Sheet, useSave } from "./parts.mjs";
import { ApiError, api } from "./api.mjs";
import { SPOT_STATUS_LABEL, canPublishMany, checkLabels, imageLicense, num, pages, photoSourceLabel, pickedDrafts, publishManyError, shotLabel } from "./data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/spot_photos.tsx
function LazyPhoto({ image }) {
	const ref = T(null);
	const [seen, setSeen] = d(false);
	A(() => {
		const target = ref.current;
		if (!target) return;
		const observer = new IntersectionObserver((entries) => {
			if (!entries.some((entry) => entry.isIntersecting)) return;
			setSeen(true);
			observer.disconnect();
		});
		observer.observe(target);
		return () => observer.disconnect();
	}, []);
	return /* @__PURE__ */ a("img", {
		ref,
		class: "spot-photo",
		alt: `${image.placeName} 사진`,
		referrerpolicy: "no-referrer",
		decoding: "async",
		src: seen ? image.thumbnailUrl ?? image.url : void 0
	});
}
function PhotoCard({ image, order, images, many, picked, full, busy, onPick, onPublish, onDrop }) {
	const draft = image.status === "draft";
	const facts = [
		photoSourceLabel(image.source),
		imageLicense(image) ?? "이용 조건 확인 필요",
		image.photographer ? `촬영 ${image.photographer}` : null,
		shotLabel(image.shotMonth)
	].filter(Boolean);
	return /* @__PURE__ */ a("li", {
		class: draft ? void 0 : "public",
		children: [
			/* @__PURE__ */ a(LazyPhoto, { image }),
			/* @__PURE__ */ a("div", {
				class: "photo-state",
				children: [
					/* @__PURE__ */ a("span", {
						class: "muted small",
						children: [order, "번"]
					}),
					/* @__PURE__ */ a("span", {
						class: draft ? "tag pending" : "tag public",
						children: SPOT_STATUS_LABEL[image.status]
					}),
					many && draft ? /* @__PURE__ */ a("label", {
						class: "check",
						children: [/* @__PURE__ */ a("input", {
							type: "checkbox",
							checked: picked,
							disabled: busy || full && !picked,
							"aria-label": `${order}번 ${image.placeName} 고르기`,
							onChange: onPick
						}), "고르기"]
					}) : null
				]
			}),
			/* @__PURE__ */ a("b", { children: image.placeName }),
			/* @__PURE__ */ a("span", {
				class: "muted small",
				children: facts.join(" · ")
			}),
			image.check === void 0 ? null : /* @__PURE__ */ a("span", {
				class: "small",
				children: checkLabels(image.check, images).join(" · ")
			}),
			image.check?.reason ? /* @__PURE__ */ a("span", {
				class: "muted small",
				children: image.check.reason
			}) : null,
			/* @__PURE__ */ a("div", {
				class: "row",
				children: [draft ? /* @__PURE__ */ a("button", {
					class: "btn small",
					type: "button",
					disabled: busy,
					onClick: onPublish,
					children: "공개"
				}) : null, /* @__PURE__ */ a("button", {
					class: "btn quiet small danger-text",
					type: "button",
					disabled: busy,
					onClick: onDrop,
					children: draft ? "버리기" : "내리기"
				})]
			})
		]
	});
}
function Photos({ spotId, initial }) {
	const { run, busy: saving, bar, toast } = useSave();
	const [images, setImages] = d(initial);
	const [chosen, setChosen] = d(/* @__PURE__ */ new Set());
	const [page, setPage] = d(1);
	const [dropping, setDropping] = d(null);
	const [rereading, setRereading] = d(false);
	const top = T(null);
	const busy = saving || rereading;
	const many = canPublishMany(images);
	const picked = pickedDrafts(images, chosen);
	const pickedNow = T(picked);
	pickedNow.current = picked;
	const total = pages(images.length, 24);
	const at = Math.min(page, total);
	const start = (at - 1) * 24;
	const publicCount = images.filter((image) => image.status === "public").length;
	const pick = (image) => setChosen((state) => {
		const next = new Set(state);
		if (!next.delete(image.id)) next.add(image.id);
		return next;
	});
	const turn = (next) => {
		setPage(next);
		top.current?.scrollIntoView();
	};
	const markPublic = (ids) => setImages((list) => list.map((item) => ids.includes(item.id) ? {
		...item,
		status: "public"
	} : item));
	const reread = async () => {
		setRereading(true);
		try {
			setImages((await api.spot(spotId)).images);
		} catch {} finally {
			setRereading(false);
		}
	};
	const publishOne = (image) => run(() => api.publishImage(spotId, image.id), `사진을 공개했어요 · ${image.placeName}`, () => markPublic([image.id]));
	const publishPicked = () => {
		let sent = [];
		const publish = async () => {
			sent = pickedNow.current;
			if (!sent.length) throw new ApiError(400, "NOTHING_PICKED", "고른 사진이 없어요");
			try {
				await api.publishImages(spotId, sent);
			} catch (error) {
				throw publishManyError(error);
			}
		};
		return run(publish, "고른 사진을 공개했어요", () => markPublic(sent), (error) => {
			if (error instanceof ApiError && error.code === "IMAGES_MISSING") reread();
		});
	};
	const drop = async () => {
		const image = dropping;
		setDropping(null);
		if (!image) return;
		await run(() => api.deleteImage(spotId, image.id), image.status === "draft" ? "사진 후보를 버렸어요" : "사진을 내렸어요", () => {
			setImages((list) => list.filter((item) => item.id !== image.id));
		});
	};
	return /* @__PURE__ */ a("section", {
		class: "box photos",
		ref: top,
		children: [
			/* @__PURE__ */ a("div", {
				class: "photos-head",
				children: [/* @__PURE__ */ a("div", {
					class: "row",
					children: [
						/* @__PURE__ */ a("h2", { children: "사진" }),
						images.length ? /* @__PURE__ */ a("span", {
							class: "muted small",
							children: [
								"공개 ",
								num(publicCount),
								"장 · 확인 대기 ",
								num(images.length - publicCount),
								"장"
							]
						}) : null,
						/* @__PURE__ */ a("span", { class: "sp" }),
						many ? /* @__PURE__ */ a("span", {
							class: "muted small",
							role: "status",
							children: picked.length >= 100 ? `한 번에 100장까지 고를 수 있어요` : `${picked.length}장 고름`
						}) : null,
						many ? /* @__PURE__ */ a("button", {
							class: "btn primary small",
							type: "button",
							disabled: busy || !picked.length,
							onClick: () => {
								publishPicked();
							},
							children: "고른 사진 공개"
						}) : null
					]
				}), bar]
			}),
			images.length ? /* @__PURE__ */ a("ul", {
				class: "spot-photos",
				children: images.slice(start, start + 24).map((image, index) => /* @__PURE__ */ a(PhotoCard, {
					image,
					order: start + index + 1,
					images,
					many,
					picked: chosen.has(image.id),
					full: picked.length >= 100,
					busy,
					onPick: () => pick(image),
					onPublish: () => {
						publishOne(image);
					},
					onDrop: () => setDropping(image)
				}, image.id))
			}) : /* @__PURE__ */ a("p", {
				class: "muted",
				children: "사진이 없어요"
			}),
			images.length > 24 ? /* @__PURE__ */ a(Pager, {
				page: at,
				pages: total,
				total: images.length,
				onPage: turn
			}) : null,
			/* @__PURE__ */ a("p", {
				class: "muted small",
				children: ["같은 곳인지 보고 공개해 주세요. 공개한 사진만 앱에 나가요.", many ? " AI 표시는 참고용이에요." : ""]
			}),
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
						onClick: () => {
							drop();
						},
						children: dropping.status === "draft" ? "버리기" : "내리기"
					})]
				})]
			}) : null,
			toast
		]
	});
}
export { Photos };
