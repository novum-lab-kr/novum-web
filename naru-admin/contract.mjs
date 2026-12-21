// src/contract.mts
var CATEGORIES = [
	"concert",
	"festival",
	"exhibition",
	"performance"
];
var EVENT_SOURCES = [
	"tourapi_kor",
	"tourapi_eng",
	"cultureinfo",
	"festival_std"
];
var REVIEW_REASONS = [
	"detail_gap",
	"date_changed",
	"place_changed",
	"ai_category"
];
var HIDE_REASONS = [
	"ended",
	"duplicate",
	"wrong",
	"other"
];
var LANGS = [
	"ko",
	"en",
	"ja"
];
var TEXT_LICENSES = [
	"own",
	"kogl1",
	"kogl3"
];
var SEASONS = [
	"spring",
	"summer",
	"autumn",
	"winter"
];
export { CATEGORIES, EVENT_SOURCES, HIDE_REASONS, LANGS, REVIEW_REASONS, SEASONS, TEXT_LICENSES };
