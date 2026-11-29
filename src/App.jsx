import './App.css';
import { useEffect, useState } from 'react';
import { EmptyState, EmptyStateBody } from '@patternfly/react-core';
import { matchup } from './games';
import { loadState } from './api';
import BasketballBallIcon from '@patternfly/react-icons/dist/esm/icons/basketball-ball-icon';

const MESSAGES = {
  checking: 'Hang on, checking...',
  yes: 'Yes, they did!',
  no: 'No, they did not. :(',
  dnp: "They didn't play in the last week. ¯\\_(ツ)_/¯",
  error: "Couldn't find out right now. Try again later.",
};

function formatGameDate(dateString) {
  // `date` is a plain YYYY-MM-DD (the local game date); parse without UTC shifting.
  const [y, m, d] = dateString.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatTipOff(game) {
  if (!game.datetime) {
    return formatGameDate(game.date);
  }
  return new Date(game.datetime).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function App() {
  const [state, setState] = useState(null);
  const [stale, setStale] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    loadState({ signal: controller.signal })
      .then((result) => {
        setState(result.state);
        setStale(result.stale);
      })
      .catch((err) => {
        if (err.name === 'AbortError') {
          return;
        }
        console.error('Failed to load game data:', err);
        setFailed(true);
      });
    return () => controller.abort();
  }, []);

  const { lastGame, nextGame } = state ?? {};
  const result = failed
    ? 'error'
    : !state
      ? 'checking'
      : !lastGame
        ? 'dnp'
        : lastGame.won
          ? 'yes'
          : 'no';

  return (
    <div className="App">
      <EmptyState
        titleText={<span id="title">Did the Warriors win?</span>}
        headingLevel="h1"
        icon={BasketballBallIcon}
      >
        <EmptyStateBody>
          <div aria-live="polite" data-testid="result-live-region">
            <div className="win-result">{MESSAGES[result]}</div>
          </div>
          {lastGame && (
            <div className="game-detail">
              {matchup(lastGame)}
              <span className="game-date">
                {' '}
                ({formatGameDate(lastGame.date)})
              </span>
            </div>
          )}
          {nextGame && (
            <div className="next-game">
              <span className="next-game-label">Next game:</span>{' '}
              {matchup(nextGame)}
              <span className="game-date"> ({formatTipOff(nextGame)})</span>
            </div>
          )}
          {/* Always rendered so the note is announced when it appears. */}
          <div aria-live="polite" data-testid="stale-live-region">
            {stale && (
              <div className="stale-note">
                Couldn't refresh; showing results as of{' '}
                {new Date(state.generatedAt).toLocaleString(undefined, {
                  weekday: 'short',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
                .
              </div>
            )}
          </div>
        </EmptyStateBody>
      </EmptyState>
    </div>
  );
}

export default App;
