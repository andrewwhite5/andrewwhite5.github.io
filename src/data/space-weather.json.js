// Data loader: the latest reading, fetched when the site is built.
import {latestDst} from "./latest-dst.js";

process.stdout.write(JSON.stringify(await latestDst()));
