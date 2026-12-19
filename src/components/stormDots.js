// Two dots per storm: how far each model's forecast missed the peak. Storms run from weakest to strongest.
// Every chart uses the same height scale, so two sets of storms can be compared.
import {lead, peakMiss} from "./storms.js";
import {el, fillTable, mount, nT} from "./svg.js";

const MOST = 260; // top of the scale, in nT
const BIG = -200; // storms this strong are shaded
const NAMES = {first: "1st place", second: "2nd place"};
const day = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "short", year: "numeric", timeZone: "UTC"});

// Newer storms are named by date. The competition hid its dates, so its storms are only numbered, in time order.
function nameOf({storm}) {
  const [, y, m, d] = storm.match(/^S(\d{4})(\d\d)(\d\d)$/) ?? [];
  return y ? day.format(Date.UTC(y, m - 1, d)) : `Storm ${storm.slice(1)}`;
}

export function stormDots(root, storms, name) {
  const data = [...storms].sort((a, b) => b.observed - a.observed); // weakest first, as drawn
  const svg = el("svg", {
    tabindex: 0, role: "img",
    "aria-label": `Dot chart of ${data.length} ${name}. 2nd place was closer to the peak in ${data.filter((d) => lead(d) > 0).length} of them. 1st place missed by ${nT(peakMiss(data, "first"))} nT on average and 2nd place by ${nT(peakMiss(data, "second"))} nT.`
  });
  const legend = document.createElement("p");
  legend.className = "keys";
  for (const key of ["first", "second"]) {
    const item = document.createElement("span"), mark = document.createElement("i");
    item.className = "key round";
    mark.className = key;
    item.append(mark, `${NAMES[key]}: ${nT(peakMiss(data, key))} nT on average`);
    legend.append(item);
  }
  let picked = null, middle = () => 0;

  function draw() {
    const w = svg.clientWidth, h = svg.clientHeight;
    if (!w) return;
    const m = {top: 24, right: 4, bottom: 26, left: 36};
    const step = (w - m.left - m.right) / data.length;
    const x = middle = (i) => m.left + (i + 0.5) * step;
    const y = (v) => h - m.bottom - (v / MOST) * (h - m.top - m.bottom);
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const big = m.left + data.findIndex((d) => d.observed <= BIG) * step;
    svg.append(el("rect", {class: "big", x: big, y: m.top, width: w - m.right - big, height: h - m.top - m.bottom}));
    svg.append(el("text", {x: w - m.right, y: m.top - 8, "text-anchor": "end"}, `Storms of ${nT(BIG)} nT or lower`));
    for (const v of [0, 50, 100, 150, 200, 250]) {
      svg.append(el("line", {class: v ? "grid" : "axis", x1: m.left, x2: w - m.right, y1: y(v), y2: y(v)}));
      svg.append(el("text", {x: m.left - 8, y: y(v) + 4, "text-anchor": "end"}, v));
    }
    svg.append(el("text", {x: 0, y: m.top - 8}, "Missed by, in nT"));
    svg.append(el("text", {x: m.left, y: h - 6}, "Weakest storm"));
    svg.append(el("text", {x: w - m.right, y: h - 6, "text-anchor": "end"}, "Strongest storm"));
    data.forEach((d, i) => {
      svg.append(el("line", {class: `gap ${i === picked ? "picked" : ""}`, x1: x(i), x2: x(i), y1: y(d.first), y2: y(d.second)}));
      for (const key of ["first", "second"]) svg.append(el("circle", {class: `dot ${key}`, cx: x(i), cy: y(d[key]), r: i === picked ? 7 : Math.min(5.5, step * 0.48)}));
    });
    const d = data[picked];
    readout.textContent = d
      ? `${nameOf(d)}, ${nT(d.observed)} nT: 1st place missed by ${nT(d.first)}, 2nd place by ${nT(d.second)} nT`
      : "Move across the chart to read each storm.";
  }
  const readout = mount(root, svg, draw);
  root.prepend(legend);

  function pick(i) {
    picked = i == null ? null : Math.max(0, Math.min(data.length - 1, i));
    draw();
  }
  svg.addEventListener("pointermove", (e) => {
    const at = e.clientX - svg.getBoundingClientRect().left;
    pick(Math.round((at - middle(0)) / (middle(1) - middle(0))));
  });
  svg.addEventListener("pointerleave", () => pick(null));
  svg.addEventListener("blur", () => pick(null));
  svg.addEventListener("keydown", (e) => {
    const step = {ArrowLeft: -1, ArrowRight: 1}[e.key];
    if (!step) return;
    e.preventDefault();
    pick((picked ?? (step > 0 ? -1 : data.length)) + step);
  });
}

export const dotsTable = (body, storms) => fillTable(body, [...storms].sort((a, b) => a.observed - b.observed)
  .map((d) => [nameOf(d), nT(d.observed), nT(d.first), nT(d.second)]));
