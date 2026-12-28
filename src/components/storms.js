// The hour with the lowest value, such as a storm's peak.
export const lowest = (rows, key) => rows.reduce((a, b) => (b[key] < a[key] ? b : a));

// How far a model's forecast peak was from the real one, in nT, averaged over a list of storms.
export const peakMiss = (storms, model) => storms.reduce((sum, storm) => sum + storm[model], 0) / storms.length;

// How much closer 2nd place came to a storm's peak than 1st place, in nT. Below zero, 1st place was closer.
export const lead = (storm) => storm.first - storm.second;

// Turns a replay's progress (0 to 1) into an hour's place in the rows. It lingers on hours that are strong or changing fast.
export function pace(rows) {
  const ends = [0];
  for (let i = 1; i < rows.length; i++) {
    const busy = rows[i].observed <= -200 || Math.abs(rows[i].observed - rows[i - 1].observed) > 40;
    ends.push(ends[i - 1] + (busy ? 1 : 0.15));
  }
  return (progress) => {
    const at = Math.min(1, Math.max(0, progress)) * ends.at(-1);
    const next = Math.max(1, ends.findIndex((end) => end >= at));
    return next - 1 + (at - ends[next - 1]) / (ends[next] - ends[next - 1]);
  };
}
