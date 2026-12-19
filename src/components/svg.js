// Small helpers shared by the charts.
export function el(name, attrs = {}, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  return node;
}

export function nT(v) {
  const size = Math.round(Math.abs(v));
  return `${v < 0 && size ? "−" : ""}${size}`;
}

// Puts a chart and its readout in the page, and draws it again whenever its width changes.
export function mount(root, svg, draw) {
  const readout = document.createElement("p");
  readout.className = "readout";
  readout.setAttribute("aria-live", "polite"); // so a screen reader says what the arrow keys pick
  root.replaceChildren(svg, readout); // replace, so a live edit doesn't add a second chart
  let width = 0;
  new ResizeObserver(() => {
    if (svg.clientWidth !== width) {
      width = svg.clientWidth;
      draw();
    }
  }).observe(svg);
  return readout;
}

export function fillTable(body, rows) {
  body.replaceChildren();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const v of row) tr.insertCell().textContent = v;
  }
}
