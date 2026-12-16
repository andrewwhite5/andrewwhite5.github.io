// Data loader: the latest hourly Dst, from NOAA's copy of the Kyoto feed.
// If NOAA can't be reached, the page still builds and says so.
const url = "https://services.swpc.noaa.gov/products/kyoto-dst.json";
let out = {dst: null, time: null};
try {
  const response = await fetch(url, {signal: AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const last = (await response.json()).filter((d) => Number.isFinite(d.dst)).at(-1);
  if (last) out = {dst: last.dst, time: `${last.time_tag}Z`};
} catch (error) {
  console.error(`Space weather not loaded: ${error.message}`);
}
process.stdout.write(JSON.stringify(out));
