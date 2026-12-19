// Observed Dst against two models' forecasts for one storm, with a crosshair readout (pointer or arrow keys).
import {lowest} from "./storms.js";

const LINES = {observed: "observed", first: "1st place", second: "2nd place"};
const KEYS = Object.keys(LINES);
const NS = "http://www.w3.org/2000/svg";
const day = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "short", timeZone: "UTC"});
const hour = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC"});
const nT = (v) => `${v < 0 ? "−" : ""}${Math.abs(Math.round(v))}`;

function el(name, attrs = {}, text) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  return node;
}

export function stormChart(root, rows, name) {
  const data = rows.map((d) => ({...d, t: new Date(d.time)}));
  const peaks = Object.fromEntries(KEYS.map((key) => [key, lowest(data, key)]));
  const bottom = peaks.observed.observed - 84; // room for the label under the peak
  const svg = el("svg", {
    tabindex: 0, role: "img",
    "aria-label": `Line chart of the ${name} storm. Observed Dst fell to ${nT(peaks.observed.observed)} nT. The 1st place forecast reached ${nT(peaks.first.first)} nT and 2nd place ${nT(peaks.second.second)} nT.`
  });
  const readout = document.createElement("p");
  readout.className = "readout";
  root.replaceChildren(svg, readout); // replace, so a live edit doesn't add a second chart
  let picked = null, width = 0;

  function draw() {
    const w = svg.clientWidth, h = svg.clientHeight;
    if (!w) return;
    const m = {top: 12, right: 12, bottom: 28, left: 44};
    const t0 = +data[0].t, t1 = +data.at(-1).t;
    const x = (t) => m.left + ((t - t0) / (t1 - t0)) * (w - m.left - m.right);
    const y = (v) => m.top + ((100 - v) / (100 - bottom)) * (h - m.top - m.bottom);
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    for (let v = 100; v >= bottom; v -= 100) {
      svg.append(el("line", {class: v ? "grid" : "axis", x1: m.left, x2: w - m.right, y1: y(v), y2: y(v)}));
      svg.append(el("text", {x: m.left - 8, y: y(v) + 4, "text-anchor": "end"}, nT(v)));
    }
    for (const d of data) {
      if (d.t.getUTCHours() || x(d.t) > w - 36) continue;
      svg.append(el("text", {x: x(d.t), y: h - 8, "text-anchor": "middle"}, day.format(d.t)));
    }
    for (const key of KEYS) {
      const path = data.map((d, i) => `${i ? "L" : "M"}${x(d.t).toFixed(1)},${y(d[key]).toFixed(1)}`).join("");
      svg.append(el("path", {class: `line ${key}`, d: path}));
    }
    for (const key of KEYS) {
      const p = peaks[key];
      svg.append(el("circle", {class: `dot ${key}`, cx: x(p.t), cy: y(p[key]), r: 5}));
    }
    const o = peaks.observed;
    svg.append(el("text", {class: "label", x: x(o.t), y: y(o.observed) + 24, "text-anchor": "middle"}, `${nT(o.observed)} observed`));
    // Both forecast labels sit to the right, where the lines have climbed clear, and never overlap.
    const after = Math.max(peaks.first.t, peaks.second.t) + 12 * 3.6e6;
    let above = -Infinity;
    for (const key of ["first", "second"].sort((i, j) => peaks[j][j] - peaks[i][i])) {
      above = Math.max(y(peaks[key][key]) + 16, above + 20);
      svg.append(el("text", {class: "label", x: x(after), y: above}, `${nT(peaks[key][key])} ${LINES[key]}`));
    }
    if (picked != null) {
      const d = data[picked];
      svg.append(el("line", {class: "cross", x1: x(d.t), x2: x(d.t), y1: m.top, y2: h - m.bottom}));
      for (const key of KEYS) svg.append(el("circle", {class: `dot ${key}`, cx: x(d.t), cy: y(d[key]), r: 4}));
    }
    const at = picked == null ? null : data[picked];
    readout.textContent = at
      ? `${hour.format(at.t)} UTC: ${KEYS.map((key) => `${LINES[key]} ${nT(at[key])}`).join(", ")} nT`
      : "Move across the chart to read each hour.";
  }

  function pick(i) {
    picked = i == null ? null : Math.max(0, Math.min(data.length - 1, i));
    draw();
  }
  svg.addEventListener("pointermove", (e) => {
    const box = svg.getBoundingClientRect();
    pick(Math.round(((e.clientX - box.left - 44) / (box.width - 56)) * (data.length - 1)));
  });
  svg.addEventListener("pointerleave", () => pick(null));
  svg.addEventListener("blur", () => pick(null));
  svg.addEventListener("keydown", (e) => {
    const step = {ArrowLeft: -1, ArrowRight: 1}[e.key];
    if (!step) return;
    e.preventDefault();
    pick((picked ?? data.indexOf(peaks.observed)) + step);
  });
  new ResizeObserver(() => {
    if (svg.clientWidth !== width) {
      width = svg.clientWidth;
      draw();
    }
  }).observe(svg);
}

export function stormTable(body, rows) {
  body.replaceChildren();
  for (const d of rows) {
    const tr = body.insertRow();
    for (const v of [hour.format(new Date(d.time)), ...KEYS.map((key) => nT(d[key]))]) tr.insertCell().textContent = v;
  }
}
