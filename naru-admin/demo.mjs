import { ApiError } from "./api.mjs";
import { CATEGORIES, LANGS, REVIEW_REASONS } from "./contract.mjs";
// src/demo.mts
var DEMO_TODAY = "2026-12-16";
var BANNER_LIMIT = 5;
var photo = (label) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="640" height="420" fill="#DFE3EA"/><text x="320" y="220" font-size="28" text-anchor="middle" fill="#595F68" font-family="sans-serif">${label}</text></svg>`)}`;
var image = (label, license, source) => ({
	url: photo(label),
	thumbnailUrl: photo(label),
	license,
	source
});
var event = (fields) => ({
	titleEn: null,
	categoryOverridden: false,
	address: null,
	images: [],
	overview: null,
	price: null,
	playtime: null,
	homepage: null,
	reasons: [],
	queuedAt: null,
	previous: null,
	hideReason: null,
	hideNote: null,
	...fields
});
var EVENTS = [
	event({
		id: "cultureinfo:301",
		title: "2027 봄 국악 한마당",
		category: "performance",
		state: "pending",
		startDate: "2027-04-12",
		endDate: "2027-04-14",
		place: "국립국악원 예악당",
		region: "서울",
		source: "cultureinfo",
		reasons: ["place_changed"],
		queuedAt: "2026-12-14T18:05:00Z",
		previous: {
			title: "2027 봄 국악 한마당",
			category: "performance",
			startDate: "2027-04-12",
			endDate: "2027-04-14",
			place: "세종문화회관 대극장"
		},
		overview: "봄을 맞아 국악 명인들이 한자리에 모입니다.",
		price: "전석 30,000원",
		playtime: "19:30",
		homepage: "https://www.gugak.go.kr/",
		images: [image("사진 1", null, "cultureinfo")]
	}),
	event({
		id: "tourapi_kor:2871",
		title: "겨울 빛 축제",
		category: "festival",
		state: "pending",
		startDate: "2026-12-20",
		endDate: "2027-01-31",
		place: "청계천 일대",
		region: "서울",
		source: "tourapi_kor",
		reasons: ["detail_gap"],
		queuedAt: "2026-12-13T18:04:00Z"
	}),
	event({
		id: "cultureinfo:415",
		title: "한국 근대 미술 특별전",
		category: "exhibition",
		state: "pending",
		startDate: "2027-01-10",
		endDate: "2027-03-30",
		place: "국립현대미술관 서울",
		region: "서울",
		source: "cultureinfo",
		reasons: ["detail_gap"],
		queuedAt: "2026-12-14T18:06:00Z"
	}),
	event({
		id: "cultureinfo:420",
		title: "신년 음악회",
		category: "concert",
		state: "pending",
		startDate: "2027-01-02",
		endDate: "2027-01-02",
		place: "예술의전당 콘서트홀",
		region: "서울",
		source: "cultureinfo",
		reasons: ["ai_category"],
		queuedAt: "2026-12-14T18:07:00Z",
		overview: "새해 첫 무대를 오케스트라와 함께 엽니다.",
		price: "R석 80,000원 · S석 60,000원",
		images: [image("사진 1", null, "cultureinfo"), image("사진 2", null, "cultureinfo")]
	}),
	event({
		id: "cultureinfo:433",
		title: "세종 겨울 연극제",
		category: "performance",
		state: "pending",
		startDate: "2027-01-15",
		endDate: "2027-02-02",
		place: "세종문화회관 M씨어터",
		region: "서울",
		source: "cultureinfo",
		reasons: ["date_changed"],
		queuedAt: "2026-12-14T18:08:00Z",
		previous: {
			title: "세종 겨울 연극제",
			category: "performance",
			startDate: "2027-01-08",
			endDate: "2027-01-26",
			place: "세종문화회관 M씨어터"
		},
		overview: "겨울 무대를 채우는 창작극 다섯 편."
	}),
	event({
		id: "tourapi_kor:2903",
		title: "궁중 문화 축전 겨울",
		category: "festival",
		state: "pending",
		startDate: "2027-02-05",
		endDate: "2027-02-09",
		place: "경복궁",
		region: "서울",
		source: "tourapi_kor",
		reasons: ["detail_gap", "date_changed"],
		queuedAt: "2026-12-14T18:09:00Z",
		previous: {
			title: "궁중 문화 축전 겨울",
			category: "festival",
			startDate: "2027-02-04",
			endDate: "2027-02-08",
			place: "경복궁"
		}
	}),
	event({
		id: "cultureinfo:448",
		title: "도자 공예 기획전",
		category: "exhibition",
		state: "pending",
		startDate: "2027-01-20",
		endDate: "2027-02-28",
		place: "서울공예박물관",
		region: "서울",
		source: "cultureinfo",
		reasons: ["detail_gap"],
		queuedAt: "2026-12-14T18:10:00Z"
	}),
	event({
		id: "tourapi_kor:1554",
		title: "서울재즈페스티벌 2027",
		titleEn: "Seoul Jazz Festival 2027",
		category: "concert",
		state: "public",
		startDate: "2027-05-22",
		endDate: "2027-05-24",
		place: "올림픽공원",
		region: "서울",
		source: "tourapi_kor",
		overview: "봄밤 올림픽공원에서 열리는 재즈 축제.",
		images: [image("사진 1", "Type1", "tourapi_kor")],
		homepage: "https://www.seouljazz.co.kr/"
	}),
	event({
		id: "tourapi_kor:1602",
		title: "진해 군항제",
		titleEn: "Jinhae Gunhangje Festival",
		category: "festival",
		state: "public",
		startDate: "2027-03-25",
		endDate: "2027-04-10",
		place: "진해구 일대",
		region: "경남",
		source: "tourapi_kor",
		images: [image("사진 1", "Type3", "tourapi_kor")]
	}),
	event({
		id: "cultureinfo:390",
		title: "연말 갈라 콘서트",
		category: "concert",
		state: "hidden",
		startDate: "2026-12-28",
		endDate: "2026-12-28",
		place: "롯데콘서트홀",
		region: "서울",
		source: "cultureinfo",
		hideReason: "duplicate",
		hideNote: "같은 행사가 두 출처에서 들어옴"
	}),
	event({
		id: "festival_std:77",
		title: "화천 산천어축제",
		category: "festival",
		state: "public",
		startDate: "2027-01-09",
		endDate: "2027-01-31",
		place: "화천천 일대",
		region: "강원",
		source: "festival_std"
	}),
	event({
		id: "cultureinfo:211",
		title: "가을 단풍 음악회",
		category: "concert",
		state: "public",
		startDate: "2026-11-01",
		endDate: "2026-11-02",
		place: "남산골한옥마을",
		region: "서울",
		source: "cultureinfo"
	})
];
var DEMO_SEASON = {
	"ss-cherry-yeouido": "spring",
	"ss-foliage-odaesan": "autumn",
	"ss-foliage-jirisan": "autumn",
	"ss-snow-gwanggyosan": "winter",
	"ss-snow-gamaksan": "winter"
};
var SPOTS = [
	{
		id: "ss-cherry-yeouido",
		title: "여의도 윤중로 벚꽃",
		titleEn: "Yeouido Yunjung-ro Cherry Blossoms",
		titleJa: "汝矣島 輪中路の桜",
		startDate: "2027-03-29",
		endDate: "2027-04-01",
		region: "서울",
		place: "여의도 윤중로",
		sourceName: "기상청 날씨누리 · 봄꽃 개화 현황(벚꽃 · 2026 관측)",
		sourceUrl: "https://www.weather.go.kr/w/forecast/life/seasonal-observation/spring-flower.do"
	},
	{
		id: "ss-foliage-odaesan",
		title: "오대산 단풍",
		titleEn: "Odaesan Autumn Foliage",
		titleJa: "五台山の紅葉",
		startDate: "2027-10-01",
		endDate: "2027-10-15",
		region: "강원",
		place: "오대산국립공원",
		sourceName: "기상청 기상자료개방포털 · 계절관측 평년값(1991~2020)",
		sourceUrl: "https://data.kma.go.kr/data/seasonObs/seasonObsDataList.do?pgmNo=648&tabNo=1"
	},
	{
		id: "ss-foliage-jirisan",
		title: "지리산 단풍",
		titleEn: "Jirisan Autumn Foliage",
		titleJa: "智異山の紅葉",
		startDate: "2027-10-11",
		endDate: "2027-10-23",
		region: "전북",
		place: "지리산국립공원(남원)",
		sourceName: "기상청 기상자료개방포털 · 계절관측 평년값(1991~2020)",
		sourceUrl: "https://data.kma.go.kr/data/seasonObs/seasonObsDataList.do?pgmNo=648&tabNo=1"
	},
	{
		id: "ss-snow-gwanggyosan",
		title: "광교산 설산",
		titleEn: "Snow-capped Gwanggyosan",
		titleJa: "光教山の冠雪",
		startDate: "2026-12-05",
		endDate: "2027-03-02",
		region: "경기",
		place: "광교산",
		sourceName: "기상청 기상자료개방포털 · 계절관측 평년값(1991~2020)",
		sourceUrl: "https://data.kma.go.kr/data/seasonObs/seasonObsDataList.do?pgmNo=648&tabNo=1"
	},
	{
		id: "ss-snow-gamaksan",
		title: "감악산 설산",
		titleEn: "Snow-capped Gamaksan",
		titleJa: "紺岳山の冠雪",
		startDate: "2026-12-02",
		endDate: "2027-03-24",
		region: "경남",
		place: "감악산(거창)",
		sourceName: "기상청 기상자료개방포털 · 계절관측 평년값(1991~2020)",
		sourceUrl: "https://data.kma.go.kr/data/seasonObs/seasonObsDataList.do?pgmNo=648&tabNo=1"
	}
];
var ownText = (body) => ({
	body,
	refs: [{
		name: "기상청 날씨누리",
		url: "https://www.weather.go.kr/"
	}],
	license: "own",
	status: "public",
	author: "operator",
	updatedAt: "2026-12-15T12:31:00Z"
});
var aiText = (body, wiki) => ({
	body,
	refs: [{
		name: "기상청 기상자료개방포털",
		url: "https://data.kma.go.kr/"
	}, {
		name: "위키백과",
		url: wiki
	}],
	license: "own",
	status: "draft",
	author: "ai",
	updatedAt: "2026-12-16T18:30:00Z"
});
var TEXTS = {
	"ss-cherry-yeouido": { ko: ownText("봄이면 윤중로 1.7km 가 벚꽃 터널이 됩니다. 국회의사당 뒤편 길을 따라 걷기 좋아요.") },
	"ss-foliage-odaesan": {
		ko: ownText("월정사 전나무 숲길과 함께 단풍을 보는 길입니다."),
		en: ownText("Autumn leaves along the fir forest path to Woljeongsa."),
		ja: ownText("月精寺のモミの森の道と一緒に紅葉を楽しめます。")
	},
	"ss-foliage-jirisan": {
		ko: ownText("뱀사골 계곡을 따라 붉은 단풍이 이어집니다."),
		en: ownText("Red maples line the Baemsagol valley."),
		ja: aiText("盤沙谷の渓谷に沿って赤い紅葉が続きます。", "https://ja.wikipedia.org/wiki/%E6%99%BA%E7%95%B0%E5%B1%B1")
	},
	"ss-snow-gwanggyosan": {
		ko: aiText("광교산은 수원과 용인에 걸친 산으로, 겨울이면 형제봉에서 시루봉까지 능선이 하얗게 덮입니다. 광교저수지에서 오르는 길이 잘 나 있어요.", "https://ko.wikipedia.org/wiki/%EA%B4%91%EA%B5%90%EC%82%B0"),
		en: aiText("Gwanggyosan spans Suwon and Yongin. In winter, the ridge from Hyeongjebong to Sirubong turns white.", "https://en.wikipedia.org/wiki/Gwanggyosan"),
		ja: aiText("光教山は水原と龍仁にまたがる山で、冬には稜線が白く覆われます。", "https://ja.wikipedia.org/wiki/%E5%85%89%E6%95%99%E5%B1%B1")
	},
	"ss-snow-gamaksan": { ko: {
		body: "거창 감악산은 겨울이면 능선이 하얗게 덮입니다.",
		refs: [{
			name: "거창군청",
			url: "https://www.geochang.go.kr/"
		}],
		license: "kogl3",
		status: "public",
		author: "operator",
		updatedAt: "2026-12-14T09:00:00Z"
	} }
};
var spotImage = (id, placeName, license, status) => ({
	id,
	url: photo(placeName),
	thumbnailUrl: photo(placeName),
	license,
	source: "tourapi_kor",
	contentId: String(12e4 + id),
	placeName,
	status
});
var shot = (label, width, height) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect x="8" y="8" width="${width - 16}" height="${height - 16}" fill="#DFE3EA" stroke="#595F68" stroke-width="16"/><text x="50%" y="50%" font-size="48" text-anchor="middle" fill="#595F68" font-family="sans-serif">${label}</text></svg>`)}`;
var CHECKS = [
	{
		season: "yes",
		place: "yes",
		sameSceneAs: null,
		reason: "능선에 눈이 쌓여 있음"
	},
	{
		season: "yes",
		place: "yes",
		sameSceneAs: 501,
		reason: "첫 사진과 같은 자리에서 찍음"
	},
	{
		season: "no",
		place: "yes",
		sameSceneAs: null,
		reason: "나뭇잎이 푸르고 눈이 없음"
	},
	{
		season: "unsure",
		place: "unsure",
		sameSceneAs: null,
		reason: "안개로 눈인지 가리기 어려움"
	},
	{
		season: "yes",
		place: "no",
		sameSceneAs: null,
		reason: "표지석에 다른 산 이름이 있음"
	},
	{
		season: "yes",
		place: "yes",
		sameSceneAs: null,
		reason: "정상 나무에 눈꽃이 보임"
	}
];
var SHOT_MONTHS = [
	"2023-01",
	"2013",
	null,
	"2021-12"
];
var galleryImage = (index) => ({
	id: 501 + index,
	url: index % 5 === 1 ? shot(`감악산 ${index + 1}`, 600, 900) : shot(`감악산 ${index + 1}`, 1200, 675),
	thumbnailUrl: null,
	license: "Type1",
	source: "photo_gallery",
	contentId: String(34e5 + index),
	placeName: `감악산 겨울 풍경 ${index + 1} (경상남도 거창군)`,
	status: index === 5 ? "public" : "draft",
	photographer: "홍길동",
	shotMonth: SHOT_MONTHS[index % SHOT_MONTHS.length] ?? null,
	check: CHECKS[index] ?? null
});
var IMAGES = {
	"ss-snow-gamaksan": [...Array.from({ length: 242 }, (_, index) => galleryImage(index)), {
		...spotImage(43, "감악산(거창)", "Type3", "draft"),
		photographer: null,
		shotMonth: null,
		check: null
	}],
	"ss-snow-gwanggyosan": [spotImage(41, "광교산", "Type1", "draft"), spotImage(42, "광교저수지", "Type3", "draft")],
	"ss-foliage-odaesan": [spotImage(31, "월정사", "Type1", "public"), spotImage(32, "오대산 상원사", "Type3", "draft")]
};
var BANNERS = [
	{
		id: 12,
		targetKind: "event",
		targetId: "tourapi_kor:1602",
		target: null,
		position: 1,
		startDate: "2026-12-01",
		endDate: "2027-04-10",
		status: "live",
		takenDownAt: null
	},
	{
		id: 14,
		targetKind: "season_spot",
		targetId: "ss-snow-gwanggyosan",
		target: null,
		position: 2,
		startDate: "2026-12-10",
		endDate: "2027-01-31",
		status: "live",
		takenDownAt: null
	},
	{
		id: 15,
		targetKind: "event",
		targetId: "cultureinfo:390",
		target: null,
		position: 3,
		startDate: "2026-12-15",
		endDate: "2026-12-28",
		status: "live",
		takenDownAt: null
	},
	{
		id: 16,
		targetKind: "event",
		targetId: "tourapi_kor:1554",
		target: null,
		position: 4,
		startDate: "2027-01-05",
		endDate: "2027-05-24",
		status: "scheduled",
		takenDownAt: null
	},
	{
		id: 9,
		targetKind: "season_spot",
		targetId: "ss-foliage-odaesan",
		target: null,
		position: 1,
		startDate: "2026-10-01",
		endDate: "2026-11-20",
		status: "ended",
		takenDownAt: null
	}
];
var RUN_SOURCES = [
	"tourapi_kor",
	"tourapi_eng",
	"cultureinfo",
	"festival_std",
	"tourapi_kor_place",
	"tourapi_eng_place",
	"tourapi_jpn_place"
];
var CALLS = {
	tourapi_kor: 412,
	tourapi_eng: 380,
	cultureinfo: 88,
	festival_std: 3,
	tourapi_kor_place: 1530,
	tourapi_eng_place: 1210,
	tourapi_jpn_place: 1190
};
var dayBefore = (day, back) => (/* @__PURE__ */ new Date(Date.parse(`${day}T00:00:00Z`) - back * 864e5)).toISOString().slice(0, 10);
function runs(days) {
	return Array.from({ length: Math.min(days, 9) }, (_, back) => {
		const day = dayBefore(DEMO_TODAY, back + 1);
		const failed = back === 1 ? "cultureinfo" : null;
		return {
			id: 200 - back,
			startedAt: `${day}T18:00:00Z`,
			finishedAt: `${day}T18:21:00Z`,
			status: failed ? "partial" : "success",
			events: 1840 + back,
			sources: RUN_SOURCES.map((source) => ({
				source,
				status: source === failed ? "failed" : "success",
				fetched: source === failed ? 0 : 120 + source.length,
				calls: source === failed ? 3 : CALLS[source] ?? 0,
				errorCode: source === failed ? "TIMEOUT" : null
			})),
			details: [{
				source: "tourapi_kor",
				calls: 64,
				failed: 0,
				stoppedBy: null
			}],
			changes: back > 3 ? null : {
				previous: 1830,
				current: 1840,
				new: 12 - back,
				dateChanged: 2,
				placeChanged: 1,
				changed: 5,
				goneEnded: 2,
				goneOther: 0
			}
		};
	});
}
var CHANGES = [
	{
		id: 32,
		at: "2026-12-16T18:30:00Z",
		operator: {
			id: 2,
			login: "naru-ai"
		},
		targetKind: "season_spot_image",
		targetId: "41",
		targetName: "광교산 설산",
		field: "image",
		before: null,
		after: spotImage(41, "광교산", "Type1", "draft"),
		reason: "ai_draft"
	},
	{
		id: 31,
		at: "2026-12-16T00:12:00Z",
		operator: {
			id: 1,
			login: "operator"
		},
		targetKind: "event",
		targetId: "cultureinfo:390",
		targetName: "연말 갈라 콘서트",
		field: "state",
		before: "public",
		after: "hidden",
		reason: "duplicate · 같은 행사가 두 출처에서 들어옴"
	},
	{
		id: 30,
		at: "2026-12-15T12:40:00Z",
		operator: {
			id: 1,
			login: "operator"
		},
		targetKind: "banner",
		targetId: "order",
		targetName: "배너 순서",
		field: "order",
		before: [
			14,
			12,
			15
		],
		after: [
			12,
			14,
			15
		],
		reason: null
	},
	{
		id: 29,
		at: "2026-12-15T12:31:00Z",
		operator: {
			id: 1,
			login: "operator"
		},
		targetKind: "season_spot_text",
		targetId: "ss-cherry-yeouido",
		targetName: "여의도 윤중로 벚꽃",
		field: "text:ko",
		before: null,
		after: ownText("봄이면 윤중로 1.7km 가 벚꽃 터널이 됩니다."),
		reason: null
	},
	{
		id: 28,
		at: "2026-12-15T12:20:00Z",
		operator: {
			id: 1,
			login: "operator"
		},
		targetKind: "banner",
		targetId: "15",
		targetName: "연말 갈라 콘서트",
		field: "period",
		before: {
			startDate: "2026-12-15",
			endDate: "2026-12-24"
		},
		after: {
			startDate: "2026-12-15",
			endDate: "2026-12-28"
		},
		reason: null
	},
	{
		id: 27,
		at: "2026-12-14T23:02:00Z",
		operator: {
			id: 1,
			login: "operator"
		},
		targetKind: "event",
		targetId: "cultureinfo:420",
		targetName: "신년 음악회",
		field: "category",
		before: "performance",
		after: "concert",
		reason: null
	}
];
var KEY = "naru-admin-demo-3";
var fresh = () => structuredClone({
	events: EVENTS,
	banners: BANNERS,
	texts: TEXTS,
	images: IMAGES,
	changes: CHANGES,
	nextId: 100
});
var memory = null;
function readStore() {
	if (memory) return memory;
	try {
		const saved = globalThis.sessionStorage?.getItem(KEY);
		memory = saved ? JSON.parse(saved) : fresh();
	} catch {
		memory = fresh();
	}
	return memory;
}
function writeStore(store) {
	memory = store;
	try {
		globalThis.sessionStorage?.setItem(KEY, JSON.stringify(store));
	} catch {}
}
var listItem = (row) => ({
	id: row.id,
	title: row.title,
	category: row.category,
	categoryOverridden: row.categoryOverridden,
	state: row.state,
	startDate: row.startDate,
	endDate: row.endDate,
	place: row.place,
	region: row.region,
	source: row.source,
	hasImage: row.images.length > 0,
	reasons: row.reasons,
	queuedAt: row.queuedAt
});
var detailOf = (row) => ({
	...listItem(row),
	titleEn: row.titleEn,
	address: row.address,
	lat: null,
	lng: null,
	image: row.images[0] ?? null,
	sources: [{
		source: row.source,
		id: row.id.split(":")[1] ?? row.id
	}],
	detail: row.overview || row.images.length ? {
		images: row.images,
		overview: row.overview,
		playtime: row.playtime,
		price: row.price,
		program: null,
		ageLimit: null,
		homepage: row.homepage,
		bookingUrl: null,
		phone: null,
		organizer: null,
		host: null,
		placeUrl: null
	} : null,
	previous: row.previous,
	hideReason: row.hideReason,
	hideNote: row.hideNote,
	decidedAt: null,
	builtAt: "2026-12-15T18:21:00Z"
});
var bannerStatus = (banner) => {
	if (banner.takenDownAt || banner.endDate < "2026-12-16") return "ended";
	return banner.startDate > "2026-12-16" ? "scheduled" : "live";
};
function bannerView(store, banner) {
	let target = null;
	if (banner.targetKind === "event") {
		const row = store.events.find((item) => item.id === banner.targetId);
		if (row) target = {
			title: row.title,
			hasImage: row.images.some((item) => item.license === "Type1" || item.license === "Type3"),
			isPublic: row.state === "public",
			image: row.images[0] ?? null
		};
	} else {
		const spot = SPOTS.find((item) => item.id === banner.targetId);
		if (spot) target = {
			title: spot.title,
			hasImage: false,
			isPublic: true,
			image: null
		};
	}
	return {
		...banner,
		target,
		status: bannerStatus(banner)
	};
}
var textsOf = (store, spotId) => ({
	ko: store.texts[spotId]?.ko ?? null,
	en: store.texts[spotId]?.en ?? null,
	ja: store.texts[spotId]?.ja ?? null
});
var fail = (status, code, message) => {
	throw new ApiError(status, code, message);
};
var page = (items, at, size) => ({
	items: items.slice((at - 1) * size, at * size),
	total: items.length,
	page: at,
	pageSize: size
});
var record = (store, change) => {
	store.nextId += 1;
	store.changes.unshift({
		...change,
		id: store.nextId,
		at: (/* @__PURE__ */ new Date()).toISOString(),
		operator: {
			id: 1,
			login: "operator"
		}
	});
};
function get(store, path, params, empty) {
	const events = empty ? [] : store.events;
	const pending = events.filter((row) => row.state === "pending").sort((left, right) => (left.queuedAt ?? "").localeCompare(right.queuedAt ?? ""));
	const counts = Object.fromEntries(REVIEW_REASONS.map((reason) => [reason, pending.filter((row) => row.reasons.includes(reason)).length]));
	const banners = empty ? [] : store.banners.map((banner) => bannerView(store, banner));
	const active = banners.filter((banner) => banner.status !== "ended").sort((left, right) => left.position - right.position);
	const spots = empty ? [] : SPOTS;
	const written = (spotId, lang) => Boolean(store.texts[spotId]?.[lang]);
	const statusOf = (spotId, lang) => store.texts[spotId]?.[lang]?.status ?? null;
	const imagesOf = (spotId) => store.images[spotId] ?? [];
	const imageCount = (spotId) => ({
		public: imagesOf(spotId).filter((item) => item.status === "public").length,
		draft: imagesOf(spotId).filter((item) => item.status === "draft").length
	});
	const drafts = {
		texts: spots.reduce((sum, spot) => sum + LANGS.filter((lang) => statusOf(spot.id, lang) === "draft").length, 0),
		images: spots.reduce((sum, spot) => sum + imageCount(spot.id).draft, 0)
	};
	const missing = Object.fromEntries(LANGS.map((lang) => [lang, spots.filter((spot) => !written(spot.id, lang)).length]));
	const runList = empty ? [] : runs(Number(params.get("days") ?? 7));
	if (path === "/auth/me") return { operator: {
		id: 1,
		login: "operator"
	} };
	if (path === "/dashboard") {
		const last = runList[0] ?? null;
		return {
			today: DEMO_TODAY,
			review: {
				total: pending.length,
				byReason: counts
			},
			hiddenEvents: events.filter((row) => row.state === "hidden").length,
			lastCollect: last ? {
				startedAt: last.startedAt,
				finishedAt: last.finishedAt,
				status: last.status,
				changes: last.changes
			} : null,
			banners: {
				live: banners.filter((banner) => banner.status === "live").length,
				limit: BANNER_LIMIT
			},
			seasonSpots: {
				total: spots.length,
				missing,
				drafts
			}
		};
	}
	if (path === "/events/review") {
		const reason = REVIEW_REASONS.find((item) => item === params.get("reason"));
		return {
			...page(pending.filter((row) => !reason || row.reasons.includes(reason)).map(listItem), Number(params.get("page") ?? 1), 20),
			counts
		};
	}
	if (path === "/events") {
		const search = params.get("search") ?? "";
		return page(events.filter((row) => (!params.get("state") || row.state === params.get("state")) && (!params.get("category") || row.category === params.get("category")) && (!params.get("source") || row.source === params.get("source")) && (!search || row.title.includes(search)) && (params.get("includeEnded") === "true" || row.endDate >= "2026-12-16") && (!params.get("from") || row.endDate >= (params.get("from") ?? "")) && (!params.get("to") || row.startDate <= (params.get("to") ?? ""))).sort((left, right) => left.startDate.localeCompare(right.startDate)).map(listItem), Number(params.get("page") ?? 1), 50);
	}
	const eventMatch = /^\/events\/([^/]+)$/.exec(path);
	if (eventMatch) {
		const row = events.find((item) => item.id === decodeURIComponent(eventMatch[1] ?? ""));
		return row ? detailOf(row) : fail(404, "ADMIN_NOT_FOUND", "행사 없음");
	}
	if (path === "/banners") return {
		limit: BANNER_LIMIT,
		active,
		ended: banners.filter((banner) => banner.status === "ended").sort((left, right) => right.id - left.id)
	};
	if (path === "/season-spots") return {
		items: spots.map((spot) => ({
			id: spot.id,
			title: spot.title,
			region: spot.region,
			startDate: spot.startDate,
			endDate: spot.endDate,
			season: DEMO_SEASON[spot.id] ?? null,
			texts: {
				ko: written(spot.id, "ko"),
				en: written(spot.id, "en"),
				ja: written(spot.id, "ja")
			},
			textStatus: {
				ko: statusOf(spot.id, "ko"),
				en: statusOf(spot.id, "en"),
				ja: statusOf(spot.id, "ja")
			},
			images: imageCount(spot.id)
		})),
		missing,
		drafts
	};
	const spotMatch = /^\/season-spots\/([^/]+)$/.exec(path);
	if (spotMatch) {
		const spot = spots.find((item) => item.id === decodeURIComponent(spotMatch[1] ?? ""));
		return spot ? {
			spot,
			texts: textsOf(store, spot.id),
			images: imagesOf(spot.id)
		} : fail(404, "ADMIN_NOT_FOUND", "명소 없음");
	}
	if (path === "/collect-runs") {
		const latest = runList[0];
		return {
			days: Number(params.get("days") ?? 7),
			runs: runList,
			apiCalls: latest ? [{
				day: new Date(Date.parse(latest.startedAt) + 324e5).toISOString().slice(0, 10),
				sources: latest.sources.map((source) => ({
					source: source.source,
					calls: source.calls,
					dailyLimit: null
				}))
			}] : []
		};
	}
	if (path === "/members/stats") {
		const days = Number(params.get("days") ?? 7);
		return {
			days: empty ? [] : Array.from({ length: days }, (_, back) => dayBefore(DEMO_TODAY, days - back)).map((day, index) => ({
				day,
				signups: day < "2026-12-10" ? 0 : 3 + index % 4,
				deletions: index % 5 === 0 ? 1 : 0,
				tripAdds: day < "2026-12-10" ? 0 : 20 + index * 2
			})),
			members: empty ? 0 : 142,
			countingSince: empty ? null : "2026-12-10"
		};
	}
	if (path === "/changes") {
		const kind = params.get("targetKind");
		return page((empty ? [] : store.changes).filter((change) => !kind || change.targetKind === kind), Number(params.get("page") ?? 1), 50);
	}
	return fail(404, "NOT_FOUND", "없는 경로");
}
function change(store, method, path, body) {
	const eventMatch = /^\/events\/([^/]+)\/(publish|hide|category)$/.exec(path);
	if (eventMatch) {
		const row = store.events.find((item) => item.id === decodeURIComponent(eventMatch[1] ?? "")) ?? fail(404, "ADMIN_NOT_FOUND", "행사 없음");
		if (eventMatch[2] === "category") {
			const category = CATEGORIES.find((item) => item === body.category) ?? fail(400, "ADMIN_INVALID", "category");
			record(store, {
				targetKind: "event",
				targetId: row.id,
				targetName: row.title,
				field: "category",
				before: row.category,
				after: category,
				reason: null
			});
			row.category = category;
			row.categoryOverridden = true;
			return;
		}
		const next = eventMatch[2] === "publish" ? "public" : "hidden";
		const reason = typeof body.reason === "string" ? body.reason : null;
		const note = typeof body.note === "string" ? body.note : null;
		record(store, {
			targetKind: "event",
			targetId: row.id,
			targetName: row.title,
			field: "state",
			before: row.state,
			after: next,
			reason: reason ? [reason, note].filter(Boolean).join(" · ") : null
		});
		row.state = next;
		row.reasons = [];
		row.queuedAt = null;
		row.hideReason = reason;
		row.hideNote = note;
		return;
	}
	const active = () => store.banners.filter((banner) => bannerStatus(banner) !== "ended").sort((left, right) => left.position - right.position);
	if (path === "/banners/order") {
		const ids = Array.isArray(body.ids) ? body.ids : [];
		const live = active();
		if (ids.length !== live.length || new Set(ids).size !== ids.length || !live.every((banner) => ids.includes(banner.id))) fail(409, "ADMIN_BANNER_ORDER", "순서");
		record(store, {
			targetKind: "banner",
			targetId: "order",
			targetName: "배너 순서",
			field: "order",
			before: live.map((banner) => banner.id),
			after: ids,
			reason: null
		});
		ids.forEach((bannerId, index) => {
			const banner = store.banners.find((item) => item.id === bannerId);
			if (banner) banner.position = index + 1;
		});
		return;
	}
	if (path === "/banners" && method === "POST") {
		if (String(body.endDate) < "2026-12-16") fail(400, "ADMIN_INVALID", "endDate: 이미 지난 기간");
		if (active().length >= BANNER_LIMIT) fail(409, "ADMIN_BANNER_FULL", "배너는 5개까지");
		store.nextId += 1;
		const banner = {
			id: store.nextId,
			targetKind: body.targetKind === "season_spot" ? "season_spot" : "event",
			targetId: String(body.targetId),
			target: null,
			position: active().length + 1,
			startDate: String(body.startDate),
			endDate: String(body.endDate),
			status: "live",
			takenDownAt: null
		};
		store.banners.push(banner);
		const view = bannerView(store, banner);
		record(store, {
			targetKind: "banner",
			targetId: String(banner.id),
			targetName: view.target?.title ?? banner.targetId,
			field: "banner",
			before: null,
			after: {
				targetKind: banner.targetKind,
				targetId: banner.targetId,
				startDate: banner.startDate,
				endDate: banner.endDate
			},
			reason: null
		});
		return view;
	}
	const bannerMatch = /^\/banners\/(\d+)(\/take-down)?$/.exec(path);
	if (bannerMatch) {
		const banner = store.banners.find((item) => item.id === Number(bannerMatch[1])) ?? fail(404, "ADMIN_NOT_FOUND", "배너 없음");
		const name = bannerView(store, banner).target?.title ?? banner.targetId;
		if (bannerMatch[2]) {
			if (!banner.takenDownAt) {
				banner.takenDownAt = (/* @__PURE__ */ new Date()).toISOString();
				record(store, {
					targetKind: "banner",
					targetId: String(banner.id),
					targetName: name,
					field: "take_down",
					before: null,
					after: banner.takenDownAt,
					reason: null
				});
			}
			return;
		}
		if (banner.takenDownAt) fail(409, "ADMIN_BANNER_ENDED", "내린 배너");
		if (String(body.endDate) < "2026-12-16") fail(400, "ADMIN_INVALID", "endDate: 이미 지난 기간");
		record(store, {
			targetKind: "banner",
			targetId: String(banner.id),
			targetName: name,
			field: "period",
			before: {
				startDate: banner.startDate,
				endDate: banner.endDate
			},
			after: {
				startDate: body.startDate,
				endDate: body.endDate
			},
			reason: null
		});
		banner.startDate = String(body.startDate);
		banner.endDate = String(body.endDate);
		return;
	}
	const textMatch = /^\/season-spots\/([^/]+)\/texts\/(ko|en|ja)$/.exec(path);
	if (textMatch) {
		const spot = SPOTS.find((item) => item.id === decodeURIComponent(textMatch[1] ?? "")) ?? fail(404, "ADMIN_NOT_FOUND", "명소 없음");
		const lang = textMatch[2];
		const texts = store.texts[spot.id] ?? {};
		const input = method === "DELETE" ? null : body;
		const next = input ? {
			...input,
			status: "public",
			author: "operator",
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		} : null;
		if (next?.license === "kogl3" && lang !== "ko") fail(409, "ADMIN_TEXT_KOGL3", "3유형은 한국어만");
		if (lang !== "ko" && next && texts.ko?.license === "kogl3") fail(409, "ADMIN_TEXT_KOGL3", "한국어가 3유형");
		if (lang === "ko" && next?.license === "kogl3" && (texts.en || texts.ja)) fail(409, "ADMIN_TEXT_KOGL3", "영·일 글이 있음");
		record(store, {
			targetKind: "season_spot_text",
			targetId: spot.id,
			targetName: spot.title,
			field: `text:${lang}`,
			before: texts[lang] ?? null,
			after: next,
			reason: null
		});
		if (next) texts[lang] = next;
		else delete texts[lang];
		store.texts[spot.id] = texts;
		return;
	}
	const publishMatch = /^\/season-spots\/([^/]+)\/texts\/publish$/.exec(path);
	if (publishMatch) {
		const spot = SPOTS.find((item) => item.id === decodeURIComponent(publishMatch[1] ?? "")) ?? fail(404, "ADMIN_NOT_FOUND", "명소 없음");
		const seen = body.updatedAt;
		const texts = store.texts[spot.id] ?? {};
		if (LANGS.some((lang) => (texts[lang]?.updatedAt ?? null) !== seen[lang])) fail(409, "ADMIN_TEXT_CHANGED", "그 사이 글이 바뀜");
		if ((texts.ko ?? fail(404, "ADMIN_NOT_FOUND", "한국어 글 없음")).license === "kogl3" && (texts.en?.status === "draft" || texts.ja?.status === "draft")) fail(409, "ADMIN_TEXT_KOGL3", "한국어 글이 공공누리 3유형");
		for (const lang of LANGS) {
			const text = texts[lang];
			if (text?.status !== "draft") continue;
			text.status = "public";
			record(store, {
				targetKind: "season_spot_text",
				targetId: spot.id,
				targetName: spot.title,
				field: `text_status:${lang}`,
				before: "draft",
				after: "public",
				reason: null
			});
		}
		return;
	}
	const manyMatch = /^\/season-spots\/([^/]+)\/images\/publish$/.exec(path);
	if (manyMatch) {
		const spot = SPOTS.find((item) => item.id === decodeURIComponent(manyMatch[1] ?? "")) ?? fail(404, "ADMIN_NOT_FOUND", "명소 없음");
		const { ids } = body;
		if (ids.length < 1 || ids.length > 100) fail(400, "ADMIN_INVALID", "ids: 1~100");
		const list = store.images[spot.id] ?? [];
		if (ids.some((id) => !list.some((item) => item.id === id))) fail(404, "ADMIN_NOT_FOUND", "없는 사진");
		for (const item of list) {
			if (item.status !== "draft" || !ids.includes(item.id)) continue;
			item.status = "public";
			record(store, {
				targetKind: "season_spot_image",
				targetId: String(item.id),
				targetName: spot.title,
				field: "image_status",
				before: "draft",
				after: "public",
				reason: null
			});
		}
		return;
	}
	const imageMatch = /^\/season-spots\/([^/]+)\/images\/(\d+)(\/publish)?$/.exec(path);
	if (imageMatch) {
		const spot = SPOTS.find((item) => item.id === decodeURIComponent(imageMatch[1] ?? "")) ?? fail(404, "ADMIN_NOT_FOUND", "명소 없음");
		const list = store.images[spot.id] ?? [];
		const image = list.find((item) => item.id === Number(imageMatch[2]));
		if (imageMatch[3]) {
			if (!image) return fail(404, "ADMIN_NOT_FOUND", "없는 사진");
			if (image.status === "draft") {
				image.status = "public";
				record(store, {
					targetKind: "season_spot_image",
					targetId: String(image.id),
					targetName: spot.title,
					field: "image_status",
					before: "draft",
					after: "public",
					reason: null
				});
			}
			return;
		}
		if (image) {
			store.images[spot.id] = list.filter((item) => item.id !== image.id);
			record(store, {
				targetKind: "season_spot_image",
				targetId: String(image.id),
				targetName: spot.title,
				field: "image",
				before: image,
				after: null,
				reason: null
			});
		}
		return;
	}
	if (path === "/auth/logout") return void 0;
	return fail(404, "NOT_FOUND", "없는 경로");
}
function demoTransport(state) {
	return async (method, fullPath, body) => {
		const [path = "", search = ""] = fullPath.split("?");
		const params = new URLSearchParams(search);
		await new Promise((resolve) => setTimeout(resolve, 120));
		if (path === "/auth/login") {
			if (state === "locked") throw new ApiError(429, "ADMIN_LOGIN_LOCKED", "잠김", 540);
			return {
				operator: {
					id: 1,
					login: "operator"
				},
				expiresAt: new Date(Date.now() + 432e5).toISOString()
			};
		}
		if (method === "GET") {
			if (state === "loading" && path !== "/auth/me") return new Promise(() => void 0);
			if (state === "error" && path !== "/auth/me") throw new ApiError(500, "INTERNAL", "서버 오류");
			return structuredClone(get(readStore(), path, params, state === "empty"));
		}
		if (state === "savefail") throw new ApiError(0, "NETWORK", "서버에 닿지 못함");
		const store = readStore();
		const result = change(store, method, path, body ?? {});
		writeStore(store);
		return structuredClone(result);
	};
}
export { DEMO_TODAY, demoTransport };
