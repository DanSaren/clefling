/**
 * End-to-end tests against the built site: node e2e/run.ts [part ...]
 * Parts are independent, so they can also run side by side.
 */
import assert from 'node:assert/strict';
import type { Browser, Page } from 'puppeteer-core';
import { CHAPTERS } from '../src/curriculum/index.ts';
import type { Chapter } from '../src/curriculum/types.ts';
import { GLYPHS } from '../src/engraving/glyphs.ts';
import { launch, serve, sleep, watchErrors } from './harness.ts';
import { robot } from './robot.ts';

type Part = (browser: Browser, url: string) => Promise<string>;

async function open(browser: Browser, url: string, size = { width: 1100, height: 800 }): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage();
  await page.setViewport(size);
  const errors = watchErrors(page);
  await page.goto(url);
  return { page, errors };
}

/** Silent and calm: the sweep is about logic, and other parts cover sound and movement. */
const QUIET = JSON.stringify({ version: 1, settings: { music: 0, effects: 0, motion: 'less' } });

const sweep =
  (chapter: Chapter): Part =>
  async (browser, url) => {
    const { page, errors } = await open(browser, url);
    await page.evaluate((save) => {
      // The page writes its own state when it is left, so do this last.
      addEventListener('pagehide', () => localStorage.setItem('clefling', save));
    }, QUIET);
    await page.goto('about:blank');
    const { lessons } = chapter;
    let steps = 0;
    for (const lesson of lessons) {
      await page.goto(`${url}?theme=light#/lesson/${lesson.id}`);
      try {
        steps += (await page.evaluate(robot, { limit: 400 })).steps;
      } catch (error) {
        throw new Error(`${lesson.id}: ${(error as Error).message}`);
      }
      assert.deepEqual(errors, [], lesson.id);
    }
    return `${lessons.length} lessons, ${steps} steps`;
  };

/** Plays the second lesson by reading the letters and using the real mouse, and expects full marks. */
const byHand: Part = async (browser, url) => {
  const { page, errors } = await open(browser, `${url}#/lesson/first-three`);
  await page.waitForSelector('.prompt');
  const letterStep: Record<string, number> = { C: -2, D: -1, E: 0 };
  for (let guard = 0; guard < 80; guard++) {
    if (await page.$('.result')) break;
    if (await page.$('.actions .primary:not([hidden])')) {
      await page.keyboard.press('Enter');
      continue;
    }
    if (await page.$('.letters')) {
      // Name the lit note from its height on the staff.
      await page.waitForSelector('.tone-accent.event path');
      const letter = await page.evaluate(() => {
        const lines = [...document.querySelectorAll('.staff-lines rect')].map((l) => l.getBoundingClientRect().top);
        const space = ((lines[4] as number) - (lines[0] as number)) / 4;
        const head = document.querySelector('.tone-accent.event path') as SVGPathElement;
        const r = head.getBoundingClientRect();
        return 'CDE'[Math.round(((lines[4] as number) - (r.top + r.height / 2)) / (space / 2)) + 2] as string;
      });
      await page.keyboard.press(letter.toLowerCase() as 'c');
      continue;
    }
    await page.waitForSelector('.slot');
    const spot = await page.evaluate(() => {
      const slots = [...document.querySelectorAll('.slot')];
      const slot = (slots[0] as Element).getBoundingClientRect();
      const labels = [...document.querySelectorAll('.label:not(.tone-good) text')];
      const lines = [...document.querySelectorAll('.staff-lines rect')].map((l) => l.getBoundingClientRect());
      return {
        x: slot.left + slot.width / 2,
        letter: labels[0]?.textContent ?? '',
        bottom: (lines[4] as DOMRect).top + (lines[4] as DOMRect).height / 2,
        space: ((lines[4] as DOMRect).top - (lines[0] as DOMRect).top) / 4,
      };
    });
    await page.mouse.click(spot.x, spot.bottom - (letterStep[spot.letter] as number) * (spot.space / 2));
    await sleep(20);
  }
  const result = await page.$eval('.result', (el) => (el as HTMLElement).innerText);
  const [right, asked] = (/(\d+) of (\d+)/.exec(result) ?? []).slice(1).map(Number);
  assert.equal(right, asked, result);
  await sleep(500);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('clefling') ?? 'null'));
  assert.equal(save.lessons['first-three'].stars, 3);
  assert.equal(save.streak.days, 1);
  assert.deepEqual(errors, []);
  return `${right} notes placed and named, three stars saved`;
};

