import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { Icon, Loaded, Shell, go, mount, useApi } from "./parts.mjs";
import { ChartCard, Donut, Legend, Meters, TONES } from "./charts.mjs";
import { api } from "./api.mjs";
import { REASON_LABEL, RUN_STATUS_LABEL, changeLine, kstTime, num } from "./data.mjs";
import { LANGS, REVIEW_REASONS } from "./contract.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/index.tsx
function PendingCard({ review }) {
	if (!review.total) return /* @__PURE__ */ a("section", {
		class: "box card done",
		children: [/* @__PURE__ */ a("h2", { children: "확인 대기" }), /* @__PURE__ */ a("p", { children: "오늘 확인할 행사가 없어요" })]
	});
	return /* @__PURE__ */ a("section", {
		class: "box card todo",
		children: [
			/* @__PURE__ */ a("h2", { children: ["확인 대기 ", /* @__PURE__ */ a("b", {
				class: "big",
				children: [review.total, "건"]
			})] }),
			/* @__PURE__ */ a("p", {
				class: "chips",
				children: REVIEW_REASONS.filter((reason) => review.byReason[reason]).map((reason) => /* @__PURE__ */ a("a", {
					class: "chip",
					href: go("./pending.html", { reason }),
					children: [
						REASON_LABEL[reason],
						" ",
						review.byReason[reason]
					]
				}))
			}),
			/* @__PURE__ */ a("a", {
				class: "btn primary cta",
				href: go("./pending.html"),
				children: "확인 대기 처리"
			})
		]
	});
}
function CollectCard({ last }) {
	return /* @__PURE__ */ a("a", {
		class: "box card link",
		href: go("./collect.html"),
		children: [/* @__PURE__ */ a("h2", { children: "어제 수집" }), last ? /* @__PURE__ */ a(M, { children: [
			/* @__PURE__ */ a("p", { children: [
				kstTime(last.startedAt),
				" · ",
				RUN_STATUS_LABEL[last.status]
			] }),
			/* @__PURE__ */ a("p", {
				class: "muted",
				children: changeLine(last.changes)
			}),
			last.status === "failed" || last.status === "partial" ? /* @__PURE__ */ a("p", {
				class: "bad",
				children: [/* @__PURE__ */ a(Icon, {
					name: "error",
					small: true
				}), "실패한 출처가 있어요"]
			}) : null
		] }) : /* @__PURE__ */ a("p", {
			class: "muted",
			children: "수집 기록이 없어요"
		})]
	});
}
function SpotCard({ spots }) {
	const drafts = spots.drafts.texts + spots.drafts.images;
	if (!drafts && !LANGS.some((lang) => spots.missing[lang])) return null;
	return /* @__PURE__ */ a("section", {
		class: "box card",
		children: [/* @__PURE__ */ a("h2", { children: "계절 명소 소개 글" }), /* @__PURE__ */ a("p", {
			class: "chips",
			children: [
				drafts ? /* @__PURE__ */ a("a", {
					class: "chip",
					href: go("./spots.html", { draft: "1" }),
					children: [
						"확인 대기 글 ",
						spots.drafts.texts,
						" · 사진 ",
						spots.drafts.images
					]
				}) : null,
				spots.missing.ko ? /* @__PURE__ */ a("a", {
					class: "chip",
					href: go("./spots.html", { missing: "ko" }),
					children: [
						"한국어 아직 ",
						spots.missing.ko,
						"곳"
					]
				}) : null,
				spots.missing.en ? /* @__PURE__ */ a("a", {
					class: "chip",
					href: go("./spots.html", { missing: "en" }),
					children: [
						"영어 아직 ",
						spots.missing.en,
						"곳"
					]
				}) : null,
				spots.missing.ja ? /* @__PURE__ */ a("a", {
					class: "chip",
					href: go("./spots.html", { missing: "ja" }),
					children: [
						"일본어 아직 ",
						spots.missing.ja,
						"곳"
					]
				}) : null
			]
		})]
	});
}
function BannerCard({ banners }) {
	return /* @__PURE__ */ a("a", {
		class: "box card link",
		href: go("./banners.html"),
		children: [/* @__PURE__ */ a("h2", { children: "홈 배너" }), banners.live ? /* @__PURE__ */ a("p", { children: [
			"노출 중 ",
			banners.live,
			"/",
			banners.limit
		] }) : /* @__PURE__ */ a("p", {
			class: "muted",
			children: "앱 홈에 배너가 없어요"
		})]
	});
}
function DashCharts({ data }) {
	const reasons = REVIEW_REASONS.map((reason, index) => ({
		label: REASON_LABEL[reason],
		value: data.review.byReason[reason],
		tone: TONES[index % TONES.length] ?? "c1"
	}));
	const changes = data.lastCollect?.changes ?? null;
	const { live, limit } = data.banners;
	return /* @__PURE__ */ a("div", {
		class: "charts",
		children: [
			/* @__PURE__ */ a(ChartCard, {
				title: "확인 대기 사유",
				children: /* @__PURE__ */ a("div", {
					class: "donut-row",
					children: [/* @__PURE__ */ a(Donut, {
						parts: reasons,
						center: `${num(data.review.total)}건`,
						sub: "확인 대기",
						label: `확인 대기 ${data.review.total}건 사유별`
					}), /* @__PURE__ */ a(Legend, { items: reasons.map((part) => ({
						label: part.label,
						value: num(part.value),
						tone: part.tone
					})) })]
				})
			}),
			/* @__PURE__ */ a(ChartCard, {
				title: "어제 수집 변화",
				note: changes ? `행사 ${num(changes.previous)} → ${num(changes.current)}` : void 0,
				children: changes ? /* @__PURE__ */ a(Meters, { parts: [
					{
						label: "새로",
						value: changes.new,
						tone: "c1"
					},
					{
						label: "바뀜",
						value: changes.changed,
						tone: "c4"
					},
					{
						label: "사라짐",
						value: changes.goneEnded + changes.goneOther,
						tone: "c2"
					}
				] }) : /* @__PURE__ */ a("p", {
					class: "muted",
					children: data.lastCollect ? changeLine(null) : "수집 기록이 없어요"
				})
			}),
			/* @__PURE__ */ a(ChartCard, {
				title: "홈 배너 노출",
				children: /* @__PURE__ */ a("div", {
					class: "donut-row",
					children: [/* @__PURE__ */ a(Donut, {
						parts: [{
							label: "노출 중",
							value: live,
							tone: "c3"
						}],
						total: limit,
						center: `${live}/${limit}`,
						sub: "노출 중",
						label: `홈 배너 노출 ${live}/${limit}`
					}), /* @__PURE__ */ a(Legend, { items: [{
						label: "노출 중",
						value: num(live),
						tone: "c3"
					}, {
						label: "빈 자리",
						value: num(Math.max(limit - live, 0)),
						tone: "not-yet"
					}] })]
				})
			})
		]
	});
}
function MainPage() {
	const { load, reload } = useApi(() => api.dashboard(), []);
	return /* @__PURE__ */ a(Shell, {
		active: "index",
		title: "메인",
		children: [/* @__PURE__ */ a("h1", { children: "오늘 할 일" }), /* @__PURE__ */ a(Loaded, {
			load,
			retry: () => reload(),
			skeleton: 4,
			children: (data) => {
				const { missing, drafts } = data.seasonSpots;
				const nothing = !data.review.total && !LANGS.some((lang) => missing[lang]) && !drafts.texts && !drafts.images;
				return /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("div", {
					class: "cards",
					children: [
						nothing ? /* @__PURE__ */ a("p", {
							class: "all-done",
							children: "오늘 할 일 없음"
						}) : null,
						/* @__PURE__ */ a(PendingCard, { review: data.review }),
						/* @__PURE__ */ a(CollectCard, { last: data.lastCollect }),
						/* @__PURE__ */ a(SpotCard, { spots: data.seasonSpots }),
						/* @__PURE__ */ a(BannerCard, { banners: data.banners })
					]
				}), /* @__PURE__ */ a(DashCharts, { data })] });
			}
		})]
	});
}
mount(/* @__PURE__ */ a(MainPage, {}));
