import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import App from './App';
import { matchup } from './games';
import { loadState } from './api';

vi.mock('./api', () => ({ loadState: vi.fn() }));

const state = (overrides) => ({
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
  ...overrides,
});

const mockLoad = (s, stale = false) =>
  loadState.mockResolvedValue({ state: s, stale });

describe('matchup', () => {
  test('home game', () =>
    expect(matchup({ home: true, opponent: 'Sacramento Kings' })).toBe(
      'vs Sacramento Kings',
    ));
  test('away game', () =>
    expect(matchup({ home: false, opponent: 'Sacramento Kings' })).toBe(
      '@ Sacramento Kings',
    ));
});

describe('App', () => {
  test('announces the result via a live region present before loading', async () => {
    mockLoad(state());
    render(<App />);
    // The region must exist (with the "checking" text) before the result
    // arrives, or screen readers won't announce the change.
    const region = screen.getByTestId('result-live-region');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveTextContent('Hang on, checking...');
    expect(await screen.findByText('Yes, they did!')).toBeInTheDocument();
    expect(region).toHaveTextContent('Yes, they did!');
  });

  test('announces the stale-data note via a live region', async () => {
    mockLoad(state(), true);
    render(<App />);
    const region = screen.getByTestId('stale-live-region');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toBeEmptyDOMElement();
    await screen.findByText(/Couldn't refresh/);
    expect(region).toHaveTextContent(/Couldn't refresh/);
  });

  test('shows the last result, opponent, and next game', async () => {
    mockLoad(state());
    render(<App />);
    expect(await screen.findByText('Yes, they did!')).toBeInTheDocument();
    expect(screen.getByText(/vs Sacramento Kings/)).toBeInTheDocument();
    expect(screen.getByText(/@ LA Clippers/)).toBeInTheDocument();
    expect(screen.queryByText(/Couldn't refresh/)).not.toBeInTheDocument();
  });

  test('shows a loss', async () => {
    mockLoad(state({ lastGame: { ...state().lastGame, won: false } }));
    render(<App />);
    expect(await screen.findByText('No, they did not. :(')).toBeInTheDocument();
  });

  test('offseason: nothing recent or scheduled', async () => {
    mockLoad(state({ lastGame: null, nextGame: null }));
    render(<App />);
    expect(await screen.findByText(/It's the offseason/)).toBeInTheDocument();
    expect(screen.queryByText(/Next game/)).not.toBeInTheDocument();
  });

  test('preseason: shows the opener, not last season', async () => {
    mockLoad(
      state({
        lastGame: { ...state().lastGame, season: 2022 },
        nextGame: { ...state().nextGame, season: 2023 },
      }),
    );
    render(<App />);
    expect(
      await screen.findByText('No games yet this season.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/@ LA Clippers/)).toBeInTheDocument();
    expect(screen.queryByText(/Sacramento Kings/)).not.toBeInTheDocument();
  });

  test('nothing scheduled: answers and says so without guessing why', async () => {
    mockLoad(state({ nextGame: null }));
    render(<App />);
    expect(await screen.findByText('Yes, they did!')).toBeInTheDocument();
    expect(screen.getByText(/vs Sacramento Kings/)).toBeInTheDocument();
    expect(
      screen.getByText('No upcoming games scheduled.'),
    ).toBeInTheDocument();
  });

  test('notes when showing stale cached results', async () => {
    mockLoad(state(), true);
    render(<App />);
    expect(await screen.findByText(/Couldn't refresh/)).toBeInTheDocument();
    expect(screen.getByText('Yes, they did!')).toBeInTheDocument();
  });

  test('shows an error message when nothing can be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    loadState.mockRejectedValue(new Error('boom'));
    render(<App />);
    expect(await screen.findByText(/Couldn't find out/)).toBeInTheDocument();
  });
});
