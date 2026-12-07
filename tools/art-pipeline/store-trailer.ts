/**
 * THE STORE'S TRAILER (ruled 7 December 2026; docs/LOOK_PLAN.md §47): about twenty seconds of the
 * game being played, for YouTube and the Google Play listing. No sound.
 *
 *   BLENDER=<blender.exe> pnpm art:trailer   -> out/trailer/trailer.mp4 (not committed)
 *
 * THE PICTURES ARE THE GAME'S OWN. The web build is made here, pointed at a relay this script starts
 * on this machine, served here, and played in headless Chrome at a phone's size by pressing its own
 * controls, while Chrome's screencast records what it draws. Each recording is set in a phone's frame
 * on the kit's table, with a caption beside it, at 1920 by 1080 and 30 frames a second.
 *
 * THE WORDS ARE THE CAPTIONED SCREENSHOTS' (`packages/android/store/captions.json`), so the
 * trailer says nothing the screenshots do not. Five shots, each with one caption:
 *
 *   1-board      a new game on Easy: the cards, the board, the Monocyte moved, the turn's spread
 *   3-diseases   the disease library, scrolled through its kinds
 *   2-together   a room, its seats taken by a captain and a friend on a second page
 *   5-languages  Settings, the language switched to Hindi
 *   6-offline    the end card: the title's picture and the game's name
 *
 * BLENDER ENCODES IT. There is no ffmpeg here: Blender's sequencer turns the frames into an H.264
 * MP4 (`trailer/encode.py`). Its path is given in BLENDER, never written here.
 *
 * Not held by a standing check: it needs a browser and Blender, as `pnpm art:shots` needs a phone.
 */
import { execFileSync, execSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
} from 'node:fs';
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
const OUT = join(REPO, 'out', 'trailer');
const CHROME =
  process.env['CHROME_PATH'] ?? 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe';
const BLENDER = process.env['BLENDER'];

/** A phone's screen in CSS pixels, at three device pixels to one: the S25's own density. */
const PHONE = { width: 360, height: 740, scale: 3 };
const VIDEO = { width: 1920, height: 1080, fps: 30 };
/** The kit's colours (packages/ui/src/kit/tokens.ts). */
const TABLE = '#0E2A30';
const TABLE_LIT = '#1A4850';
const CREAM = '#F4E8D2';
const QUIET = '#9FC0C2';

type Caption = { head: string; sub: string };
type Frame = { t: number; jpg: Buffer };
/** One shot: what was recorded, and how long of it the trailer shows. */
type Shot = { caption: string; frames: Frame[]; seconds: number };

function refuse(why: string): never {
  console.error(`TRAILER: STOPPED: ${why}`);
  process.exit(1);
}
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

if (BLENDER === undefined || !existsSync(BLENDER))
  refuse('set BLENDER to the path of blender.exe: it encodes the video');

const captions = JSON.parse(readFileSync(join(STORE, 'captions.json'), 'utf8')) as Record<
  string,
  Record<string, Caption | undefined> | string
>;
const captionOf = (slide: string): Caption => {
  const table = captions['en'];
  const c = typeof table === 'object' ? table[slide] : undefined;
  if (c === undefined) refuse(`captions.json has no en caption for ${slide}`);
  if (/[\u2013\u2014]/.test(c.head + c.sub)) refuse(`the caption for ${slide} has a dash`);
  if (/\bfree\b/i.test(c.head + c.sub)) refuse(`the caption for ${slide} says Free`);
  return c;
};
const ui = JSON.parse(
  readFileSync(join(REPO, 'packages', 'content', 'src', 'i18n', 'en', 'ui.json'), 'utf8'),
) as Record<string, string>;
const say = (key: string): string => {
  const v = ui[key];
  if (v === undefined) refuse(`the catalogue has no ${key}`);
  return v;
};

// The scripts run in the page are constant code, and what they act on is handed to them as an
// argument, never pasted into the code (as in store-captioned.ts).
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
/** Scrolls the library through its kinds, one every `every` ms, smoothly. */
const scrollKinds = new Function(
  'every',
  "const s = [...document.querySelectorAll('[data-library-section]')]; s.forEach((e, i) => setTimeout(() => e.scrollIntoView({ behavior: 'smooth', block: 'start' }), i * every)); return s.length;",
) as (every: number) => number;

