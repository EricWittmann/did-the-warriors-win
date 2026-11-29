// Pure game-selection logic. Turns raw balldontlie games into the small app
// state that is displayed and cached. The state intentionally contains no scores.

export const WARRIORS_ID = 10;

// Sort key: tip-off time when available, otherwise the game date.
const gameTime = (game) => game.datetime || game.date;

export function findLatestFinishedGame(games) {
  return games
    .filter((game) => game.status === 'Final')
    .sort((a, b) => gameTime(b).localeCompare(gameTime(a)))[0];
}

export function findNextGame(games) {
  return games
    .filter((game) => game.status_state === 'scheduled' && !game.postponed)
    .sort((a, b) => gameTime(a).localeCompare(gameTime(b)))[0];
}

const warriorsAreHome = (game) => game.home_team.id === WARRIORS_ID;

export function warriorsWon(game) {
  return warriorsAreHome(game)
    ? game.home_team_score > game.visitor_team_score
    : game.visitor_team_score > game.home_team_score;
}

function summarize(game) {
  const home = warriorsAreHome(game);
  return {
    date: game.date.slice(0, 10),
    datetime: game.datetime ?? null,
    home,
    opponent: (home ? game.visitor_team : game.home_team).full_name,
    season: game.season,
  };
}

export function buildState(games, generatedAt = new Date()) {
  const last = findLatestFinishedGame(games);
  const next = findNextGame(games);
  return {
    generatedAt: generatedAt.toISOString(),
    lastGame: last ? { ...summarize(last), won: warriorsWon(last) } : null,
    nextGame: next ? summarize(next) : null,
  };
}

// What the page should say, given the state from buildState:
//   'yes' / 'no'  - result of the most recent game
//   'preseason'   - a game is coming up but none played yet this season
//   'offseason'   - nothing recent and nothing scheduled
export function outcome({ lastGame, nextGame }) {
  const newSeasonAhead =
    nextGame && (!lastGame || nextGame.season > lastGame.season);
  if (newSeasonAhead) {
    return 'preseason';
  }
  if (!lastGame) {
    return 'offseason';
  }
  return lastGame.won ? 'yes' : 'no';
}

// "vs" for home games, "@" for away games. Takes a game summary from buildState.
export const matchup = (game) => `${game.home ? 'vs' : '@'} ${game.opponent}`;
