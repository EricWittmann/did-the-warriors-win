import { render, screen } from '@testing-library/react';
import axios from 'axios';
import { vi } from 'vitest';
import App, { findLatestFinishedGame, findNextGame, matchup, warriorsWon } from './App';

vi.mock('axios');

const WARRIORS = { id: 10, full_name: "Golden State Warriors" };
const KINGS = { id: 26, full_name: "Sacramento Kings" };
const CLIPPERS = { id: 13, full_name: "LA Clippers" };

const game = (overrides) => ({
    date: "2024-03-10",
    datetime: "2024-03-11T03:00:00.000Z",
    status: "Final",
    status_state: "final",
    postponed: false,
    home_team: WARRIORS,
    visitor_team: KINGS,
    home_team_score: 110,
    visitor_team_score: 100,
    ...overrides,
});

const scheduled = (overrides) => game({
    status: overrides.datetime,
    status_state: "scheduled",
    home_team_score: 0,
    visitor_team_score: 0,
    ...overrides,
});

describe('findLatestFinishedGame', () => {
    test('ignores games that are not final', () => {
        const finished = game({ datetime: "2024-03-09T03:00:00.000Z" });
        const inProgress = game({ status: "3rd Qtr", status_state: "in" });
        expect(findLatestFinishedGame([finished, inProgress])).toBe(finished);
    });

    test('returns the most recent finished game', () => {
        const older = game({ datetime: "2024-03-08T03:00:00.000Z" });
        const newer = game({ datetime: "2024-03-10T03:00:00.000Z" });
        expect(findLatestFinishedGame([older, newer])).toBe(newer);
    });

    test('returns undefined when there are no finished games', () => {
        expect(findLatestFinishedGame([])).toBeUndefined();
    });
});

describe('findNextGame', () => {
    test('returns the earliest scheduled game', () => {
        const later = scheduled({ datetime: "2024-03-15T03:00:00.000Z" });
        const sooner = scheduled({ datetime: "2024-03-12T03:00:00.000Z" });
        expect(findNextGame([game(), later, sooner])).toBe(sooner);
    });

    test('skips postponed games', () => {
        const postponed = scheduled({ datetime: "2024-03-12T03:00:00.000Z", postponed: true });
        const real = scheduled({ datetime: "2024-03-15T03:00:00.000Z" });
        expect(findNextGame([postponed, real])).toBe(real);
    });

    test('returns undefined when nothing is scheduled', () => {
        expect(findNextGame([game()])).toBeUndefined();
    });
});

describe('warriorsWon', () => {
    test('home win', () => expect(warriorsWon(game())).toBe(true));
    test('home loss', () => expect(warriorsWon(game({ home_team_score: 90 }))).toBe(false));
    test('away win', () => expect(warriorsWon(game({
        home_team: KINGS, visitor_team: WARRIORS, home_team_score: 90,
    }))).toBe(true));
});

describe('matchup', () => {
    test('home game', () => {
        expect(matchup(game())).toBe("vs Sacramento Kings");
    });

    test('away game', () => {
        const away = game({ home_team: KINGS, visitor_team: WARRIORS });
        expect(matchup(away)).toBe("@ Sacramento Kings");
    });
});

describe('App', () => {
    beforeEach(() => {
        axios.isCancel.mockReturnValue(false);
    });

    test('shows the last result, opponent, and next game', async () => {
        axios.get.mockResolvedValue({ data: { data: [
            game(),
            scheduled({ datetime: "2024-03-13T02:30:00.000Z", home_team: CLIPPERS, visitor_team: WARRIORS }),
        ] } });
        render(<App />);
        expect(await screen.findByText("Yes, they did!")).toBeInTheDocument();
        expect(screen.getByText(/vs Sacramento Kings/)).toBeInTheDocument();
        expect(screen.queryByText(/110/)).not.toBeInTheDocument();
        expect(screen.queryByText(/100/)).not.toBeInTheDocument();
        expect(screen.getByText(/@ LA Clippers/)).toBeInTheDocument();
    });

    test('omits next game when none is scheduled', async () => {
        axios.get.mockResolvedValue({ data: { data: [game()] } });
        render(<App />);
        await screen.findByText("Yes, they did!");
        expect(screen.queryByText(/Next game/)).not.toBeInTheDocument();
    });

    test('shows an error message when the request fails', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        axios.get.mockRejectedValue(new Error("boom"));
        render(<App />);
        expect(await screen.findByText(/Couldn't find out/)).toBeInTheDocument();
    });
});
