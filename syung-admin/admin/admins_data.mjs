import { actionName } from "./members_data.mjs";
import { moment } from "./time.mjs";
// src/admins_data.mts
var NAME = /^[0-9A-Za-z가-힣][0-9A-Za-z가-힣._-]{1,19}$/;
var PASSWORD_MIN = 8;
var PASSWORD_MAX = 200;
var passwordLength = (password) => password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX;
function addProblem(name, password, current) {
	if (!NAME.test(name)) return "이름은 한글, 영문, 숫자로 시작하고 2자에서 20자까지예요. 점, 밑줄, 붙임표도 쓸 수 있어요";
	if (!passwordLength(password)) return `첫 비밀번호는 ${PASSWORD_MIN}자에서 ${PASSWORD_MAX}자까지예요`;
	return current ? "" : "내 지금 비밀번호를 적어 주세요";
}
function passwordProblem(current, password, again) {
	if (!current) return "지금 비밀번호를 적어 주세요";
	if (!passwordLength(password)) return `새 비밀번호는 ${PASSWORD_MIN}자에서 ${PASSWORD_MAX}자까지예요`;
	return password === again ? "" : "새 비밀번호 두 칸이 서로 달라요";
}
var loginText = (admin, now = Date.now()) => admin.lastLogin == null ? "로그인 기록 없음" : `마지막 로그인 ${moment(admin.lastLogin, now)}`;
function logRow(row, names, now = Date.now()) {
	const { action, actor, userId } = row, reason = row.reason ?? "", base = {
		time: moment(row.at, now),
		who: actor ?? "모름",
		gone: actor != null && !names.includes(actor)
	};
	if (action === "admin_add") return {
		...base,
		what: `관리자 ${reason} 추가`,
		reason: ""
	};
	if (action === "admin_remove") return {
		...base,
		what: `관리자 ${reason} 지움`,
		reason: ""
	};
	if (action === "admin_password") return {
		...base,
		what: reason && reason !== actor ? `관리자 ${reason} 비밀번호 바꿈` : "내 비밀번호 바꿈",
		reason: ""
	};
	if (action.startsWith("bug_report")) return {
		...base,
		what: `${actionName(action)} ${reason}`.trim(),
		reason: ""
	};
	return {
		...base,
		what: userId ? `회원 ${userId}번 ${actionName(action)}` : actionName(action),
		reason
	};
}
export { NAME, addProblem, logRow, loginText, passwordProblem };
