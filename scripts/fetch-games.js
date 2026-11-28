// Fetches Warriors games from balldontlie and writes the app state to
// public/games.json. Runs in the scheduled GitHub workflow (and locally via
// `npm run fetch-data`). This is the only place the API is called.
//
// Requires BALLDONTLIE_API_KEY in the environment.

import { mkdir, writeFile } from 'node:fs/promises';
import { buildState, WARRIORS_ID } from '../src/games.js';

const LOOKBACK_DAYS = 7;
const LOOKAHEAD_DAYS = 21;
const OUTPUT = new URL('../public/games.json', import.meta.url);

const apiKey = process.env.BALLDONTLIE_API_KEY;
if (!apiKey) {
    console.error("BALLDONTLIE_API_KEY is not set.");
    process.exit(1);
}

const isoDate = d => d.toISOString().slice(0, 10);
const daysFromNow = n => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const params = new URLSearchParams({
    start_date: isoDate(daysFromNow(-LOOKBACK_DAYS)),
    end_date: isoDate(daysFromNow(LOOKAHEAD_DAYS)),
    "team_ids[]": WARRIORS_ID,
    per_page: 100,
});

const res = await fetch(`https://api.balldontlie.io/v1/games?${params}`, {
    headers: { Authorization: apiKey },
});
if (!res.ok) {
    console.error(`balldontlie request failed: HTTP ${res.status} ${await res.text()}`);
    process.exit(1);
}

const { data: games } = await res.json();
const state = buildState(games);

await mkdir(new URL('.', OUTPUT), { recursive: true });
await writeFile(OUTPUT, JSON.stringify(state, null, 2) + "\n");
console.log(`Wrote ${OUTPUT.pathname} from ${games.length} games:`);
console.log(JSON.stringify(state, null, 2));