async function phone(browser: Browser, url: string): Promise<Page> {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({
    width: PHONE.width,
    height: PHONE.height,
    deviceScaleFactor: PHONE.scale,
  });
  const settings = JSON.stringify({ v: 1, textSize: '100', language: 'en', sound: 'on' });
  await page.evaluateOnNewDocument(keepSettings, 'immunity-wars.settings', settings);
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForSelector('[data-title]', { timeout: 20_000 });
  await sleep(800);
  return page;
}

/** Presses a control, waiting up to ten seconds for it, then waits `after` ms. */
async function press(page: Page, selector: string, after: number): Promise<void> {
  const from = Date.now();
  while (!(await page.evaluate(clickSelector, selector))) {
    if (Date.now() - from > 10_000) throw new Error(`nothing answers to ${selector}`);
    await sleep(100);
  }
  await sleep(after);
}
async function pressLabel(page: Page, label: string, after: number): Promise<void> {
  const from = Date.now();
  while (!(await page.evaluate(clickLabel, label))) {
    if (Date.now() - from > 15_000) throw new Error(`no button says ${label}`);
    await sleep(100);
  }
  await sleep(after);
}

/** Records what the page draws, from now until stop(). */
async function record(page: Page): Promise<{ stop: () => Promise<Frame[]> }> {
  const cdp = await page.createCDPSession();
  const frames: Frame[] = [];
  cdp.on('Page.screencastFrame', (e) => {
    frames.push({
      t: e.metadata.timestamp ?? Date.now() / 1000,
      jpg: Buffer.from(e.data, 'base64'),
    });
    void cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => undefined);
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: PHONE.width * PHONE.scale,
    maxHeight: PHONE.height * PHONE.scale,
    everyNthFrame: 1,
  });
  // A frame that does not change is not sent: a nudge makes sure the first one is.
  await page.evaluate('window.scrollBy(0, 0)');
  return {
    stop: async () => {
      await sleep(150);
      await cdp.send('Page.stopScreencast');
      await cdp.detach();
      if (frames.length === 0) throw new Error('the screencast sent no frame');
      return frames;
    },
  };
}

async function shots(browser: Browser, url: string): Promise<Shot[]> {
  const out: Shot[] = [];

  // 1. A new game on Easy: its first cards, the board, the Monocyte moved, the turn's spread.
  let page = await phone(browser, url);
  await press(page, '[data-title="new"]', 300);
  await press(page, '[data-new-game="training"]', 1200);
  let rec = await record(page);
  await sleep(1300);
  await pressLabel(page, say('play.beginCommand'), 900);
  await press(page, '[data-tab="pieces"]', 700);
  await press(page, '[data-piece="cell:macrophage"]', 900);
  await press(page, '[data-board-moves] [data-board-move]', 1100);
  await pressLabel(page, say('play.endCommand'), 5200);
  out.push({ caption: '1-board', frames: await rec.stop(), seconds: 10 });

  // 2. The disease library, through its kinds.
  page = await phone(browser, url);
  await press(page, '[data-title="help"]', 600);
  await press(page, '[data-help-library]', 0);
  await page.waitForSelector('[data-library-section]', { timeout: 10_000 });
  await sleep(800);
  rec = await record(page);
  await sleep(400);
  const kinds = await page.evaluate(scrollKinds, 380);
  if (kinds < 5) throw new Error(`the library has ${String(kinds)} kinds`);
  await sleep(3200);
  out.push({ caption: '3-diseases', frames: await rec.stop(), seconds: 3.2 });

  // 3. A room on the relay on this machine: the captain here, a friend on a second page.
  page = await phone(browser, url);
  await press(page, '[data-title="together"]', 400);
  await page.click('[data-together="name"]', { count: 3 });
  await page.type('[data-together="name"]', 'Asha');
  await press(page, '[data-together="create"]', 0);
  await page.waitForSelector('[data-lobby="code"]', { timeout: 15_000 });
  const code = (await page.evaluate(
    `document.querySelector('[data-lobby="code"]').innerText.trim()`,
  )) as string;
  const friend = await phone(browser, url);
  await press(friend, '[data-title="together"]', 400);
  await friend.click('[data-together="name"]', { count: 3 });
  await friend.type('[data-together="name"]', 'Ravi');
  await friend.click('[data-together="code"]', { count: 3 });
  await friend.type('[data-together="code"]', code);
  await press(friend, '[data-together="join"]', 0);
  await friend.waitForSelector('[data-screen="lobby"]', { timeout: 15_000 });
  await sleep(1000);
  rec = await record(page);
  await sleep(500);
  await press(page, '[data-seat-state="free"]', 800);
  await press(friend, '[data-seat-state="free"]', 800);
  await press(friend, '[data-seat-state="free"]', 900);
  out.push({ caption: '2-together', frames: await rec.stop(), seconds: 3.2 });

  // 4. Settings, the language switched to Hindi.
  page = await phone(browser, url);
  await press(page, '[data-title="settings"]', 0);
  await page.waitForSelector('[data-screen="settings"]', { timeout: 10_000 });
  await sleep(800);
  rec = await record(page);
  await sleep(1000);
  await press(page, '[data-settings-option="hi"]', 2100);
  out.push({ caption: '5-languages', frames: await rec.stop(), seconds: 3 });

  return out;
}

