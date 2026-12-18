import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { num } from "./data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/charts.tsx
var TONES = [
	"c1",
	"c2",
	"c3",
	"c4"
];
function ChartCard({ title, note, children }) {
	return /* @__PURE__ */ a("section", {
		class: "box chart-card",
		children: [
			/* @__PURE__ */ a("h2", { children: title }),
			children,
			note ? /* @__PURE__ */ a("p", {
				class: "muted",
				children: note
			}) : null
		]
	});
}
function Legend({ items }) {
	return /* @__PURE__ */ a("ul", {
		class: "legend",
		children: items.map((item) => /* @__PURE__ */ a("li", { children: [
			/* @__PURE__ */ a("i", { class: item.tone }),
			item.label,
			item.value == null ? null : /* @__PURE__ */ a("b", { children: item.value })
		] }))
	});
}
function Donut({ parts, total, center, sub, label }) {
	const radius = 52;
	const round = 2 * Math.PI * radius;
	const whole = total ?? parts.reduce((sum, part) => sum + part.value, 0);
	let start = 0;
	const arcs = whole > 0 ? parts.filter((part) => part.value > 0).map((part) => {
		const length = Math.min(part.value / whole, 1) * round;
		const arc = /* @__PURE__ */ a("circle", {
			class: `arc ${part.tone}`,
			cx: "70",
			cy: "70",
			r: radius,
			"stroke-width": "16",
			"stroke-dasharray": `${length} ${round - length}`,
			"stroke-dashoffset": -start,
			transform: "rotate(-90 70 70)",
			children: /* @__PURE__ */ a("title", { children: `${part.label} ${num(part.value)}` })
		});
		start += length;
		return arc;
	}) : [];
	return /* @__PURE__ */ a("svg", {
		class: "chart",
		viewBox: "0 0 140 140",
		role: "img",
		"aria-label": label,
		children: [
			/* @__PURE__ */ a("circle", {
				class: "track",
				cx: "70",
				cy: "70",
				r: radius,
				"stroke-width": "16"
			}),
			arcs,
			/* @__PURE__ */ a("text", {
				class: "center",
				x: "70",
				y: "72",
				"text-anchor": "middle",
				children: center
			}),
			/* @__PURE__ */ a("text", {
				class: "center-sub",
				x: "70",
				y: "92",
				"text-anchor": "middle",
				children: sub
			})
		]
	});
}
function topOf(max) {
	if (max <= 0) return 1;
	const step = 10 ** Math.floor(Math.log10(max));
	return ([
		1,
		2,
		5,
		10
	].find((mult) => mult * step >= max) ?? 10) * step;
}
var WIDTH = 360;
var HEIGHT = 170;
var LEFT = 34;
var BOTTOM = 24;
var TOP = 8;
var plotHeight = HEIGHT - BOTTOM - TOP;
var yOf = (value, top) => TOP + plotHeight - value / top * plotHeight;
function Frame({ labels, top, slot }) {
	const every = Math.ceil(labels.length / 8);
	const ticks = Number.isInteger(top / 2) ? [
		0,
		top / 2,
		top
	] : [0, top];
	return /* @__PURE__ */ a(M, { children: [ticks.map((tick) => /* @__PURE__ */ a("g", { children: [/* @__PURE__ */ a("line", {
		class: "axis",
		x1: LEFT,
		x2: WIDTH,
		y1: yOf(tick, top),
		y2: yOf(tick, top)
	}), /* @__PURE__ */ a("text", {
		x: LEFT - 8,
		y: yOf(tick, top) + 4,
		"text-anchor": "end",
		children: num(tick)
	})] })), labels.map((text, index) => index % every === 0 ? /* @__PURE__ */ a("text", {
		x: LEFT + slot * index + slot / 2,
		y: HEIGHT - 6,
		"text-anchor": "middle",
		children: text
	}) : null)] });
}
function Bars({ labels, series, stacked = false, label }) {
	const valueAt = (item, index) => item.values[index] ?? null;
	const heights = labels.map((_, index) => stacked ? series.reduce((sum, item) => sum + (valueAt(item, index) ?? 0), 0) : Math.max(0, ...series.map((item) => valueAt(item, index) ?? 0)));
	const top = topOf(Math.max(0, ...heights));
	const slot = (WIDTH - LEFT) / Math.max(labels.length, 1);
	const barWidth = Math.min(16, slot * .7 / (stacked ? 1 : series.length));
	const slots = labels.map((text, index) => {
		const left = LEFT + slot * index + (slot - barWidth * (stacked ? 1 : series.length)) / 2;
		if (series.every((item) => valueAt(item, index) == null)) return /* @__PURE__ */ a("rect", {
			class: "not-yet",
			x: LEFT + slot * index + slot * .15,
			y: TOP,
			width: slot * .7,
			height: plotHeight,
			rx: "4",
			children: /* @__PURE__ */ a("title", { children: `${text} 셈 전` })
		});
		let base = 0;
		return /* @__PURE__ */ a("g", { children: series.map((item, order) => {
			const value = valueAt(item, index) ?? 0;
			const x = stacked ? left : left + barWidth * order;
			const y = yOf(base + value, top);
			const height = yOf(base, top) - y;
			if (stacked) base += value;
			return /* @__PURE__ */ a("rect", {
				class: item.tone,
				x,
				y,
				width: Math.max(barWidth - 2, 2),
				height,
				rx: "3",
				children: /* @__PURE__ */ a("title", { children: `${text} · ${item.name} ${num(value)}` })
			});
		}) });
	});
	return /* @__PURE__ */ a("svg", {
		class: "chart",
		viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
		role: "img",
		"aria-label": label,
		children: [/* @__PURE__ */ a(Frame, {
			labels,
			top,
			slot
		}), slots]
	});
}
function Line({ labels, values, tone, name, label }) {
	const top = topOf(Math.max(0, ...values.map((value) => value ?? 0)));
	const slot = (WIDTH - LEFT) / Math.max(labels.length, 1);
	const xOf = (index) => LEFT + slot * index + slot / 2;
	let path = "";
	values.forEach((value, index) => {
		if (value == null) return;
		const joined = index > 0 && values[index - 1] != null;
		path += `${joined ? "L" : "M"}${xOf(index).toFixed(1)} ${yOf(value, top).toFixed(1)} `;
	});
	return /* @__PURE__ */ a("svg", {
		class: "chart",
		viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
		role: "img",
		"aria-label": label,
		children: [
			/* @__PURE__ */ a(Frame, {
				labels,
				top,
				slot
			}),
			values.map((value, index) => value == null ? /* @__PURE__ */ a("rect", {
				class: "not-yet",
				x: LEFT + slot * index + slot * .15,
				y: TOP,
				width: slot * .7,
				height: plotHeight,
				rx: "4",
				children: /* @__PURE__ */ a("title", { children: `${labels[index] ?? ""} 셈 전` })
			}) : null),
			/* @__PURE__ */ a("path", {
				class: `line ${tone}`,
				d: path.trim()
			}),
			values.map((value, index) => value == null ? null : /* @__PURE__ */ a("circle", {
				class: tone,
				cx: xOf(index),
				cy: yOf(value, top),
				r: "3.5",
				children: /* @__PURE__ */ a("title", { children: `${labels[index] ?? ""} · ${name} ${num(value)}` })
			}))
		]
	});
}
function Meters({ parts }) {
	const top = Math.max(1, ...parts.map((part) => part.value));
	return /* @__PURE__ */ a("ul", {
		class: "meters",
		children: parts.map((part) => /* @__PURE__ */ a("li", { children: [
			/* @__PURE__ */ a("span", { children: part.label }),
			/* @__PURE__ */ a("span", {
				class: "meter",
				children: /* @__PURE__ */ a("i", {
					class: part.tone,
					style: { width: `${part.value / top * 100}%` }
				})
			}),
			/* @__PURE__ */ a("b", { children: num(part.value) })
		] }))
	});
}
export { Bars, ChartCard, Donut, Legend, Line, Meters, TONES };
