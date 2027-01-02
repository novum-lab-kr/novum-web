// src/charts_data.mts
function barHeights(values) {
	const most = Math.max(1, ...values);
	return values.map((value) => value ? Math.max(4, Math.round(value / most * 100)) : 1);
}
function lineDots(values, floor, ceiling) {
	const range = ceiling - floor || 1, step = values.length > 1 ? 93 / (values.length - 1) : 0;
	return values.map((value, index) => value == null ? null : {
		x: Number((3 + index * step).toFixed(1)),
		y: Number((90 - (value - floor) / range * 70).toFixed(1))
	});
}
function linePath(dots) {
	return dots.map((dot, index) => dot ? `${index && dots[index - 1] ? "L" : "M"}${dot.x} ${dot.y}` : "").join("");
}
export { barHeights, lineDots, linePath };
