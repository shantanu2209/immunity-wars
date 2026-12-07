/**
 * THE STORE'S CAPTIONED PHONE SCREENSHOTS (ruled 7 December 2026; docs/LOOK_PLAN.md §47): six
 * pictures for each language of the listing, each a screen of the game in a phone's frame on the
 * kit's table, with a headline and one line under it.
 *
 *   pnpm art:shots:captioned   -> packages/android/store/captioned/en/ and .../hi/
 *
 * THE SCREENS ARE THE GAME'S OWN. The web build is made here, pointed at a relay this script starts
 * on this machine (so a room can be made without touching the live one), served here, and walked in
 * headless Chrome at a phone's size by pressing its own controls, in each language. It is the same
 * build the Android shell shows in its web view.
 *
 * THE WORDS ARE `packages/android/store/captions.json`, which says so of itself: Play asks that a
 * screenshot carry no price or promotional word, such as Free.
 *
 * NO SCROLLBAR. Chrome is started with its scrollbars hidden: the shots of 20 October had one down
 * their right edge, from the phone's own web view.
 *
 * EVERY PICTURE IS 1080 BY 1920, 9:16, as Play asks, and has no alpha.
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { listen } from '@immunity-wars/server';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..');
const STORE = join(REPO, 'packages', 'android', 'store');
const PUBLIC = join(REPO, 'packages', 'app', 'public');
const CHROME =
  process.env['CHROME_PATH'] ?? 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe';

/** A phone's screen in CSS pixels, at three device pixels to one: the S25's own density. */
const PHONE = { width: 360, height: 740, scale: 3 };
/** The kit's colours (packages/ui/src/kit/tokens.ts). */
const TABLE = '#0E2A30';
const TABLE_LIT = '#1A4850';
const CREAM = '#F4E8D2';
const QUIET = '#9FC0C2';

type Locale = 'en' | 'hi';
const LOCALES: readonly Locale[] = ['en', 'hi'];
const SLIDES = [
  '1-board',
  '2-together',
  '3-diseases',
  '4-learn',
  '5-languages',
  '6-offline',
] as const;
type Slide = (typeof SLIDES)[number];
type Caption = { head: string; sub: string };

function refuse(why: string): never {
  console.error(`CAPTIONED SCREENSHOTS: STOPPED: ${why}`);
  process.exit(1);
}
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

const captions = JSON.parse(readFileSync(join(STORE, 'captions.json'), 'utf8')) as Record<
  string,
  Record<string, Caption | undefined> | string
>;
const captionOf = (locale: Locale, slide: Slide): Caption => {
  const table = captions[locale];
  const c = typeof table === 'object' ? table[slide] : undefined;
  if (c === undefined) refuse(`captions.json has no ${locale} caption for ${slide}`);
  // No dash in player text, here as in the catalogue.
  if (/[\u2013\u2014]/.test(c.head + c.sub))
    refuse(`the ${locale} caption for ${slide} has a dash`);
  if (/\bfree\b/i.test(c.head + c.sub)) refuse(`the ${locale} caption for ${slide} says Free`);
  return c;
};

const catalogue = (locale: Locale): Record<string, string> =>
  JSON.parse(
    readFileSync(join(REPO, 'packages', 'content', 'src', 'i18n', locale, 'ui.json'), 'utf8'),
  ) as Record<string, string>;

// The scripts run in the page are constant code, and what they act on is handed to them as an
// argument, never pasted into the code. They are built with Function, not written as arrows,
// because tsx wraps a named arrow in a helper the page does not have, and this package has no
// DOM types to check page code against.
const keepSettings = new Function('key', 'value', 'localStorage.setItem(key, value);') as (
  key: string,
  value: string,
) => void;
const clickSelector = new Function(
  'selector',
  'const b = document.querySelector(selector); if (!b || b.disabled) return false; b.click(); return true;',
) as (selector: string) => boolean;
const clickLabel = new Function(
  'label',
  "const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === label && !x.disabled); if (!b) return false; b.click(); return true;",
) as (label: string) => boolean;

/** A page at a phone's size, in one language, with nothing kept from any page before it. */
async function phone(browser: Browser, url: string, locale: Locale): Promise<Page> {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({
    width: PHONE.width,
    height: PHONE.height,
    deviceScaleFactor: PHONE.scale,
  });
  const settings = JSON.stringify({ v: 1, textSize: '100', language: locale, sound: 'on' });
  await page.evaluateOnNewDocument(keepSettings, 'immunity-wars.settings', settings);
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForSelector('[data-title]', { timeout: 20_000 });
  await sleep(800);
  return page;
}

async function pressSel(page: Page, selector: string, wait = 10_000): Promise<void> {
  const from = Date.now();
  while (Date.now() - from < wait) {
    const ok = await page.evaluate(clickSelector, selector);
    if (ok) return void (await sleep(900));
    await sleep(250);
  }
  throw new Error(`nothing answers to ${selector}`);
}

async function pressLabel(page: Page, label: string, wait = 15_000): Promise<void> {
  const from = Date.now();
  while (Date.now() - from < wait) {
    const ok = await page.evaluate(clickLabel, label);
    if (ok) return void (await sleep(1200));
    await sleep(250);
  }
  throw new Error(`no button says ${label}`);
}

