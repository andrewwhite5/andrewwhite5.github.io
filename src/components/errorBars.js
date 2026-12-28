import {term} from "./terms.js";

// A table of each method's typical error, with a bar behind every number. Both columns share one scale.
const NAMES = {
  first: "1st place", second: "2nd place", tutorial: "Tutorial model", formula: "Physics formula", persistence: "Same as last reading"
};

export function errorBars(body, errors) {
  const most = Math.max(...errors.map((d) => d.strong));
  const row = (d) => {
    const tr = document.createElement("tr");
    const name = document.createElement("th");
    name.scope = "row";
    name.textContent = NAMES[d.id];
    const cells = [d.all, d.strong].map((value) => {
      const td = document.createElement("td"), bar = document.createElement("i"), text = document.createElement("span");
      bar.className = d.id;
      bar.style.setProperty("--long", value / most);
      text.textContent = value.toFixed(1);
      td.append(bar, text);
      return td;
    });
    tr.append(name, ...cells);
    return tr;
  };
  const group = (title) => {
    const tr = document.createElement("tr");
    const th = Object.assign(document.createElement("th"), {colSpan: 3, scope: "colgroup", className: "group"});
    th.append(...title);
    tr.append(th);
    return tr;
  };
  body.replaceChildren(
    group(["Sees only the solar wind"]), ...errors.filter((d) => !d.seesDst).map(row),
    group(["Also sees the latest ", term("dst", "Dst")]), ...errors.filter((d) => d.seesDst).map(row));
}
