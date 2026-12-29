// How dates and times are written. Storm data is in UTC. The live reading is in the visitor's own time zone,
// which their browser works out by itself: it isn't saved or sent anywhere.
const make = (options) => new Intl.DateTimeFormat("en-US", {month: "short", day: "numeric", ...options});
const days = make({timeZone: "UTC"});
const fullDays = make({year: "numeric", timeZone: "UTC"});
const hours = make({hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC"});

export const day = (date) => days.format(date);
export const fullDay = (date) => fullDays.format(date);
export const hour = (date) => hours.format(date); // for under a heading that says UTC
export const hourUTC = (date) => `${hour(date)} UTC`;

// Zones outside the US are named by their distance from GMT, such as GMT+1.
export function yourHour(date, timeZone) {
  return make({hour: "numeric", minute: "2-digit", hour12: true, timeZone, timeZoneName: "short"}).format(date).replace(":00", "");
}