const dataUrl = (bytes: Buffer, type: string): string =>
  `data:${type};base64,${bytes.toString('base64')}`;
const file = (path: string, type: string): string => dataUrl(readFileSync(path), type);
const nunito = file(join(PUBLIC, 'fonts', 'nunito-latin-var.woff2'), 'font/woff2');
const devanagari = file(join(PUBLIC, 'fonts', 'noto-sans-devanagari-var.woff2'), 'font/woff2');
const hero = file(join(PUBLIC, 'art', 'clay', 'scene', 'title@3x.webp'), 'image/webp');

const STYLE = `
@font-face { font-family: Nunito; src: url(${nunito}) format('woff2'); font-weight: 200 1000; }
@font-face { font-family: 'Noto Sans Devanagari'; src: url(${devanagari}) format('woff2'); font-weight: 100 900; }
html, body { margin: 0; width: ${String(VIDEO.width)}px; height: ${String(VIDEO.height)}px; overflow: hidden; }
body { background: radial-gradient(ellipse 70% 80% at 62% 55%, ${TABLE_LIT}, ${TABLE} 75%);
  font-family: Nunito, 'Noto Sans Devanagari', sans-serif; }
h1 { margin: 0; color: ${CREAM}; font-weight: 900; font-size: 92px; line-height: 1.08;
  text-transform: uppercase; text-shadow: 0 5px 0 rgba(0,0,0,.35); text-wrap: balance; }
p { margin: 26px 0 0; color: ${QUIET}; font-weight: 700; font-size: 46px; line-height: 1.25; text-wrap: balance; }
.name { position: absolute; left: 120px; bottom: 80px; color: ${QUIET}; font-weight: 800; font-size: 34px; }`;

