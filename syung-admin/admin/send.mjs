import { useState as d } from "./npm/preact/hooks/dist/hooks.mjs";
import { errorText } from "./api.mjs";
import { useShell } from "./frame.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/send.tsx
var Say = ({ message }) => /* @__PURE__ */ a("p", {
	class: message?.good ? "note good" : "note bad",
	role: "status",
	children: message?.text ?? ""
});
function useSend() {
	const shell = useShell();
	const [busy, setBusy] = d(false);
	const [message, setMessage] = d(null);
	async function send(problem, job) {
		if (busy) return;
		if (problem) {
			setMessage({
				text: problem,
				good: false
			});
			return;
		}
		setBusy(true);
		setMessage(null);
		try {
			setMessage({
				text: await job(),
				good: true
			});
		} catch (error) {
			if (!shell.failed(error)) setMessage({
				text: errorText(error),
				good: false
			});
		} finally {
			setBusy(false);
		}
	}
	return {
		busy,
		message,
		send
	};
}
export { Say, useSend };
