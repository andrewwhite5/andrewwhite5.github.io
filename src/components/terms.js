// Short explanations for terms. A term gets a dotted underline, and its explanation opens on hover, focus, or tap.
// On the page it's <button class="term" data-term="dst">Dst</button>. Scripts can make the same thing with term().
// Mark a term the first time each card uses it, and nowhere else. Skip it in a card whose own text explains it.
export const TERMS = {
  dst: "How much a storm has weakened Earth’s magnetic field, measured every hour near the equator. The further below zero, the stronger the storm.",
  nt: "Nanoteslas, the unit for the strength of a magnetic field. Earth’s own field is about 25,000 to 65,000 nT at the ground.",
  solarWind: "The stream of charged particles that always flows from the Sun.",
  interval: "A range the true gap plausibly falls in, worked out here by resampling the storms. If it includes zero, there may be no real gap.",
  rmse: "Root mean square error: the typical size of a miss, with big misses counting extra."
};

export function term(id, text) {
  const button = Object.assign(document.createElement("button"), {type: "button", className: "term", textContent: text});
  button.dataset.term = id;
  return button;
}

// Opens the explanations for every term on the site, including ones added later.
export function explainTerms(signal) {
  const note = Object.assign(document.createElement("div"), {className: "termNote", id: "termNote", role: "tooltip", hidden: true});
  document.body.append(note);
  signal.addEventListener("abort", () => note.remove());
  let open = null, pinned = false, leaving = 0;
  function hide() {
    clearTimeout(leaving);
    open?.removeAttribute("aria-describedby");
    open = null;
    pinned = false;
    note.hidden = true;
  }
  function show(button) {
    clearTimeout(leaving);
    if (open !== button) hide();
    open = button;
    note.textContent = TERMS[button.dataset.term];
    note.hidden = false;
    button.setAttribute("aria-describedby", note.id);
    const at = button.getBoundingClientRect(), edge = 12;
    const left = Math.min(innerWidth - note.offsetWidth - edge, Math.max(edge, at.left + at.width / 2 - note.offsetWidth / 2));
    const above = at.top - note.offsetHeight - 8;
    note.style.left = `${left}px`;
    note.style.top = `${above > edge ? above : at.bottom + 8}px`;
  }
  const on = (type, act) => document.addEventListener(type, (e) => act(e, e.target.closest?.(".term")), {signal});
  on("pointerover", (e, button) => button && e.pointerType === "mouse" && !pinned && show(button));
  on("pointerout", (e, button) => button && e.pointerType === "mouse" && !pinned && (leaving = setTimeout(hide, 200))); // time to move onto the note
  note.onpointerenter = () => clearTimeout(leaving);
  note.onpointerleave = () => !pinned && hide();
  on("focusin", (e, button) => button?.matches(":focus-visible") && show(button));
  on("focusout", (e, button) => button && hide());
  on("pointerdown", (e, button) => open && !button && !note.contains(e.target) && hide());
  on("keydown", (e) => e.key === "Escape" && hide());
  on("click", (e, button) => {
    if (!button) return;
    if (pinned && open === button) return hide();
    show(button);
    pinned = true;
  });
  addEventListener("scroll", () => {
    if (open?.matches(":focus-visible")) show(open); // tabbing to a term can scroll the page
    else if (open) hide();
  }, {signal, passive: true, capture: true});
}
