import './App.css';
import { useEffect, useState } from 'react';
import { EmptyState, EmptyStateBody } from '@patternfly/react-core';
import { matchup, outcome } from './games';
import { loadState } from './api';
import { formatAsOf, formatGameDate, formatTipOff } from './format';
import BasketballBallIcon from '@patternfly/react-icons/dist/esm/icons/basketball-ball-icon';

const MESSAGES = {
  checking: 'Hang on, checking...',
  yes: 'Yes, they did!',
  no: 'No, they did not. :(',
  preseason: 'No games yet this season.',
  offseason: "It's the offseason. ¯\\_(ツ)_/¯",
  error: "Couldn't find out right now. Try again later.",
};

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
  const result = failed ? 'error' : !state ? 'checking' : outcome(state);
  // Last season's final game isn't relevant once the next season is scheduled.
  const showLastGame = lastGame && result !== 'preseason';
  // No next game can mean the season is over, or just that the next playoff
  // game isn't scheduled yet, so don't claim which.
  const noneScheduled = lastGame && !nextGame;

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
          {showLastGame && (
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
          {noneScheduled && (
            <div className="next-game">No upcoming games scheduled.</div>
          )}
          {/* Always rendered so the note is announced when it appears. */}
          <div aria-live="polite" data-testid="stale-live-region">
            {stale && (
              <div className="stale-note">
                Couldn't refresh; showing results as of{' '}
                {formatAsOf(state.generatedAt)}.
              </div>
            )}
          </div>
        </EmptyStateBody>
      </EmptyState>
    </div>
  );
}

export default App;
