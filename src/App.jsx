import './App.css';
import React, {useEffect, useState} from 'react';
import {EmptyState, EmptyStateBody} from '@patternfly/react-core';
import BasketballBallIcon from '@patternfly/react-icons/dist/esm/icons/basketball-ball-icon';
import axios from 'axios';

const API_KEY = "2ccb62c7-e632-4b91-bb09-60d8869a2b84";
const WARRIORS_ID = 10;
const LOOKBACK_DAYS = 7;
const LOOKAHEAD_DAYS = 21;

const MESSAGES = {
    checking: "Hang on, checking...",
    yes: "Yes, they did!",
    no: "No, they did not. :(",
    dnp: "They didn't play in the last week. ¯\\_(ツ)_/¯",
    error: "Couldn't find out right now. Try again later.",
};

function toLocalDateString(date) {
    const pad = n => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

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

export function opponentOf(game) {
    return warriorsAreHome(game) ? game.visitor_team : game.home_team;
}

export function warriorsWon(game) {
    return warriorsAreHome(game)
        ? game.home_team_score > game.visitor_team_score
        : game.visitor_team_score > game.home_team_score;
}

// "vs" for home games, "@" for away games.
export function matchup(game) {
    return `${warriorsAreHome(game) ? "vs" : "@"} ${opponentOf(game).full_name}`;
}

function formatGameDate(dateString) {
    // `date` is a plain YYYY-MM-DD (the local game date); parse without UTC shifting.
    const [y, m, d] = dateString.slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
        weekday: "short", month: "short", day: "numeric",
    });
}

function formatTipOff(game) {
    if (!game.datetime) {
        return formatGameDate(game.date);
    }
    return new Date(game.datetime).toLocaleString(undefined, {
        weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
    });
}

function App() {
  const [result, setResult] = useState("checking");
  const [lastGame, setLastGame] = useState(null);
  const [nextGame, setNextGame] = useState(null);

  useEffect(() => {
      const controller = new AbortController();
      const today = new Date();

      const params = new URLSearchParams({
          start_date: toLocalDateString(addDays(today, -LOOKBACK_DAYS)),
          end_date: toLocalDateString(addDays(today, LOOKAHEAD_DAYS)),
          "team_ids[]": WARRIORS_ID,
          per_page: 100,
      });

      axios.get(`https://api.balldontlie.io/v1/games?${params}`, {
          headers: { Authorization: API_KEY },
          signal: controller.signal,
      })
          .then(res => {
              const games = res.data.data;
              const latest = findLatestFinishedGame(games);
              setLastGame(latest ?? null);
              setNextGame(findNextGame(games) ?? null);
              setResult(!latest ? "dnp" : warriorsWon(latest) ? "yes" : "no");
          })
          .catch(err => {
              if (axios.isCancel(err)) {
                  return;
              }
              console.error("Failed to fetch games:", err);
              setResult("error");
          });

      return () => controller.abort();
  }, []);

  return (
    <div className="App">
      <EmptyState
        titleText={<span id="title">Did the Warriors win?</span>}
        headingLevel="h1"
        icon={BasketballBallIcon}
      >
        <EmptyStateBody>
            <div className="win-result">{MESSAGES[result]}</div>
            {lastGame && (
                <div className="game-detail">
                    {matchup(lastGame)}
                    <span className="game-date"> ({formatGameDate(lastGame.date)})</span>
                </div>
            )}
            {nextGame && (
                <div className="next-game">
                    <span className="next-game-label">Next game:</span> {matchup(nextGame)}
                    <span className="game-date"> ({formatTipOff(nextGame)})</span>
                </div>
            )}
        </EmptyStateBody>
      </EmptyState>
    </div>
  );
}

export default App;
