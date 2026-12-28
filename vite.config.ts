import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/** Writes the service worker with the exact list of built files, so the site works offline after one visit. */
function offline(): Plugin {
  return {
    name: 'clefling-offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = [
        './',
        './icon.svg',
        './icon-192.png',
        './manifest.webmanifest',
        ...Object.keys(bundle)
          .filter((f) => f !== 'index.html')
          .map((f) => `./${f}`),
      ];
      const template = readFileSync(new URL('./src/platform/sw.js', import.meta.url), 'utf8');
      const hash = createHash('sha256').update(JSON.stringify(files)).update(String(Date.now())).digest('hex').slice(0, 10);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template.replace('__CACHE__', `clefling-${hash}`).replace('__FILES__', JSON.stringify(files)),
      });
    },
  };
}

export default defineConfig({
  // Relative paths: the build works in any folder of any website.
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  build: { target: 'es2022', assetsInlineLimit: 0, modulePreload: false },
  plugins: [offline()],
  server: { port: 5173, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
  clearScreen: false,
});
