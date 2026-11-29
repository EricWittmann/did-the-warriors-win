import { vi } from 'vitest';
import { CACHE_KEY, CACHE_TTL_MS, loadState } from './api';
import { decodeKey, encodeKey } from './apiKey';

const NOW = new Date('2024-03-11T12:00:00.000Z');

const apiGame = {
  date: '2024-03-10',
  datetime: '2024-03-11T03:00:00.000Z',
  status: 'Final',
  status_state: 'final',
  postponed: false,
  home_team: { id: 10, full_name: 'Golden State Warriors' },
  visitor_team: { id: 26, full_name: 'Sacramento Kings' },
  home_team_score: 110,
  visitor_team_score: 100,
};

const mockApi = (ok = true) =>
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok,
      status: ok ? 200 : 429,
      json: () => Promise.resolve({ data: [apiGame] }),
    }),
  );

const cacheAt = (date) =>
  localStorage.setItem(
    CACHE_KEY,
    JSON.stringify({
      generatedAt: date.toISOString(),
      lastGame: { opponent: 'Cached Opponent', home: true, won: false },
      nextGame: null,
    }),
  );

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('loadState', () => {
  test('calls the API and caches the result without scores', async () => {
    mockApi();
    const { state, stale } = await loadState({ now: NOW });
    expect(stale).toBe(false);
    expect(state.lastGame.opponent).toBe('Sacramento Kings');
    expect(fetch.mock.calls[0][0]).toMatch(
      /^https:\/\/api\.balldontlie\.io\/v1\/games\?/,
    );
    const cached = localStorage.getItem(CACHE_KEY);
    expect(JSON.parse(cached)).toEqual(state);
    expect(cached).not.toMatch(/score|110|100/);
  });

  test('uses a fresh cache without calling the API', async () => {
    mockApi();
    cacheAt(new Date(NOW - CACHE_TTL_MS + 1000));
    const { state } = await loadState({ now: NOW });
    expect(state.lastGame.opponent).toBe('Cached Opponent');
    expect(fetch).not.toHaveBeenCalled();
  });

  test('refreshes an expired cache', async () => {
    mockApi();
    cacheAt(new Date(NOW - CACHE_TTL_MS - 1000));
    const { state } = await loadState({ now: NOW });
    expect(state.lastGame.opponent).toBe('Sacramento Kings');
    expect(fetch).toHaveBeenCalledOnce();
  });

  test('falls back to a stale cache when the API fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockApi(false);
    cacheAt(new Date(NOW - 60 * 60 * 1000));
    const { state, stale } = await loadState({ now: NOW });
    expect(stale).toBe(true);
    expect(state.lastGame.opponent).toBe('Cached Opponent');
  });

  test('throws when the API fails and nothing is cached', async () => {
    mockApi(false);
    await expect(loadState({ now: NOW })).rejects.toThrow(/429/);
  });

  test('queries a date window based on the local date, not UTC', async () => {
    mockApi();
    // 05:00 UTC on Mar 11 is still the evening of Mar 10 in Los Angeles.
    await loadState({ now: new Date('2024-03-11T05:00:00.000Z') });
    const params = new URL(fetch.mock.calls[0][0]).searchParams;
    expect(params.get('start_date')).toBe('2024-03-03');
    expect(params.get('end_date')).toBe('2024-03-31');
  });
});

describe('apiKey encoding', () => {
  const key = '01234567-89ab-cdef-0123-456789abcdef';

  test('round-trips', () => expect(decodeKey(encodeKey(key))).toBe(key));
  test('encoded form does not contain the key', () =>
    expect(encodeKey(key)).not.toContain(key.slice(0, 8)));
  test('empty input decodes to empty', () => expect(decodeKey('')).toBe(''));
});
