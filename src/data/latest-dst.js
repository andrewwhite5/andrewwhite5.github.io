// Reads the newest hourly Dst from NOAA's copy of the Kyoto feed.
// If NOAA can't be reached or sends something unusable, it returns no reading, so the page still builds and says so.
const url = "https://services.swpc.noaa.gov/products/kyoto-dst.json";

export async function latestDst(get = fetch, warn = console.error) {
  try {
    const response = await get(url, {signal: AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const last = (await response.json()).filter((d) => Number.isFinite(d.dst)).at(-1);
    const time = `${last?.time_tag}Z`;
    if (last && Number.isNaN(Date.parse(time))) throw new Error(`unreadable time ${last.time_tag}`);
    if (last) return {dst: last.dst, time};
  } catch (error) {
    warn(`Space weather not loaded: ${error.message}`);
  }
  return {dst: null, time: null};
}
