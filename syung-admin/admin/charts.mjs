import { Fragment as M } from "./npm/preact/dist/preact.mjs";
import { barHeights, lineDots, linePath } from "./charts_data.mjs";
import { jsx as a } from "./npm/preact/jsx-runtime/dist/jsxRuntime.mjs";
// src/charts.tsx
var vars = (values) => values;
function Bars({ values, titles, label, height }) {
	return /* @__PURE__ */ a("div", {
		class: "bars",
		role: "img",
		"aria-label": label,
		style: height ? { height } : {},
		children: barHeights(values).map((tall, index) => /* @__PURE__ */ a("u", {
			class: index === values.length - 1 ? "now" : "",
			title: titles[index],
			style: vars({ "--v": tall })
		}))
	});
}
function Lines({ lines, label, floor = 0 }) {
	const ceiling = Math.max(floor + 1, ...lines.flatMap((line) => line.values.map((value) => value ?? floor)));
	const drawn = lines.map((line) => ({
		...line,
		dots: lineDots(line.values, floor, ceiling)
	})).map((line) => ({
		...line,
		last: line.dots.findLast((dot) => dot != null) ?? null
	}));
	const single = lines.length === 1;
	return /* @__PURE__ */ a(M, { children: [single ? null : /* @__PURE__ */ a("p", {
		class: "keys",
		children: lines.map((line) => /* @__PURE__ */ a("span", { children: [/* @__PURE__ */ a("span", {
			class: "key",
			style: vars({ "--c": line.color })
		}), line.name] }, line.name))
	}), /* @__PURE__ */ a("div", {
		class: "plot",
		role: "img",
		"aria-label": label,
		children: [/* @__PURE__ */ a("svg", {
			viewBox: "0 0 100 100",
			preserveAspectRatio: "none",
			children: drawn.map((line) => /* @__PURE__ */ a("path", {
				d: linePath(line.dots),
				stroke: line.color
			}))
		}), drawn.map(({ last, name, color }) => last && /* @__PURE__ */ a(M, { children: [/* @__PURE__ */ a("span", {
			class: "stop",
			style: vars({
				"--c": color,
				left: `${last.x}%`,
				top: `${last.y}%`
			})
		}), single ? /* @__PURE__ */ a("span", {
			class: "tag",
			style: vars({
				"--c": color,
				left: `${last.x}%`,
				top: `${last.y}%`
			}),
			children: name
		}) : null] }))]
	})] });
}
function Track({ share, color, goal }) {
	return /* @__PURE__ */ a("span", {
		class: "track",
		style: color ? vars({ "--c": color }) : {},
		children: [/* @__PURE__ */ a("u", { style: vars({ "--v": Math.min(100, Math.max(0, share * 100)).toFixed(1) }) }), goal == null ? null : /* @__PURE__ */ a("em", { style: vars({ "--g": goal * 100 }) })]
	});
}
export { Bars, Lines, Track, vars };
