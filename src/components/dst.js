// What the Dst index means for the page: the storm's name, its strength, and how far the aurora reaches.
export const FULL_STORM = 400; // the visuals stop changing at -400 nT

export function level(dst) {
  if (dst > -30) return "quiet";
  if (dst > -50) return "weak storm";
  if (dst > -100) return "moderate storm";
  return "intense storm";
}

// From 0 (no storm, or no reading) to 1 (as strong as the visuals go).
export const strength = (dst) => Math.min(1, Math.max(0, -(dst ?? 0) / FULL_STORM));

// Magnetic latitude of the ring's edge nearest the equator, on the midnight side. Storms use Yokoyama et al. (1998),
// Dst = 60 - 3400 cos^6(latitude). Quiet days use the low 60s, in line with NOAA's Kp guide.
export function auroraEdge(dst) {
  const storm = (Math.acos(((60 - Math.min(0, dst)) / 3400) ** (1 / 6)) * 180) / Math.PI;
  const k = Math.min(1, Math.max(0, -dst / 50));
  return 63 + (storm - 63) * k * k * (3 - 2 * k);
}

// How many degrees the ring's center sits from the magnetic pole, toward midnight. It grows as the ring does.
// Fitted to DMSP satellite boundaries (Gussenhoven et al. 1983), capped at the 4 degrees seen in satellite images.
export const nightShift = (edge) => Math.min(4, 2.4 + 0.18 * (63.4 - edge));

// The same edge at any local time. "midnight" is 1 at magnetic midnight, 0 at dawn and dusk, and -1 at noon.
export const edgeAt = (edge, midnight) => edge + nightShift(edge) * (1 - midnight);

// How thick the ring is, in degrees of latitude, at midnight and at noon. From Starkov's (1994) oval model at
// Kp 2, 4, 6 and 8, matched to the ring by its midnight edge. It holds the last value beyond either end.
const WIDTHS = [[63.4, 5.3, 1.7], [59.5, 9.7, 2.2], [55.5, 12.2, 3.1], [51.6, 12.7, 4.3]];

export function ringWidth(edge) {
  const next = WIDTHS.findIndex(([at]) => edge >= at);
  const b = WIDTHS.at(next), a = WIDTHS[Math.max(0, next - 1)] ?? b;
  const k = next < 1 ? 0 : (a[0] - edge) / (a[0] - b[0]);
  const [from, to] = next < 1 ? [b, b] : [a, b];
  return {midnight: from[1] + (to[1] - from[1]) * k, noon: from[2] + (to[2] - from[2]) * k};
}
