// The hour with the lowest value, such as a storm's peak.
export const lowest = (rows, key) => rows.reduce((a, b) => (b[key] < a[key] ? b : a));

// How far a model's forecast peak was from the real one, in nT, averaged over a list of storms.
export const peakMiss = (storms, model) => storms.reduce((sum, storm) => sum + storm[model], 0) / storms.length;

// How much closer 2nd place came to a storm's peak than 1st place, in nT. Below zero, 1st place was closer.
export const lead = (storm) => storm.first - storm.second;