async function typeInto(page: Page, selector: string, text: string): Promise<void> {
  await page.waitForSelector(selector, { timeout: 10_000 });
  await page.click(selector, { count: 3 });
  await page.type(selector, text);
}

const shot = async (page: Page): Promise<Buffer> => {
  await sleep(1200);
  return Buffer.from(await page.screenshot({ type: 'png' }));
};

/** The six screens of the game, in one language. */
async function screens(
  browser: Browser,
  url: string,
  locale: Locale,
): Promise<Record<'title' | 'lesson' | 'board' | 'library' | 'lobby' | 'settings', Buffer>> {
  const t = catalogue(locale);
  const say = (key: string): string => {
    const v = t[key];
    if (v === undefined) refuse(`the ${locale} catalogue has no ${key}`);
    return v;
  };

  let page = await phone(browser, url, locale);
  const title = await shot(page);

  await pressSel(page, '[data-title="learn"]');
  await pressSel(page, '[data-chapter-state="open"]');
  await sleep(3500);
  const lesson = await shot(page);

  page = await phone(browser, url, locale);
  await pressSel(page, '[data-title="new"]');
  await pressSel(page, '[data-new-game="training"]');
  await pressLabel(page, say('play.beginCommand'));
  await pressSel(page, '[data-tab="pieces"]');
  await pressSel(page, '[data-piece="cell:macrophage"]');
  const board = await shot(page);

  page = await phone(browser, url, locale);
  await pressSel(page, '[data-title="help"]');
  await pressSel(page, '[data-help-library]');
  await page.waitForSelector('[data-library-section="bacteria"]', { timeout: 10_000 });
  await page.evaluate(
    `document.querySelector('[data-library-section="bacteria"]').scrollIntoView({ block: 'start' })`,
  );
  const library = await shot(page);

  // Settings: the language, and the counts of play switched off until a player says yes. Not
  // About, whose foot says a build made here is a build for testing.
  page = await phone(browser, url, locale);
  await pressSel(page, '[data-title="settings"]');
  await page.waitForSelector('[data-screen="settings"]', { timeout: 10_000 });
  const settings = await shot(page);

  // A room, made on the relay on this machine: the captain here, a friend on a second page.
  page = await phone(browser, url, locale);
  await pressSel(page, '[data-title="together"]');
  await typeInto(page, '[data-together="name"]', 'Asha');
  await pressSel(page, '[data-together="create"]');
  await page.waitForSelector('[data-lobby="code"]', { timeout: 15_000 });
  const code = (await page.evaluate(
    `document.querySelector('[data-lobby="code"]').innerText.trim()`,
  )) as string;
  const friend = await phone(browser, url, locale);
  await pressSel(friend, '[data-title="together"]');
  await typeInto(friend, '[data-together="name"]', 'Ravi');
  await typeInto(friend, '[data-together="code"]', code);
  await pressSel(friend, '[data-together="join"]');
  await friend.waitForSelector('[data-screen="lobby"]', { timeout: 15_000 });
  await pressSel(page, '[data-seat-state="free"]');
  await pressSel(friend, '[data-seat-state="free"]');
  await pressSel(friend, '[data-seat-state="free"]');
  await sleep(1500);
  const lobby = await shot(page);

  return { title, lesson, board, library, lobby, settings };
}

const dataUrl = (bytes: Buffer, type: string): string =>
  `data:${type};base64,${bytes.toString('base64')}`;
const file = (path: string, type: string): string => dataUrl(readFileSync(path), type);
const nunito = file(join(PUBLIC, 'fonts', 'nunito-latin-var.woff2'), 'font/woff2');
const devanagari = file(join(PUBLIC, 'fonts', 'noto-sans-devanagari-var.woff2'), 'font/woff2');
const CELLS = ['macrophage', 'neutrophil', 'bcell', 'tcell', 'helper', 'nk', 'eosinophil'].map(
  (c) => file(join(PUBLIC, 'art', 'clay', 'card', `${c}@2x.webp`), 'image/webp'),
);

/** One slide as a page: the caption above, and one phone (or two) below it. */
function slideHtml(locale: Locale, caption: Caption, phones: Buffer[], cells: boolean): string {
  const frames = phones
    .map(
      (p, i) =>
        `<div class="frame${phones.length > 1 ? ` two t${String(i)}` : ''}"><img src="${dataUrl(p, 'image/png')}" alt=""></div>`,
    )
    .join('');
  const strip = cells
    ? `<div class="cells">${CELLS.map((c) => `<img src="${c}" alt="">`).join('')}</div>`
    : '';
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><style>
@font-face { font-family: Nunito; src: url(${nunito}) format('woff2'); font-weight: 200 1000; }
@font-face { font-family: 'Noto Sans Devanagari'; src: url(${devanagari}) format('woff2'); font-weight: 100 900; }
html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; }
body { background: radial-gradient(ellipse 75% 55% at 50% 62%, ${TABLE_LIT}, ${TABLE} 72%);
  font-family: Nunito, 'Noto Sans Devanagari', sans-serif; display: flex; flex-direction: column;
  align-items: center; box-sizing: border-box; padding-top: 96px; }
