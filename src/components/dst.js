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

// Magnetic latitude of the ring's edge nearest the equator. Storms use Yokoyama et al. (1998),
// Dst = 60 - 3400 cos^6(latitude). Quiet days use the low 60s, in line with NOAA's Kp guide.
export function auroraEdge(dst) {
  const storm = (Math.acos(((60 - Math.min(0, dst)) / 3400) ** (1 / 6)) * 180) / Math.PI;
  const k = Math.min(1, Math.max(0, -dst / 50));
  return 63 + (storm - 63) * k * k * (3 - 2 * k);
}
