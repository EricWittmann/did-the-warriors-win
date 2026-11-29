import { buildState, WARRIORS_ID } from './games';
import { decodeKey } from './apiKey';

// Injected (encoded) at build time from BALLDONTLIE_API_KEY; see vite.config.js.
const API_KEY = decodeKey(import.meta.env.VITE_API_KEY_ENCODED);

// Long enough to span the All-Star break, so the page can always answer with
// the last game during the season. At ~3.5 games/week this stays well under
// the 100-per-page limit.
const LOOKBACK_DAYS = 60;
const LOOKAHEAD_DAYS = 21;

export const CACHE_KEY = 'did-the-warriors-win:state:v2';
// The API key is limited to 5 requests/minute shared by all visitors, so each
// browser reuses its last answer for a few minutes.
export const CACHE_TTL_MS = 10 * 60 * 1000;

function toLocalDateString(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

async function fetchGames(now, signal) {
  const params = new URLSearchParams({
    start_date: toLocalDateString(addDays(now, -LOOKBACK_DAYS)),
    end_date: toLocalDateString(addDays(now, LOOKAHEAD_DAYS)),
    'team_ids[]': WARRIORS_ID,
    per_page: 100,
  });
  const res = await fetch(`https://api.balldontlie.io/v1/games?${params}`, {
    headers: { Authorization: API_KEY },
    signal,
  });
  if (!res.ok) {
    throw new Error(`balldontlie HTTP ${res.status}`);
  }
  return (await res.json()).data;
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY));
  } catch {
    return null;
  }
}

function writeCache(state) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or disabled; caching is best-effort.
  }
}

// Returns { state, stale }. Uses the cached state if it's fresh; otherwise
// calls the API. If the API fails, falls back to an older cached state
// (stale: true) and only throws when there's nothing cached at all.
// The cached state comes from buildState, so it never contains scores.
export async function loadState({ signal, now = new Date() } = {}) {
  const cached = readCache();
  const age = cached ? now - new Date(cached.generatedAt) : Infinity;
  if (age >= 0 && age < CACHE_TTL_MS) {
    return { state: cached, stale: false };
  }
  try {
    const state = buildState(await fetchGames(now, signal), now);
    writeCache(state);
    return { state, stale: false };
  } catch (err) {
    if (cached && err.name !== 'AbortError') {
      console.warn('Using cached game data:', err);
      return { state: cached, stale: true };
    }
    throw err;
  }
}
