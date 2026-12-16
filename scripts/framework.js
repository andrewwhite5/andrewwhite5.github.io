// Runs Observable Framework with its usage reporting switched off.
// Also clears the saved space weather reading, so each run fetches a fresh one.
import {rmSync} from "node:fs";

process.env.OBSERVABLE_TELEMETRY_DISABLE = "true";
rmSync("src/.observablehq/cache/data/space-weather.json", {force: true});
await import("../node_modules/@observablehq/framework/dist/bin/observable.js");
