/**
 * Folds the built site into one HTML file, dist/clefling.html, that needs no
 * server at all: open it from disk, mail it, or drop it on any host.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const text = (path: string): string => readFileSync(new URL(path, dist), 'utf8');
const data = (path: string, type: string): string => `data:${type};base64,${readFileSync(new URL(path, dist)).toString('base64')}`;

const html = text('index.html')
  .replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>\s*/g, '')
  .replace(/href="\.\/icon\.svg"/, `href="${data('icon.svg', 'image/svg+xml')}"`)
  .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, path: string) => {
    const css = text(path).replace(
      /url\(\.?\/?([^)]+\.woff2)\)/g,
      (_match, font: string) => `url(${data(`assets/${font.replace(/^.*\//, '')}`, 'font/woff2')})`,
    );
    return `<style>${css}</style>`;
  })
  // Function replacers: a "$&" inside the code must stay what it is.
  .replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/, '')
  .replace('</body>', () => `<script type="module">${text(scriptPath()).replace(/<\/script/g, '<\\/script')}</script></body>`);

function scriptPath(): string {
  const path = /<script type="module"[^>]*src="\.\/([^"]+)"/.exec(text('index.html'))?.[1];
  if (!path) throw new Error('No script in dist/index.html');
  return path;
}

if (/(src|href)="\.\//.test(html)) throw new Error('Something in the page still points outside of it');
writeFileSync(new URL('clefling.html', dist), html);
console.log(`dist/clefling.html ${(html.length / 1024).toFixed(0)} kB`);
