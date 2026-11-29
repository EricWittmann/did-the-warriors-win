// Vite build plugin: strips CSS rules, variables, and keyframes that the built
// app never uses. PatternFly's base.css is ~276 KB, mostly theme tokens for
// dark / high-contrast / other themes this site doesn't use.
//
// Runs on the final bundle, so the "content" scanned for used class names is
// the actual built JS + HTML (including class names PatternFly's components
// add at runtime).

import { createHash } from 'node:crypto';
import { PurgeCSS } from 'purgecss';

export default function purgeUnusedCss() {
  return {
    name: 'purge-unused-css',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_options, bundle) {
      const files = Object.values(bundle);
      const content = files
        .filter((f) => f.type === 'chunk' || f.fileName.endsWith('.html'))
        .map((f) => ({
          raw: f.type === 'chunk' ? f.code : String(f.source),
          extension: f.type === 'chunk' ? 'js' : 'html',
        }));

      for (const asset of files.filter((f) => f.fileName.endsWith('.css'))) {
        const [result] = await new PurgeCSS().purge({
          content,
          css: [{ raw: String(asset.source) }],
          variables: true,
          keyframes: true,
          // Keep @font-face: fonts are referenced through CSS variables, which
          // PurgeCSS can't follow, and browsers only download fonts in use.
          fontFace: false,
        });

        // Rename with a hash of the purged CSS so a change in which classes
        // the JS uses also changes the CSS URL (no stale cached CSS).
        const hash = createHash('sha256')
          .update(result.css)
          .digest('base64url')
          .slice(0, 8);
        const oldName = asset.fileName;
        const newName = oldName.replace(/-[\w-]{8}\.css$/, `-${hash}.css`);

        if (newName === oldName) {
          asset.source = result.css;
          continue;
        }
        delete bundle[oldName];
        this.emitFile({ type: 'asset', fileName: newName, source: result.css });
        for (const f of files) {
          if (f.type === 'asset' && f.fileName.endsWith('.html')) {
            f.source = String(f.source).replaceAll(oldName, newName);
          }
        }
      }
    },
  };
}
