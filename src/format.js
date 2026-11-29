// Date/time display helpers. They format in the viewer's time zone and locale
// by default; `locale` is a parameter so tests can pin it.

// `date` is a plain YYYY-MM-DD (the local game date). Parse it as a local
// calendar date; `new Date('2024-03-10')` would be UTC midnight and show as
// the previous day west of UTC.
export function formatGameDate(dateString, locale) {
  const [y, m, d] = dateString.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

// Tip-off in the viewer's time zone, falling back to the date when the API
// hasn't published a time.
export function formatTipOff(game, locale) {
  if (!game.datetime) {
    return formatGameDate(game.date, locale);
  }
  return new Date(game.datetime).toLocaleString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// When cached data was fetched, e.g. "Sun 3:45 PM".
export function formatAsOf(isoString, locale) {
  return new Date(isoString).toLocaleString(locale, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}
