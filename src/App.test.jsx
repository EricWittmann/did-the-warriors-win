import { render, screen } from '@testing-library/react';
import axios from 'axios';
import { vi } from 'vitest';
import App, { findLatestFinishedGame, warriorsWon } from './App';

vi.mock('axios');

const game = (overrides) => ({
    date: "2024-03-10T00:00:00.000Z",
    status: "Final",
    home_team: { id: 10 },
    visitor_team: { id: 1 },
    home_team_score: 110,
    visitor_team_score: 100,
    ...overrides,
});

describe('findLatestFinishedGame', () => {
    test('ignores games that are not final', () => {
        const finished = game({ date: "2024-03-09T00:00:00.000Z" });
        const inProgress = game({ status: "3rd Qtr" });
        expect(findLatestFinishedGame([finished, inProgress])).toBe(finished);
    });

    test('returns the most recent finished game', () => {
        const older = game({ date: "2024-03-08T00:00:00.000Z" });
        const newer = game({ date: "2024-03-10T00:00:00.000Z" });
        expect(findLatestFinishedGame([older, newer])).toBe(newer);
    });

    test('returns undefined when there are no finished games', () => {
        expect(findLatestFinishedGame([])).toBeUndefined();
    });
});

describe('warriorsWon', () => {
    test('home win', () => expect(warriorsWon(game())).toBe(true));
    test('home loss', () => expect(warriorsWon(game({ home_team_score: 90 }))).toBe(false));
    test('away win', () => expect(warriorsWon(game({
        home_team: { id: 1 }, visitor_team: { id: 10 }, home_team_score: 90,
    }))).toBe(true));
});

describe('App', () => {
    beforeEach(() => {
        axios.isCancel.mockReturnValue(false);
    });

    test('shows a win', async () => {
        axios.get.mockResolvedValue({ data: { data: [game()] } });
        render(<App />);
        expect(await screen.findByText("Yes, they did!")).toBeInTheDocument();
        expect(screen.getByText(/2024-03-10/)).toBeInTheDocument();
    });

    test('shows an error message when the request fails', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        axios.get.mockRejectedValue(new Error("boom"));
        render(<App />);
        expect(await screen.findByText(/Couldn't find out/)).toBeInTheDocument();
    });
});
