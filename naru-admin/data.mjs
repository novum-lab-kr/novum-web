import { HIDE_REASONS, LANGS, SEASONS } from "./contract.mjs";
import { ApiError } from "./api.mjs";
// src/data.mts
var STATE_LABEL = {
	public: "공개",
	hidden: "숨김",
	pending: "확인 대기"
};
var REASON_LABEL = {
	detail_gap: "상세 빈",
	date_changed: "날짜 바뀜",
	place_changed: "장소 바뀜",
	ai_category: "분류 애매"
};
var REASON_NOTE = {
	detail_gap: "소개 글과 쓸 사진이 둘 다 없어요",
	date_changed: "수집에서 날짜가 바뀌었어요",
	place_changed: "수집에서 장소가 바뀌었어요",
	ai_category: "AI 가 종류를 붙인 행사예요"
};
var CATEGORY_LABEL = {
	concert: "콘서트",
	performance: "공연",
	festival: "축제",
	exhibition: "전시"
};
var SOURCE_LABEL = {
	tourapi_kor: "TourAPI(국문)",
	tourapi_eng: "TourAPI(영문)",
	cultureinfo: "문화포털",
	festival_std: "축제 표준데이터",
	tourapi_kor_place: "TourAPI 장소(국문)",
	tourapi_eng_place: "TourAPI 장소(영문)",
	tourapi_jpn_place: "TourAPI 장소(일문)"
};
var sourceLabel = (source) => source == null ? "—" : SOURCE_LABEL[source] ?? source;
var HIDE_REASON_LABEL = {
	ended: "끝남",
	duplicate: "중복",
	wrong: "잘못된 정보",
	other: "기타"
};
var LANG_LABEL = {
	ko: "한",
	en: "EN",
	ja: "日"
};
var LANG_NAME = {
	ko: "한국어",
	en: "영어",
	ja: "일본어"
};
var SPOT_STATUS_LABEL = {
	draft: "확인 대기",
	public: "공개"
};
var TEXT_LICENSE_LABEL = {
	own: "직접 씀",
	kogl1: "공공누리 1유형",
	kogl3: "공공누리 3유형"
};
var RUN_STATUS_LABEL = {
	running: "도는 중",
	success: "성공",
	partial: "일부 실패",
	failed: "실패"
};
function monthDay(iso) {
	const [, month, day] = iso.split("-");
	return `${Number(month)}/${Number(day)}`;
}
var period = (start, end) => start === end ? monthDay(start) : `${monthDay(start)}~${monthDay(end)}`;
function kstTime(iso) {
	const date = new Date(Date.parse(iso) + 324e5);
	if (Number.isNaN(date.getTime())) return iso;
	const pad = (value) => String(value).padStart(2, "0");
	return `${date.getUTCMonth() + 1}/${date.getUTCDate()} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}
var kstToday = (now = /* @__PURE__ */ new Date()) => new Date(now.getTime() + 324e5).toISOString().slice(0, 10);
var PERIOD_LABEL = {
	live: "진행 중",
	scheduled: "예정",
	ended: "종료"
};
function periodStatus(start, end, today) {
	if (end < today) return "ended";
	return start > today ? "scheduled" : "live";
}
var num = (value) => value == null ? "—" : value.toLocaleString("ko-KR");
var shown = (value) => value?.trim() ? value : "—";
var pages = (total, pageSize) => Math.max(1, Math.ceil(total / pageSize));
var quickPublish = (row) => !row.reasons.includes("detail_gap");
function nextCardIndex(index, totalAfter) {
	if (totalAfter <= 0) return 0;
	return Math.min(index, totalAfter - 1);
}
var changed = (row) => (row.before ?? "") !== (row.after ?? "");
function compareRows(event) {
	const before = event.previous;
	if (!before) return null;
	return [
		{
			label: "이름",
			before: before.title,
			after: event.title
		},
		{
			label: "기간",
			before: `${before.startDate} ~ ${before.endDate}`,
			after: `${event.startDate} ~ ${event.endDate}`
		},
		{
			label: "장소",
			before: before.place,
			after: event.place
		},
		{
			label: "종류",
			before: CATEGORY_LABEL[before.category],
			after: CATEGORY_LABEL[event.category]
		}
	];
}
function imageLicense(image) {
	const match = /^Type(\d)$/.exec(image?.license ?? "");
	return match ? `공공누리 ${match[1]}유형` : null;
}
function webUrl(value) {
	if (!value || !/^https?:\/\/\S+$/i.test(value)) return null;
	try {
		const url = new URL(value);
		return (url.protocol === "http:" || url.protocol === "https:") && url.hostname ? url.href : null;
	} catch {
		return null;
	}
}
function hideError(reason, note) {
	if (!reason) return "이유를 골라 주세요";
	if ([...note.trim()].length > 50) return `50자까지 쓸 수 있어요`;
	if (reason === "other" && !note.trim()) return "기타는 이유를 한 줄 적어 주세요";
	return null;
}
function move(list, index, delta) {
	const target = index + delta;
	if (index < 0 || index >= list.length || target < 0 || target >= list.length) return list;
	const next = [...list];
	const [item] = next.splice(index, 1);
	next.splice(target, 0, item);
	return next;
}
function notShown(banner, spotEnds, today) {
	if (!banner.target) return "대상이 사라졌어요";
	if (banner.targetKind === "event" && !banner.target.isPublic) return "행사가 공개 상태가 아니에요";
	const spotEnd = banner.targetKind === "season_spot" ? spotEnds.get(banner.targetId) : void 0;
	if (spotEnd && spotEnd < today) return "계절 명소 기간이 끝났어요";
	return null;
}
function periodErrors(start, end, today) {
	if (!start || !end) return ["노출 기간을 넣어 주세요"];
	if (end < start) return ["끝나는 날이 시작보다 빨라요"];
	if (end < today) return ["이미 지난 기간이에요"];
	return [];
}
var BODY_MAX = 2e3;
var langLocked = (koLicense, lang) => koLicense === "kogl3" && lang !== "ko";
function textErrors(form, lang, otherLangsWritten) {
	const errors = [];
	if (!form.body.trim()) errors.push("소개 글을 써 주세요");
	if ([...form.body.trim()].length > 2e3) errors.push(`소개 글은 ${BODY_MAX.toLocaleString("ko-KR")}자까지예요`);
	const refs = form.refs.filter((ref) => ref.name.trim() || ref.url.trim());
	if (!refs.length) errors.push("참고한 곳을 하나 이상 넣어 주세요");
	if (refs.length > 10) errors.push(`참고한 곳은 10개까지예요`);
	for (const ref of refs) {
		if (!ref.name.trim()) errors.push(`참고한 곳 이름을 넣어 주세요: ${ref.url.trim()}`);
		if (!webUrl(ref.url.trim())) errors.push(`링크 모양이 아니에요: ${ref.url.trim() || ref.name.trim()}`);
	}
	if (form.license === "kogl3" && lang !== "ko") errors.push("공공누리 3유형 글은 번역해 올릴 수 없어요");
	if (form.license === "kogl3" && lang === "ko" && otherLangsWritten) errors.push("영어 · 일본어 글(확인 대기 포함)이 있어 3유형으로 바꿀 수 없어요 · 먼저 지워 주세요");
	return errors;
}
var hasDraft = (spot) => LANGS.some((lang) => spot.textStatus[lang] === "draft") || spot.images.draft > 0;
var nameMatches = (spot, typed) => spot.title.includes(typed.trim());
var SEASON_NAME = {
	spring: "봄",
	summer: "여름",
	autumn: "가을",
	winter: "겨울"
};
var bySeason = (spots) => {
	const groups = [...SEASONS, null].map((season) => ({
		season,
		spots: []
	}));
	for (const spot of spots) groups.find((group) => group.season === (spot.season ?? null))?.spots.push(spot);
	return groups.filter((group) => group.spots.length);
};
var koShown = (spot) => spot.textStatus.ko === "public";
var textAction = (status, dirty) => status === "draft" && !dirty ? "publish" : "save";
var draftLangs = (texts) => LANGS.filter((lang) => texts[lang]?.status === "draft");
var seenAt = (texts) => ({
	ko: texts.ko?.updatedAt ?? null,
	en: texts.en?.updatedAt ?? null,
	ja: texts.ja?.updatedAt ?? null
});
var changedLangs = (before, after) => LANGS.filter((lang) => (before[lang]?.updatedAt ?? null) !== (after[lang]?.updatedAt ?? null));
function hiddenTexts(prev, before, after, dirty) {
	const next = { ...prev };
	for (const lang of changedLangs(before, after)) if (dirty(lang)) next[lang] = after[lang];
	else delete next[lang];
	return next;
}
function publishedTexts(texts, seen) {
	const next = { ...texts };
	for (const lang of LANGS) {
		const text = texts[lang];
		if (text && text.updatedAt === seen[lang]) next[lang] = {
			...text,
			status: "public"
		};
	}
	return next;
}
function putText(sent, fresh, now) {
	const same = fresh?.status === "public" && fresh.body === sent.body && fresh.license === sent.license && fresh.refs.length === sent.refs.length && fresh.refs.every((ref, index) => ref.name === sent.refs[index]?.name && ref.url === sent.refs[index]?.url);
	return {
		...sent,
		status: "public",
		author: "operator",
		updatedAt: same ? fresh.updatedAt : now
	};
}
var PHOTO_SOURCE_LABEL = {
	tourapi_kor: "TourAPI",
	photo_gallery: "한국관광공사 포토코리아"
};
var photoSourceLabel = (source) => PHOTO_SOURCE_LABEL[source] ?? source;
function shotLabel(shotMonth) {
	if (!shotMonth) return null;
	const [year, month] = shotMonth.split("-");
	return month ? `${year}년 ${Number(month)}월 촬영` : `${year}년 촬영`;
}
var canPublishMany = (images) => images.some((image) => image.check !== void 0);
var pickedDrafts = (images, chosen) => images.filter((image) => image.status === "draft" && chosen.has(image.id)).map((image) => image.id);
function checkLabels(check, images) {
	if (!check) return ["AI 안 봄"];
	const labels = [{
		yes: "AI 계절 보임",
		no: "AI 계절 안 보임",
		unsure: "AI 계절 헷갈림"
	}[check.season]];
	if (check.place !== "yes") labels.push(check.place === "no" ? "다른 곳으로 보임" : "같은 곳인지 헷갈림");
	if (check.sameSceneAs !== null) {
		const index = images.findIndex((image) => image.id === check.sameSceneAs);
		labels.push(index < 0 ? "다른 사진과 같은 장면" : `${index + 1}번과 같은 장면`);
	}
	return labels;
}
var publishManyError = (error) => error instanceof ApiError && error.status === 404 && error.code !== "NOT_API" ? new ApiError(404, "IMAGES_MISSING", "고른 사진 중 없어진 것이 있어 한 장도 공개되지 않았어요 · 목록을 확인하고 다시 공개해 주세요") : error;
function appText(bodies, lang) {
	const own = bodies[lang]?.trim();
	if (own) return {
		text: own,
		fallback: false
	};
	return {
		text: bodies.ko?.trim() || null,
		fallback: lang !== "ko"
	};
}
var changeLine = (changes) => changes ? `새로 ${num(changes.new)} · 바뀜 ${num(changes.changed)} · 사라짐 ${num(changes.goneEnded + changes.goneOther)}` : "새로 · 바뀜 · 사라짐 수는 셈 전이에요";
var counted = (day, since) => since != null && day >= since;
var FIELD_LABEL = {
	state: "상태",
	category: "종류",
	banner: "배너 등록",
	period: "노출 기간",
	take_down: "내림",
	order: "배너 순서",
	image: "사진",
	image_status: "사진 공개"
};
function fieldLabel(field) {
	const text = /^text:(ko|en|ja)$/.exec(field);
	if (text) return `소개 글(${LANG_LABEL[text[1]]})`;
	const status = /^text_status:(ko|en|ja)$/.exec(field);
	if (status) return `소개 글 공개(${LANG_LABEL[status[1]]})`;
	return FIELD_LABEL[field] ?? field;
}
function changeValue(change, value) {
	if (value == null) return "—";
	if (change.field === "state" && typeof value === "string" && value in STATE_LABEL) return STATE_LABEL[value];
	if (change.field === "category" && typeof value === "string" && value in CATEGORY_LABEL) return CATEGORY_LABEL[value];
	if (change.field === "take_down" && typeof value === "string") return kstTime(value);
	if ((change.field === "image_status" || change.field.startsWith("text_status:")) && (value === "draft" || value === "public")) return SPOT_STATUS_LABEL[value];
	if (Array.isArray(value)) return value.join(", ");
	if (typeof value === "object") {
		const record = value;
		if (typeof record.startDate === "string" && typeof record.endDate === "string") return period(record.startDate, record.endDate);
		if (change.field === "image" && typeof record.placeName === "string") return `${record.placeName} 사진`;
		if (typeof record.body === "string") return [...record.body].length > 30 ? `${[...record.body].slice(0, 30).join("")}…` : record.body;
		return JSON.stringify(value);
	}
	return String(value);
}
function changeReason(reason) {
	if (!reason) return null;
	if (reason === "ai_draft") return "AI 초안";
	const [code, ...rest] = reason.split(" · ");
	const label = HIDE_REASONS.find((item) => item === code);
	return label ? [HIDE_REASON_LABEL[label], ...rest].join(" · ") : reason;
}
var minutesLeft = (seconds) => Math.max(1, Math.ceil(seconds / 60));
export { BODY_MAX, CATEGORY_LABEL, HIDE_REASON_LABEL, LANG_LABEL, LANG_NAME, PERIOD_LABEL, REASON_LABEL, REASON_NOTE, RUN_STATUS_LABEL, SEASON_NAME, SPOT_STATUS_LABEL, STATE_LABEL, TEXT_LICENSE_LABEL, appText, bySeason, canPublishMany, changeLine, changeReason, changeValue, changed, changedLangs, checkLabels, compareRows, counted, draftLangs, fieldLabel, hasDraft, hiddenTexts, hideError, imageLicense, koShown, kstTime, kstToday, langLocked, minutesLeft, monthDay, move, nameMatches, nextCardIndex, notShown, num, pages, period, periodErrors, periodStatus, photoSourceLabel, pickedDrafts, publishManyError, publishedTexts, putText, quickPublish, seenAt, shotLabel, shown, sourceLabel, textAction, textErrors, webUrl };
