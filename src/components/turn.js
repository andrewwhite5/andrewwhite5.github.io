// How far the globe can be tilted by hand, in degrees. At 90 the North Pole faces you, and at -90 the South Pole.
export const tiltTo = (tilt) => Math.min(90, Math.max(-90, tilt));

// How visible the label is, from 0 to 1. Facing is 1 when its spot points straight at you, and 0 at the globe's side.
export const showing = (facing) => Math.min(1, Math.max(0, facing / 0.2));
