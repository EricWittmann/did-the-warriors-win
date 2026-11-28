import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import App from './App';
import { matchup } from './games';

const state = (overrides) => ({
    generatedAt: "2024-03-11T12:00:00.000Z",
    lastGame: { date: "2024-03-10", datetime: "2024-03-11T03:00:00.000Z", home: true, opponent: "Sacramento Kings", won: true },
    nextGame: { date: "2024-03-12", datetime: "2024-03-13T02:30:00.000Z", home: false, opponent: "LA Clippers" },
    ...overrides,
});

const mockFetch = (body, ok = true) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok, status: ok ? 200 : 404, json: () => Promise.resolve(body),
}));

afterEach(() => vi.unstubAllGlobals());

describe('matchup', () => {
    test('home game', () => expect(matchup({ home: true, opponent: "Sacramento Kings" })).toBe("vs Sacramento Kings"));
    test('away game', () => expect(matchup({ home: false, opponent: "Sacramento Kings" })).toBe("@ Sacramento Kings"));
});

describe('App', () => {
    test('loads games.json, not the API', async () => {
        mockFetch(state());
        render(<App />);
        await screen.findByText("Yes, they did!");
        const url = fetch.mock.calls[0][0];
        expect(url).toMatch(/games\.json$/);
        expect(url).not.toMatch(/balldontlie/);
    });

    test('shows the last result, opponent, and next game', async () => {
        mockFetch(state());
        render(<App />);
        expect(await screen.findByText("Yes, they did!")).toBeInTheDocument();
        expect(screen.getByText(/vs Sacramento Kings/)).toBeInTheDocument();
        expect(screen.getByText(/@ LA Clippers/)).toBeInTheDocument();
    });

    test('shows a loss', async () => {
        mockFetch(state({ lastGame: { ...state().lastGame, won: false } }));
        render(<App />);
        expect(await screen.findByText("No, they did not. :(")).toBeInTheDocument();
    });

    test('handles no recent or upcoming games', async () => {
        mockFetch(state({ lastGame: null, nextGame: null }));
        render(<App />);
        expect(await screen.findByText(/didn't play/)).toBeInTheDocument();
        expect(screen.queryByText(/Next game/)).not.toBeInTheDocument();
    });

    test('shows an error message when games.json is missing', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        mockFetch(null, false);
        render(<App />);
        expect(await screen.findByText(/Couldn't find out/)).toBeInTheDocument();
    });
});
