# Did the Warriors win?

A one-page app that answers the only question that matters: did the Golden State
Warriors win their most recent game?

It queries the [balldontlie API](https://www.balldontlie.io/) for Warriors games
in the last 7 days and reports the result of the latest finished game.

## Development

Built with [Vite](https://vite.dev/), React, and [PatternFly](https://www.patternfly.org/).

```sh
npm install
npm run dev       # dev server with hot reload at http://localhost:5173
npm test          # tests in watch mode (npm run test:run for a single pass)
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

## Deploy

Every push to `main` runs the tests, builds, and publishes to
https://ericwittmann.github.io/did-the-warriors-win/ via
`.github/workflows/deploy.yml`. It can also be run manually from the Actions tab.
