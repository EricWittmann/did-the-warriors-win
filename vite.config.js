import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { encodeKey } from './src/apiKey.js';
import purgeUnusedCss from './purge-css-plugin.js';

export default defineConfig(({ command, mode }) => {
  if (mode === 'test') {
    // Pin the time zone so date tests behave the same on every machine and in
    // CI. Set here (before test workers start) so they inherit it.
    // America/Los_Angeles is west of UTC and observes DST, which exercises the
    // edge cases that matter for a Bay Area team.
    process.env.TZ = 'America/Los_Angeles';
  }

  // BALLDONTLIE_API_KEY comes from the environment (repo secret in CI) or a
  // git-ignored .env.local file for local development.
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const apiKey = env.BALLDONTLIE_API_KEY ?? '';
  if (!apiKey && mode !== 'test') {
    console.warn(
      'BALLDONTLIE_API_KEY is not set; the app will not be able to load games.',
    );
  }

  return {
    plugins: [react(), purgeUnusedCss()],
    // GitHub Pages serves the site from /did-the-warriors-win/; dev server uses /.
    base: command === 'build' ? '/did-the-warriors-win/' : '/',
    define: {
      'import.meta.env.VITE_API_KEY_ENCODED': JSON.stringify(
        apiKey ? encodeKey(apiKey) : '',
      ),
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/setupTests.js',
    },
  };
});
