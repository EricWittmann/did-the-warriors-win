import {
  buildState,
  outcome,
  findLatestFinishedGame,
  findNextGame,
  warriorsWon,
} from './games';

const WARRIORS = { id: 10, full_name: 'Golden State Warriors' };
const KINGS = { id: 26, full_name: 'Sacramento Kings' };
const CLIPPERS = { id: 13, full_name: 'LA Clippers' };

const game = (overrides) => ({
  date: '2024-03-10',
  datetime: '2024-03-11T03:00:00.000Z',
  status: 'Final',
  status_state: 'final',
  postponed: false,
  season: 2023,
  home_team: WARRIORS,
  visitor_team: KINGS,
  home_team_score: 110,
  visitor_team_score: 100,
  ...overrides,
});

const scheduled = (overrides) =>
  game({
    status: overrides.datetime,
    status_state: 'scheduled',
    home_team_score: 0,
    visitor_team_score: 0,
    ...overrides,
  });

describe('findLatestFinishedGame', () => {
  test('ignores games that are not final', () => {
    const finished = game({ datetime: '2024-03-09T03:00:00.000Z' });
    const inProgress = game({ status: '3rd Qtr', status_state: 'in' });
    expect(findLatestFinishedGame([finished, inProgress])).toBe(finished);
  });

  test('returns the most recent finished game', () => {
    const older = game({ datetime: '2024-03-08T03:00:00.000Z' });
    const newer = game({ datetime: '2024-03-10T03:00:00.000Z' });
    expect(findLatestFinishedGame([older, newer])).toBe(newer);
  });

  test('returns undefined when there are no finished games', () => {
    expect(findLatestFinishedGame([])).toBeUndefined();
  });
});

describe('findNextGame', () => {
  test('returns the earliest scheduled game', () => {
    const later = scheduled({ datetime: '2024-03-15T03:00:00.000Z' });
    const sooner = scheduled({ datetime: '2024-03-12T03:00:00.000Z' });
    expect(findNextGame([game(), later, sooner])).toBe(sooner);
  });

  test('skips postponed games', () => {
    const postponed = scheduled({
      datetime: '2024-03-12T03:00:00.000Z',
      postponed: true,
    });
    const real = scheduled({ datetime: '2024-03-15T03:00:00.000Z' });
    expect(findNextGame([postponed, real])).toBe(real);
  });

  test('returns undefined when nothing is scheduled', () => {
    expect(findNextGame([game()])).toBeUndefined();
  });
});

describe('warriorsWon', () => {
  test('home win', () => expect(warriorsWon(game())).toBe(true));
  test('home loss', () =>
    expect(warriorsWon(game({ home_team_score: 90 }))).toBe(false));
  test('away win', () =>
    expect(
      warriorsWon(
        game({
          home_team: KINGS,
          visitor_team: WARRIORS,
          home_team_score: 90,
        }),
      ),
    ).toBe(true));
});

describe('buildState', () => {
  const now = new Date('2024-03-11T12:00:00.000Z');

  test('summarizes last and next games', () => {
    const next = scheduled({
      date: '2024-03-12',
      datetime: '2024-03-13T02:30:00.000Z',
      home_team: CLIPPERS,
      visitor_team: WARRIORS,
    });
    expect(buildState([game(), next], now)).toEqual({
      generatedAt: '2024-03-11T12:00:00.000Z',
      lastGame: {
        date: '2024-03-10',
        datetime: '2024-03-11T03:00:00.000Z',
        home: true,
        opponent: 'Sacramento Kings',
        season: 2023,
        won: true,
      },
      nextGame: {
        date: '2024-03-12',
        datetime: '2024-03-13T02:30:00.000Z',
        home: false,
        opponent: 'LA Clippers',
        season: 2023,
      },
    });
  });

  test('never includes scores', () => {
    const json = JSON.stringify(
      buildState([game({ home_team_score: 123, visitor_team_score: 98 })], now),
    );
    expect(json).not.toMatch(/score/i);
    expect(json).not.toContain('123');
    expect(json).not.toContain('98');
  });

  test('handles no games', () => {
    expect(buildState([], now)).toEqual({
      generatedAt: '2024-03-11T12:00:00.000Z',
      lastGame: null,
      nextGame: null,
    });
  });
});

describe('outcome', () => {
  const last = (won, season = 2026) => ({ won, season });
  const next = (season = 2026) => ({ season });

  test('win or loss when there is a recent game', () => {
    expect(outcome({ lastGame: last(true), nextGame: next() })).toBe('yes');
    expect(outcome({ lastGame: last(false), nextGame: next() })).toBe('no');
  });

  test('still answers when nothing is scheduled (e.g. between playoff rounds)', () => {
    expect(outcome({ lastGame: last(true), nextGame: null })).toBe('yes');
  });

  test('preseason when the next game is in a new season', () => {
    expect(outcome({ lastGame: last(true, 2025), nextGame: next(2026) })).toBe(
      'preseason',
    );
  });

  test('preseason when a game is coming up but none were played recently', () => {
    expect(outcome({ lastGame: null, nextGame: next() })).toBe('preseason');
  });

  test('offseason when nothing recent or scheduled', () => {
    expect(outcome({ lastGame: null, nextGame: null })).toBe('offseason');
  });
});