/** A shot's slide: the caption on the left, and an empty phone's frame on the right. */
function slideHtml(caption: Caption, name: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${STYLE}
.words { position: absolute; left: 120px; top: 0; bottom: 0; width: 900px; display: flex;
  flex-direction: column; justify-content: center; }
.frame { position: absolute; right: 230px; top: 36px; background: #061316; border-radius: 64px;
  padding: 18px; box-shadow: 0 30px 60px rgba(0,0,0,.45), inset 0 0 0 3px #27464c; }
.screen { width: ${String(Math.round((972 * PHONE.width) / PHONE.height))}px; height: 972px;
  border-radius: 48px; background: ${TABLE}; }
</style></head><body>
<div class="words"><h1>${caption.head}</h1><p>${caption.sub}</p></div>
<div class="frame"><div class="screen"></div></div>
<div class="name">${name}</div>
</body></html>`;
}

/** The end card: the title's picture, the game's name, and the last caption. */
function endHtml(caption: Caption, name: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${STYLE}
body { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
img { height: 430px; }
.title { margin: 10px 0 28px; color: ${CREAM}; font-weight: 900; font-size: 84px; text-shadow: 0 5px 0 rgba(0,0,0,.35); }
h1 { font-size: 64px; } p { font-size: 40px; margin-top: 14px; }
</style></head><body>
<img src="${hero}" alt=""><div class="title">${name}</div><h1>${caption.head}</h1><p>${caption.sub}</p>
</body></html>`;
}

type Rect = { left: number; top: number; width: number; height: number; radius: number };

async function draw(browser: Browser, html: string): Promise<{ png: Buffer; screen: Rect | null }> {
  const page = await browser.newPage();
  await page.setViewport({ width: VIDEO.width, height: VIDEO.height, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate('document.fonts.ready.then(() => true)');
  const fonts = (await page.evaluate(
    "[...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/[\"']/g, ''))",
  )) as string[];
  if (!fonts.includes('Nunito')) refuse('Nunito did not load');
  const screen = (await page.evaluate(
    `(() => { const s = document.querySelector('.screen'); if (!s) return null; const r = s.getBoundingClientRect(); return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height), radius: parseFloat(getComputedStyle(s).borderTopLeftRadius) }; })()`,
  )) as Rect | null;
  const h1 = (await page.evaluate(
    `document.querySelector('h1').getBoundingClientRect().height`,
  )) as number;
  if (h1 > 320) refuse('a caption runs to more than three lines');
  const png = Buffer.from(await page.screenshot({ type: 'png' }));
  await page.close();
  return { png: await sharp(png).removeAlpha().png().toBuffer(), screen };
}

/** The frame showing at time `t`: the last one drawn at or before it. */
function at(frames: Frame[], t: number): number {
  let i = 0;
  while (i + 1 < frames.length && (frames[i + 1]?.t ?? Infinity) <= t) i += 1;
  return i;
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
const built = mkdtempSync(join(tmpdir(), 'iw-trailer-'));
const frameDir = mkdtempSync(join(tmpdir(), 'iw-trailer-frames-'));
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

  const name = say('title.name');
  const recorded = await shots(browser, url);
  let n = 0;
  const emit = async (bytes: Buffer): Promise<string> => {
    n += 1;
    const path = join(frameDir, `f${String(n).padStart(5, '0')}.jpg`);
    await sharp(bytes).jpeg({ quality: 94, chromaSubsampling: '4:4:4' }).toFile(path);
    return path;
  };
  for (const shot of recorded) {
    const { png: slide, screen } = await draw(browser, slideHtml(captionOf(shot.caption), name));
    if (screen === null) refuse('the slide has no screen');
    const mask = Buffer.from(
      `<svg width="${String(screen.width)}" height="${String(screen.height)}"><rect width="100%" height="100%" rx="${String(screen.radius)}" ry="${String(screen.radius)}"/></svg>`,
    );
    const t0 = shot.frames[0]?.t ?? 0;
    const count = Math.round(shot.seconds * VIDEO.fps);
    let last = -1;
    let lastPath = '';
    for (let k = 0; k < count; k += 1) {
      const i = at(shot.frames, t0 + k / VIDEO.fps);
      if (i === last) {
        n += 1;
        const path = join(frameDir, `f${String(n).padStart(5, '0')}.jpg`);
        copyFileSync(lastPath, path);
        continue;
      }
      const src = shot.frames[i];
      if (src === undefined) refuse('a shot lost a frame');
      const screenPng = await sharp(src.jpg)
        .resize(screen.width, screen.height, { fit: 'fill' })
        .composite([{ input: mask, blend: 'dest-in' }])
        .png()
        .toBuffer();
      lastPath = await emit(
        await sharp(slide)
          .composite([{ input: screenPng, left: screen.left, top: screen.top }])
          .png()
          .toBuffer(),
      );
      last = i;
    }
    console.log(
      `${shot.caption}: ${String(shot.frames.length)} frames recorded, ${String(count)} in the trailer`,
    );
  }
  const end = await draw(browser, endHtml(captionOf('6-offline'), name));
  const endPath = await emit(end.png);
  for (let k = 1; k < 3 * VIDEO.fps; k += 1) {
    n += 1;
    copyFileSync(endPath, join(frameDir, `f${String(n).padStart(5, '0')}.jpg`));
  }
  console.log(`6-offline: the end card, ${String(3 * VIDEO.fps)} frames`);
  await browser.close();
  browser = null;

  mkdirSync(OUT, { recursive: true });
  const movie = join(OUT, 'trailer.mp4');
  rmSync(movie, { force: true });
  execFileSync(
    BLENDER,
    [
      '-b',
      '--factory-startup',
      '-P',
      join(HERE, 'trailer', 'encode.py'),
      '--',
      frameDir,
      movie,
      String(VIDEO.fps),
    ],
    { stdio: 'pipe' },
  );
  // Blender may name the file by its frame range; whatever it wrote is the trailer.
  const made = readdirSync(OUT).filter((f) => f.endsWith('.mp4') && f !== 'trailer.mp4');
  if (!existsSync(movie) && made[0] !== undefined) renameSync(join(OUT, made[0]), movie);
  if (!existsSync(movie)) refuse('Blender wrote no video');
  console.log(
    `TRAILER: ${String(n)} frames, ${(n / VIDEO.fps).toFixed(1)} s, ${String(VIDEO.width)} by ${String(VIDEO.height)}: ${movie} (${(statSync(movie).size / 1e6).toFixed(1)} MB)`,
  );
} catch (e) {
  refuse(e instanceof Error ? e.message : String(e));
} finally {
  await browser?.close();
  site.close();
  await relay.close();
  rmSync(built, { recursive: true, force: true });
  rmSync(frameDir, { recursive: true, force: true });
}