h1 { margin: 0 60px; color: ${CREAM}; font-weight: 900; font-size: ${locale === 'en' ? 84 : 76}px;
  line-height: 1.12; text-align: center; text-wrap: balance; ${locale === 'en' ? 'text-transform: uppercase;' : ''}
  text-shadow: 0 5px 0 rgba(0,0,0,.35); }
p { margin: 22px 60px 0; color: ${QUIET}; font-weight: 700; font-size: 44px; line-height: 1.25;
  text-align: center; text-wrap: balance; }
.cells { display: flex; gap: 6px; margin-top: 26px; }
.cells img { width: 104px; height: 104px; object-fit: contain; }
.phones { position: relative; flex: 1; width: 100%; display: flex; justify-content: center;
  align-items: flex-start; margin-top: ${cells ? 30 : 56}px; }
.frame { background: #061316; border-radius: 76px; padding: 22px;
  box-shadow: 0 30px 60px rgba(0,0,0,.45), inset 0 0 0 3px #27464c; }
.frame img { display: block; width: ${cells ? 580 : 650}px; border-radius: 56px; }
.frame.two { position: absolute; top: 20px; }
.frame.two img { width: 440px; border-radius: 44px; }
.frame.t0 { left: 70px; transform: rotate(-4deg); }
.frame.t1 { right: 70px; top: 70px; transform: rotate(4deg); }
</style></head><body>
<h1>${caption.head}</h1><p>${caption.sub}</p>${strip}
<div class="phones">${frames}</div>
</body></html>`;
}

async function draw(browser: Browser, html: string, out: string): Promise<void> {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate('document.fonts.ready.then(() => true)');
  const fonts = (await page.evaluate(
    "[...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/[\"']/g, ''))",
  )) as string[];
  if (!fonts.includes('Nunito')) refuse(`Nunito did not load for ${out}`);
  if (html.includes('lang="hi"') && !fonts.includes('Noto Sans Devanagari'))
    refuse(`the Devanagari face did not load for ${out}`);
  const words = (await page.evaluate(
    `(() => { const h = document.querySelector('h1').getBoundingClientRect(); const p = document.querySelector('p').getBoundingClientRect(); return { h: h.height, p: p.height }; })()`,
  )) as { h: number; p: number };
  // A headline of more than two lines or a line of more than two would push the phone off the foot.
  if (words.h > 210 || words.p > 120) refuse(`${out}: the caption runs to too many lines`);
  const png = await page.screenshot({ type: 'png' });
  await page.close();
  await sharp(png).removeAlpha().png({ compressionLevel: 9 }).toFile(out);
}

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

const relay = await listen({ port: 0 });
const built = mkdtempSync(join(tmpdir(), 'iw-captioned-'));
const site = createServer((req, res) => {
  let path = (req.url ?? '/').split('?')[0] ?? '/';
  if (path === '/') path = '/index.html';
  const f = join(built, path);
  if (!f.startsWith(built) || !existsSync(f) || !statSync(f).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
});
let browser: Browser | null = null;
const written: string[] = [];
try {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    VITE_RELAY_URL: `ws://127.0.0.1:${String(relay.port)}`,
  };
  delete env['VITE_COUNT_URL'];
  delete env['VITE_APP_VERSION'];
  execSync(`pnpm exec vite build --logLevel error --emptyOutDir --outDir "${built}"`, {
    cwd: join(REPO, 'packages', 'app'),
    stdio: 'pipe',
    env,
  });
  await new Promise<void>((r) => site.listen(0, '127.0.0.1', () => r()));
  const url = `http://127.0.0.1:${String((site.address() as AddressInfo).port)}/`;
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--hide-scrollbars'],
  });
  const all = {} as Record<Locale, Awaited<ReturnType<typeof screens>>>;
  for (const locale of LOCALES) all[locale] = await screens(browser, url, locale);
  for (const locale of LOCALES) {
    const dir = join(STORE, 'captioned', locale);
    mkdirSync(dir, { recursive: true });
    const s = all[locale];
    const phonesOf: Record<Slide, Buffer[]> = {
      '1-board': [s.board],
      '2-together': [s.lobby],
      '3-diseases': [s.library],
      '4-learn': [s.lesson],
      '5-languages': [all.en.title, all.hi.title],
      '6-offline': [s.settings],
    };
    for (const slide of SLIDES) {
      const out = join(dir, `${slide}.png`);
      await draw(
        browser,
        slideHtml(locale, captionOf(locale, slide), phonesOf[slide], slide === '3-diseases'),
        out,
      );
      written.push(`${locale}/${slide}.png`);
    }
  }
} catch (e) {
  refuse(e instanceof Error ? e.message : String(e));
} finally {
  await browser?.close();
  site.close();
  await relay.close();
  rmSync(built, { recursive: true, force: true });
}
console.log(
  `CAPTIONED SCREENSHOTS: ${String(written.length)} written, 1080 by 1920:\n  ${written.join('\n  ')}`,
);