/** Keyboard only: arrows move, Enter places. Also proves that a wrong note is refused and explained. */
const keyboard: Part = async (browser, url) => {
  const { page, errors } = await open(browser, `${url}#/set/treble-place-staff-none`);
  await page.waitForSelector('.slot');
  await page.keyboard.press('ArrowUp'); // the cursor appears on the middle line
  await page.keyboard.press('ArrowUp');
  const spoken = await page.$eval('.staff [aria-live]', (el) => el.textContent);
  assert.equal(spoken, '3rd space');
  await page.keyboard.press('Enter');
  const label = await page.$eval('.label', (el) => [el.textContent, el.getAttribute('class')]);
  const speech = await page.$eval('.speech', (el) => el.textContent ?? '');
  if (label[0] === 'C') assert.match(label[1] ?? '', /good/);
  else assert.match(speech, /^That is C\. Go \d steps? (higher|lower)\.$/);
  assert.deepEqual(errors, []);
  return speech;
};

/** Taps the first rhythm in time, reading it from the page. */
const tapping: Part = async (browser, url) => {
  const { page, errors } = await open(browser, `${url}#/lesson/tap-first`);
  await page.click('.actions .primary');
  const heads = { half: GLYPHS.noteheadHalf.d };
  const message = await page.evaluate(async (glyphs) => {
    const pad = document.querySelector('.tap-pad') as HTMLElement;
    const lamp = document.querySelector('.metronome') as HTMLElement;
    const tap = (): boolean => pad.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    let beat = 0;
    const onsets = new Set<number>();
    for (const g of document.querySelectorAll('[data-event]')) {
      onsets.add(beat);
      beat += g.innerHTML.includes(glyphs.half) ? 2 : 1;
    }
    // Follows the lamps like a player would, whatever speed the sound card runs at.
    let now = -1;
    let before = -1;
    tap();
    for (let guard = 0; guard < 4000 && !pad.hidden && pad.textContent === 'Tap'; guard++) {
      const on = lamp.classList.contains('counting') ? -1 : [...lamp.children].findIndex((l) => l.classList.contains('on'));
      if (on !== before && on >= 0 && onsets.has(++now)) tap();
      before = on;
      await new Promise((done) => setTimeout(done, 5));
    }
    return (document.querySelector('.speech') as HTMLElement).innerText;
  }, heads);
  assert.match(message, /on time/);
  assert.deepEqual(errors, []);
  return message;
};

/** Every page opens without errors and fits its window, from phone to desktop, in both themes. */
const pages: Part = async (browser, url) => {
  const { page, errors } = await open(browser, url);
  const routes = [
    '',
    'practice',
    'songs',
    'signs',
    'signs/coda',
    'progress',
    'settings',
    'daily',
    'song/elise-write',
    'set/grand-place-ledger-none',
    'set/alto-read-staff-some',
    'lesson/nonsense',
    'nowhere',
    'song/unknown',
    'set/x-y-z-w',
    '%E0%A4%A',
  ];
  for (const width of [340, 768, 1280]) {
    await page.setViewport({ width, height: 700 });
    for (const route of routes) {
      await page.goto('about:blank');
      await page.goto(`${url}?theme=${width === 768 ? 'dark' : 'light'}#/${route}`);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(wide <= 0, `${route} is ${wide}px too wide at ${width}`);
      assert.ok(await page.$('main'), route);
    }
  }
  await page.goto(`${url}#/signs`);
  await page.type('.search input', 'wait for nothing');
  assert.equal(await page.$$eval('.sign:not([hidden])', (x) => x.length), 0);
  await page.$eval('.search input', (el) => {
    (el as HTMLInputElement).value = 'gradually louder';
    el.dispatchEvent(new Event('input'));
  });
  assert.deepEqual(await page.$$eval('.sign:not([hidden]) .sign-name', (x) => x.map((e) => e.textContent)), ['Crescendo']);
  assert.deepEqual(errors, []);
  return `${routes.length} pages in 3 sizes`;
};

