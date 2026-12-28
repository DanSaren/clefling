/** Retakes the pictures in the README from the built site: npm run build && node tools/pictures.ts */
import { launch, serve, sleep } from '../e2e/harness.ts';

const stars = (ids: string[], count: number): [string, object][] => ids.map((id) => [id, { stars: count, best: 1, plays: 1 }]);
const day = new Date().toLocaleDateString('sv');
const save = {
  version: 1,
  settings: { theme: 'auto' },
  streak: { last: day, days: 5, best: 9 },
  placed: 348,
  lessons: Object.fromEntries([
    ...stars(['lines-spaces', 'first-three', 'song-mary', 'spaces', 'bass-first'], 3),
    ...stars(['up-to-g', 'lines'], 2),
  ]),
};

const PICTURES = [
  { name: 'home', theme: 'light', route: '', cards: 0, place: 0 },
  { name: 'place', theme: 'light', route: 'lesson/treble-all', cards: 1, place: 3 },
  { name: 'song', theme: 'dark', route: 'song/minuet-write', cards: 0, place: 5 },
];

const site = await serve();
const browser = await launch();
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 760 });
await page.goto(site.url);
await page.evaluate((text) => addEventListener('pagehide', () => localStorage.setItem('clefling', text)), JSON.stringify(save));
for (const picture of PICTURES) {
  await page.goto('about:blank');
  await page.goto(`${site.url}?theme=${picture.theme}#/${picture.route}`);
  await sleep(500);
  for (let i = 0; i < picture.cards; i++) await page.click('.actions .primary');
  for (let i = 0; i < picture.place; i++) {
    await page.click('[title="Show me (H)"]');
    await sleep(60);
    const at = await page.$eval('[data-target]', (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.click(at.x, at.y);
  }
  await sleep(900);
  await page.screenshot({ path: `docs/${picture.name}.png` });
}
await browser.close();
site.close();
