// @vitest-environment node
import { vi } from 'vitest';
import purgeUnusedCss from '../purge-css-plugin.js';

const css = `
:root { --used: red; --unused: blue; }
:root:where(.pf-v6-theme-dark) { --used: black; }
.kept { color: var(--used); }
.dropped { color: green; }
@font-face { font-family: "RedHatText"; src: url(font.woff2); }
`;

function makeBundle() {
  return {
    'assets/index-AAAAAAAA.js': {
      type: 'chunk',
      fileName: 'assets/index-AAAAAAAA.js',
      code: 'el.className = "kept";',
    },
    'assets/index-BBBBBBBB.css': {
      type: 'asset',
      fileName: 'assets/index-BBBBBBBB.css',
      source: css,
    },
    'index.html': {
      type: 'asset',
      fileName: 'index.html',
      source: '<link rel="stylesheet" href="/assets/index-BBBBBBBB.css">',
    },
  };
}

test('removes unused rules, themes, and variables; renames the CSS file', async () => {
  const bundle = makeBundle();
  const emitFile = vi.fn();
  await purgeUnusedCss().generateBundle.call({ emitFile }, {}, bundle);

  expect(bundle['assets/index-BBBBBBBB.css']).toBeUndefined();
  const { fileName, source } = emitFile.mock.calls[0][0];
  expect(fileName).toMatch(/^assets\/index-[\w-]{8}\.css$/);
  expect(fileName).not.toBe('assets/index-BBBBBBBB.css');

  expect(source).toContain('.kept');
  expect(source).toContain('--used');
  expect(source).not.toContain('.dropped');
  expect(source).not.toContain('--unused');
  expect(source).not.toContain('pf-v6-theme-dark');
  // Fonts are referenced via variables, so @font-face must be kept.
  expect(source).toContain('@font-face');

  expect(bundle['index.html'].source).toContain(fileName);
  expect(bundle['index.html'].source).not.toContain('index-BBBBBBBB.css');
});