/** Settings, backup and the embedding element, on a page of another origin. */
const embedding: Part = async (browser, url) => {
  const { page, errors } = await open(browser, `${url}#/settings`);
  await page.evaluate(() => {
    const german = [...document.querySelectorAll<HTMLInputElement>('input[type=radio]')].find(
      (i) => i.value === 'german',
    ) as HTMLInputElement;
    german.click();
  });
  await page.goto(`${url}?x#/progress`);
  const labels = await page.$$eval('.note-label', (x) => x.map((e) => e.textContent));
  assert.ok(labels.includes('H') && !labels.includes('B'));

  const host = await serve({
    '/': `<!doctype html><body style="margin:0"><script src="${url}embed.js"></script><clef-ling start="lesson/first-three" theme="dark"></clef-ling>`,
  });
  await page.goto(host.url);
  await page.evaluate(() => {
    (window as never as { heard: unknown[] }).heard = [];
    document
      .querySelector('clef-ling')
      ?.addEventListener('clefling-complete', (e) => (window as never as { heard: unknown[] }).heard.push((e as CustomEvent).detail));
  });
  const frame = await (await page.waitForSelector('clef-ling >>> iframe'))?.contentFrame();
  assert.ok(frame, 'the element makes a frame');
  await frame.waitForSelector('.prompt');
  assert.equal(await frame.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await frame.evaluate(robot, { limit: 300 });
  await sleep(200);
  const heard = await page.evaluate(() => (window as never as { heard: { lesson: string }[] }).heard);
  assert.equal(heard[0]?.lesson, 'first-three');
  host.close();
  assert.deepEqual(errors, []);
  return 'names, frame, theme and result event';
};

/** After one visit, the site opens with its server gone. */
const offline: Part = async (browser) => {
  const site = await serve();
  const { page } = await open(browser, `${site.url}music/`);
  const ready = await page.evaluate(async () => {
    const wait = (ms: number) => new Promise<false>((done) => setTimeout(() => done(false), ms));
    const started = await Promise.race([navigator.serviceWorker.ready.then(() => true), wait(8000)]);
    await wait(300);
    return started;
  });
  assert.ok(ready, 'the service worker did not start');
  site.close();
  await assert.rejects(fetch(site.url));
  await page.goto('about:blank');
  await page.goto(`${site.url}music/?theme=dark#/signs/coda`);
  assert.equal(await page.$eval('.sign-detail h2', (el) => el.textContent), 'Coda');
  return 'opened without a server';
};

const PARTS: Record<string, Part> = {
  // One part per chapter: treble, bass, values ...
  ...Object.fromEntries(CHAPTERS.map((c) => [c.id, sweep(c)])),
  'by-hand': byHand,
  keyboard,
  tapping,
  pages,
  embedding,
  offline,
};

const chosen = process.argv.slice(2);
const queue = (chosen.length ? chosen : Object.keys(PARTS)).map((name) => {
  if (!PARTS[name]) throw new Error(`Unknown part ${name}. Known: ${Object.keys(PARTS).join(' ')}`);
  return name;
});
const site = await serve();
let failed = 0;
const worker = async (): Promise<void> => {
  // One browser per worker: a page in the background would have its timers slowed down.
  const browser = await launch();
  for (let name = queue.shift(); name; name = queue.shift()) {
    const start = performance.now();
    try {
      const note = await (PARTS[name] as Part)(browser, `${site.url}music/`);
      console.log(`ok    ${name} (${((performance.now() - start) / 1000).toFixed(1)} s): ${note}`);
    } catch (error) {
      failed++;
      console.log(`FAIL  ${name}: ${(error as Error).stack}`);
    }
  }
  await browser.close();
};
// Tapping is about time, so it gets the machine to itself.
if (queue.includes('tapping')) {
  const rest = queue.splice(0).filter((n) => n !== 'tapping');
  queue.push('tapping');
  await worker();
  queue.push(...rest);
}
if (queue.length) await Promise.all([worker(), worker()]);
site.close();
process.exit(failed ? 1 : 0);
