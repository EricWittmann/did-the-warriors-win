import './App.css';
import React, {useEffect, useState} from 'react';
import {EmptyState, EmptyStateBody} from '@patternfly/react-core';
import BasketballBallIcon from '@patternfly/react-icons/dist/esm/icons/basketball-ball-icon';
import axios from 'axios';

const API_KEY = "2ccb62c7-e632-4b91-bb09-60d8869a2b84";
const WARRIORS_ID = 10;
const LOOKBACK_DAYS = 7;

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

export function findLatestFinishedGame(games) {
    return games
        .filter(game => game.status === "Final")
        .sort((a, b) => b.date.localeCompare(a.date))[0];
}

export function warriorsWon(game) {
    const warriorsAreHome = game.home_team.id === WARRIORS_ID;
    return warriorsAreHome
        ? game.home_team_score > game.visitor_team_score
        : game.visitor_team_score > game.home_team_score;
}

function App() {
  const [result, setResult] = useState("checking");
  const [gameDate, setGameDate] = useState("");

  useEffect(() => {
      const controller = new AbortController();
      const today = new Date();
      const start = new Date(today);
      start.setDate(today.getDate() - LOOKBACK_DAYS);

      const params = new URLSearchParams({
          start_date: toLocalDateString(start),
          end_date: toLocalDateString(today),
          "team_ids[]": WARRIORS_ID,
      });

      axios.get(`https://api.balldontlie.io/v1/games?${params}`, {
          headers: { Authorization: API_KEY },
          signal: controller.signal,
      })
          .then(res => {
              const latestGame = findLatestFinishedGame(res.data.data);
              if (!latestGame) {
                  setResult("dnp");
                  return;
              }
              setResult(warriorsWon(latestGame) ? "yes" : "no");
              setGameDate(latestGame.date.split("T")[0]);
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
            {gameDate && <div className="game-date">(Game played on {gameDate})</div>}
        </EmptyStateBody>
      </EmptyState>
    </div>
  );
}

export default App;
