const RAD = Math.PI / 180;

// Where the sun is directly overhead, in degrees. Good to about half a degree, which is plenty for a globe.
export function sunOver(date) {
  const days = date / 864e5 - 10957.5; // since noon on January 1, 2000, UTC
  const mean = 280.46 + 0.9856474 * days;
  const orbit = (357.528 + 0.9856003 * days) * RAD;
  const along = (mean + 1.915 * Math.sin(orbit) + 0.02 * Math.sin(2 * orbit)) * RAD;
  const slant = (23.439 - 4e-7 * days) * RAD;
  const ascension = Math.atan2(Math.cos(slant) * Math.sin(along), Math.cos(along)) / RAD;
  const sidereal = 280.46062 + 360.98564737 * days;
  const lon = (((ascension - sidereal) % 360) + 540) % 360;
  return {lat: Math.asin(Math.sin(slant) * Math.sin(along)) / RAD, lon: (lon < 0 ? lon + 360 : lon) - 180};
}
