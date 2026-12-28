// How much closer 2nd place came to storm peaks in each version of the test, with the likely range of the gap.
import {el, mount} from "./svg.js";

export const VERSIONS = {
  nasa: "NASA’s data, the original test",
  nasaUnshifted: "NASA’s data, time shift undone",
  satellites: "Satellite readings",
  satellitesStrict: "Satellite readings, suspect ones dropped",
  satellitesBest: "Satellite readings, 21 best-covered storms"
};
export const SCALE = [-10, -5, 0, 5, 10, 15, 20]; // in nT
const ROW = 50, TOP = 26, BOTTOM = 24;
const signed = (v, digits) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`;
const values = (d) => `${signed(d.gap, 1)} (${signed(d.low, 1)} to ${signed(d.high, 1)})`;

export function gapChart(root, rule) {
  const h = TOP + ROW * rule.length + BOTTOM;
  const svg = el("svg", {
    role: "img", style: `height: ${h}px`,
    "aria-label": `How much closer 2nd place came to storm peaks, in nT, with the likely range. ${rule.map((d) => `${VERSIONS[d.id]}: ${values(d)}, ${d.clear ? "a clear gap" : "not clear"}`).join(". ")}.`
  });

  function draw() {
    const w = svg.clientWidth;
    if (!w) return;
    const x = (v) => 10 + ((v - SCALE[0]) / (SCALE.at(-1) - SCALE[0])) * (w - 20);
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.append(el("text", {x: x(0) - 8, y: 14, "text-anchor": "end"}, "1st place closer"));
    svg.append(el("text", {x: x(0) + 8, y: 14}, "2nd place closer"));
    for (const v of SCALE) {
      svg.append(el("line", {class: v ? "grid" : "zero", x1: x(v), x2: x(v), y1: v ? TOP : 2, y2: h - BOTTOM}));
      svg.append(el("text", {x: x(v), y: h - 6, "text-anchor": "middle"}, signed(v, 0)));
    }
    rule.forEach((d, i) => {
      const top = TOP + i * ROW, y = top + 36;
      svg.append(el("text", {class: "name", x: 0, y: top + 18}, VERSIONS[d.id]));
      svg.append(el("text", {class: "name", x: w, y: top + 18, "text-anchor": "end"}, signed(d.gap, 1)));
      svg.append(el("line", {class: "range", x1: x(d.low), x2: x(d.high), y1: y, y2: y}));
      svg.append(el("circle", {class: d.clear ? "dot second" : "dot unclear", cx: x(d.gap), cy: y, r: 6}));
    });
  }
  mount(root, svg, draw).textContent = "Each line is the 95% confidence interval for the gap. A line that crosses zero, with a hollow dot, means the gap isn’t clear.";
}
