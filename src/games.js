// Pure game-selection logic, shared by the data-fetch script (Node) and the app.
// Turns raw balldontlie games into the small app state published as games.json.
// The state intentionally contains no scores.

export const WARRIORS_ID = 10;

// Sort key: tip-off time when available, otherwise the game date.
const gameTime = game => game.datetime || game.date;

export function findLatestFinishedGame(games) {
    return games
        .filter(game => game.status === "Final")
        .sort((a, b) => gameTime(b).localeCompare(gameTime(a)))[0];
}

export function findNextGame(games) {
    return games
        .filter(game => game.status_state === "scheduled" && !game.postponed)
        .sort((a, b) => gameTime(a).localeCompare(gameTime(b)))[0];
}

const warriorsAreHome = game => game.home_team.id === WARRIORS_ID;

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

// "vs" for home games, "@" for away games. Takes a game summary from buildState.
export const matchup = game => `${game.home ? "vs" : "@"} ${game.opponent}`;
