# Did the Warriors win?

A one-page app that answers the only question that matters: did the Golden State
Warriors win their most recent game? It also shows who they played and when and
where they play next. It never shows scores.

## How it works

The app itself never calls an external API. A scheduled GitHub workflow runs
`scripts/fetch-games.js` every hour, which queries the
[balldontlie API](https://www.balldontlie.io/) and writes a small
`games.json` (last game result + next game, no scores) that is published
alongside the site. The page just loads that file.

## Development

Built with [Vite](https://vite.dev/), React, and [PatternFly](https://www.patternfly.org/).

```sh
npm install
BALLDONTLIE_API_KEY=<your key> npm run fetch-data   # writes public/games.json
npm run dev       # dev server with hot reload at http://localhost:5173
npm test          # tests in watch mode (npm run test:run for a single pass)
npm run build     # production build into dist/
npm run preview   # serve the production build locally
npm run lint      # ESLint
npm run format    # Prettier (npm run format:check to verify only)
```

CI (`.github/workflows/ci.yml`) runs `lint`, `format:check`, the tests, and a
build on every pull request; the deploy workflow runs the same checks before
publishing. Run `npm run format` before committing.

Dependabot opens weekly PRs for npm and GitHub Actions updates. Minor and
patch updates auto-merge once CI passes (`dependabot-auto-merge.yml`); major
updates need manual review. Auto-merged changes are deployed by the next
hourly scheduled run.

`public/games.json` is generated and git-ignored; run `fetch-data` again to
refresh it.

## Deploy

`.github/workflows/deploy.yml` runs on every push to `main`, hourly on the half hour,
and on manual dispatch. It runs the tests, fetches fresh game data, builds, and
publishes to https://ericwittmann.github.io/did-the-warriors-win/. Scheduled
runs skip deploying when the data hasn't changed.

The API key is read from the `BALLDONTLIE_API_KEY` repository secret.
