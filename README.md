# Did the Warriors win?

A one-page app that answers the only question that matters: did the Golden State
Warriors win their most recent game? It also shows who they played and when and
where they play next. It never shows scores.

## How it works

The app calls the [balldontlie API](https://www.balldontlie.io/) from the
browser when the page loads. It keeps only a small summary of the result
(last game result and next game, no scores) in `localStorage` for 10 minutes,
to stay under the API's 5 requests/minute limit. If the API call fails, it
shows the last cached result with a note.

The API key is injected at build time from `BALLDONTLIE_API_KEY` and lightly
encoded in the bundle. **That is obfuscation, not security:** the key is
visible to anyone who inspects the site's network requests.

## Development

Built with [Vite](https://vite.dev/), React, and [PatternFly](https://www.patternfly.org/).

Put your API key in a git-ignored `.env.local` file:

```sh
echo "BALLDONTLIE_API_KEY=<your key>" > .env.local
```

```sh
npm install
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
updates need manual review.

## Deploy

`.github/workflows/deploy.yml` builds and publishes to
https://ericwittmann.github.io/did-the-warriors-win/ on every push to `main`
and on manual dispatch, reading the API key from the `BALLDONTLIE_API_KEY`
repository secret. A daily scheduled run deploys any merges that didn't trigger
a push run (such as Dependabot auto-merges); it skips deploying when the live
site is already up to date.
