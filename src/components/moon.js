// Where the Moon sits and how the camera looks at it. Angles are in radians.
export const MOON = 0.2727; // the Moon's radius, in Earth radii. Its distance is shortened so that both fit on the screen.

// Earth sits at the origin and the camera starts at (0, 0, far). Side and down (negative for up) say how far off center the background
// body appears, as slopes from the line of sight. It sits in the same spot whichever body is in front.
// Yaw and pitch turn the camera so that the Moon is straight ahead and Earth is behind it.
export function moonView({far, side, down}) {
  const deep = far * 2.5, close = MOON * far;
  const moon = [side * deep, -down * deep, far - deep];
  const apart = Math.hypot(...moon);
  // How far ahead of the camera Earth is, once the Moon is in front.
  const a = 1 + side ** 2 + down ** 2;
  const ahead = (close + Math.sqrt(close ** 2 - a * (close ** 2 - apart ** 2))) / a;
  const [vx, vy, vz] = [side * ahead, -down * ahead, close - ahead]; // from the Moon to Earth, as the camera sees it
  const [mx, my, mz] = moon.map((v) => -v); // the same line, in the scene
  const lean = Math.atan2(vz, vy), open = Math.acos(my / Math.hypot(vy, vz));
  const pitch = [open - lean, -open - lean].map(wrap).sort((p, q) => Math.abs(p) - Math.abs(q))[0];
  const yaw = wrap(Math.atan2(mx, mz) - Math.atan2(vx, vy * Math.sin(pitch) + vz * Math.cos(pitch)));
  return {moon, close, yaw, pitch};
}

const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));

// Where the project label's dot goes, as shares of the Moon's radius right of and above its middle.
// Width is the label's and radius the Moon's, both in pixels. The dot sits low on the left, across from the background globe,
// but far enough in to keep the label on the Moon. When the label is too wide for that, it goes above the Moon instead.
export function labelSpot(width, radius) {
  if (radius < 0.6 * width) return {x: 0, y: 0.78, above: true};
  return {x: -Math.min(0.36, Math.max(0, 1 - 0.55 * width / radius)), y: -0.36, above: false};
}
