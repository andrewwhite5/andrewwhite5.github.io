// One dot per storm: storm strength across, and how much closer 2nd place came to the peak than 1st place up.
// Every chart uses the same axes, so two sets of storms can be compared.
import {lead, peakMiss} from "./storms.js";
import {el, fillTable, mount, nT} from "./svg.js";

const WEAK = -90, STRONG = -440, TOP = 100, BOTTOM = -118;
const day = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "short", year: "numeric", timeZone: "UTC"});

// Newer storms are named by date. The competition hid its dates, so its storms are only numbered.
function nameOf({storm}) {
  const [, y, m, d] = storm.match(/^S(\d{4})(\d\d)(\d\d)$/) ?? [];
  return y ? day.format(Date.UTC(y, m - 1, d)) : `Competition storm ${storm.slice(1)}`;
}

export function stormDots(root, storms, name) {
  const data = [...storms].sort((a, b) => b.observed - a.observed); // weakest first, as drawn
  const svg = el("svg", {
    tabindex: 0, role: "img",
    "aria-label": `Dot chart of ${data.length} ${name}. 2nd place was closer to the peak in ${data.filter((d) => lead(d) > 0).length}. 1st place missed by ${nT(peakMiss(data, "first"))} nT on average and 2nd place by ${nT(peakMiss(data, "second"))} nT.`
  });
  let picked = null, spots = [];

  function draw() {
    const w = svg.clientWidth, h = svg.clientHeight;
    if (!w) return;
    const m = {top: 8, right: 12, bottom: 44, left: 40};
    const x = (v) => m.left + ((WEAK - v) / (WEAK - STRONG)) * (w - m.left - m.right);
    const y = (v) => m.top + ((TOP - v) / (TOP - BOTTOM)) * (h - m.top - m.bottom);
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    for (const v of [50, 0, -50, -100]) {
      svg.append(el("line", {class: v ? "grid" : "axis", x1: m.left, x2: w - m.right, y1: y(v), y2: y(v)}));
      svg.append(el("text", {x: m.left - 8, y: y(v) + 4, "text-anchor": "end"}, Math.abs(v)));
    }
    for (const v of [-100, -200, -300, -400]) svg.append(el("text", {x: x(v), y: h - 24, "text-anchor": "middle"}, nT(v)));
    svg.append(el("text", {x: w - m.right, y: h - 5, "text-anchor": "end"}, "Storm’s lowest Dst, in nT (stronger →)"));
    svg.append(el("text", {class: "label", x: m.left + 4, y: y(TOP) + 14}, "↑ 2nd place closer, by nT"));
    svg.append(el("text", {class: "label", x: m.left + 4, y: y(BOTTOM) - 4}, "↓ 1st place closer, by nT"));
    spots = data.map((d) => [x(d.observed), y(lead(d))]);
    data.forEach((d, i) => svg.append(el("circle", {
      class: `dot ${lead(d) > 0 ? "second" : "first"}`, cx: spots[i][0], cy: spots[i][1], r: i === picked ? 9 : 6
    })));
    const d = data[picked];
    readout.textContent = d
      ? `${nameOf(d)}, ${nT(d.observed)} nT: 1st place missed by ${nT(d.first)}, 2nd place by ${nT(d.second)} nT`
      : "Move over a dot to see that storm.";
  }
  const readout = mount(root, svg, draw);

  function pick(i) {
    picked = i == null ? null : Math.max(0, Math.min(data.length - 1, i));
    draw();
  }
  svg.addEventListener("pointermove", (e) => {
    const box = svg.getBoundingClientRect();
    const far = spots.map(([x, y]) => Math.hypot(x - e.clientX + box.left, y - e.clientY + box.top));
    const near = far.indexOf(Math.min(...far));
    pick(far[near] < 28 ? near : null);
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
