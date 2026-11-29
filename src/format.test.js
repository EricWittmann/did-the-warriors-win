import { formatAsOf, formatGameDate, formatTipOff } from './format';

// Runs with TZ=America/Los_Angeles (pinned in vite.config.js).
const LOCALE = 'en-US';

test('time zone is pinned for tests', () => {
  expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(
    'America/Los_Angeles',
  );
});

describe('formatGameDate', () => {
  test('formats a calendar date', () => {
    expect(formatGameDate('2024-03-10', LOCALE)).toBe('Sun, Mar 10');
  });

  test('does not shift the date west of UTC', () => {
    // Parsed as UTC midnight, this would display as Sat, Dec 31 in LA.
    expect(formatGameDate('2025-01-01', LOCALE)).toBe('Wed, Jan 1');
  });
});

describe('formatTipOff', () => {
  test('shows tip-off in local time, including the local date', () => {
    // 02:30 UTC on Mar 13 is 7:30 PM PDT on Mar 12.
    const game = { date: '2024-03-12', datetime: '2024-03-13T02:30:00.000Z' };
    expect(formatTipOff(game, LOCALE)).toBe('Tue, Mar 12, 7:30 PM');
  });

  test('handles standard time (PST, UTC-8)', () => {
    const game = { date: '2024-12-01', datetime: '2024-12-02T03:00:00.000Z' };
    expect(formatTipOff(game, LOCALE)).toBe('Sun, Dec 1, 7:00 PM');
  });

  test('handles daylight time (PDT, UTC-7) right after the DST change', () => {
    // DST began Mar 10, 2024 at 2 AM local.
    const game = { date: '2024-03-10', datetime: '2024-03-11T02:00:00.000Z' };
    expect(formatTipOff(game, LOCALE)).toBe('Sun, Mar 10, 7:00 PM');
  });

  test('falls back to the date when there is no tip-off time', () => {
    expect(formatTipOff({ date: '2024-03-12', datetime: null }, LOCALE)).toBe(
      'Tue, Mar 12',
    );
  });
});

describe('formatAsOf', () => {
  test('shows weekday and local time', () => {
    expect(formatAsOf('2024-03-11T22:45:00.000Z', LOCALE)).toBe('Mon 3:45 PM');
  });
});
