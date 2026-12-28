// Runs one animation from a button. draw(progress) shows any moment of it, from 0 to 1.
// It plays by itself once, when most of the watched element can be seen. With reduced motion, it starts out finished instead.
export function player(button, seconds, draw, thing, watched) {
  const waits = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let progress = waits ? 0 : 1, playing = false, last = 0;
  const name = () => (button.textContent = playing ? "Pause" : progress === 0 ? `Play ${thing}` : progress < 1 ? "Continue" : `Replay ${thing}`);
  function tick(now) {
    if (!playing || !button.isConnected) return;
    progress = Math.min(1, progress + Math.min(0.1, (now - last) / 1000) / seconds);
    last = now;
    if (progress === 1) playing = false;
    draw(progress);
    if (playing) requestAnimationFrame(tick);
    else name();
  }
  function play() {
    if (progress === 1) progress = 0;
    playing = true;
    last = performance.now();
    name();
    requestAnimationFrame(tick);
  }
  button.onclick = () => (playing ? ((playing = false), name()) : play());
  name();
  draw(progress);
  if (!waits) return;
  const seen = new IntersectionObserver((entries) => {
    if (entries.at(-1).intersectionRatio < 0.6) return;
    seen.disconnect();
    if (progress === 0 && !playing) play();
  }, {threshold: 0.6});
  seen.observe(watched);
}
