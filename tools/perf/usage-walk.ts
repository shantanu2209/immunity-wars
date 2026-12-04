/**
 * THE COUNTS OF PLAY, WALKED END TO END (docs/LOOK_PLAN.md §43).
 *
 *   pnpm usage:walk            (and `pnpm usage:walk --game`, which also plays a game to its end)
 *
 * The device's tally and the server's totals are each held by their own tests. Neither test has a
 * browser in it, and the one thing between them is a browser's: a request from one origin to
 * another, which the browser may refuse to send, or refuse to show the answer of. So this builds the
 * app pointed at a relay it starts itself, opens it in headless Chrome on a phone-sized screen, and
 * reads BOTH ENDS: what the page sent, from Chrome's own record of its requests, and what the
 * relay's totals then hold.
 *
 * WHAT IT REQUIRES:
 *  - a phone that has never played is NOT asked, and sends nothing;
 *  - a phone with the lesson's first chapter done is asked, on the title, by a dialog with a name;
 *  - YES is counted: the relay's totals gain one yes and one first chapter, and nothing else;
 *  - every request that carried a count carried ONLY a count: a body that is one key from the
 *    protocol's list, no cookie, no referrer;
 *  - the question is not asked a second time, and Settings shows the switch on;
 *  - the Settings switch ASKS FIRST: pressing On opens the question and turns nothing on, and
 *    only a yes there does; off and on again does not count the phone a second time;
 *  - NO sends nothing, then or afterwards, and so does going back from the question;
 *  - Settings, with its new row, is still one screen on a phone;
 *  - no error was thrown on the page.
 *
 * A FINISHED GAME, with `--game`: a phone that has said yes plays a game on Easy without making a
 * move until it ends, which is within fifteen turns, and the relay must then hold that game by how
 * it was played, its difficulty and the end the Result shows, and its band, and nothing more. What
 * is tallied for a game is held by the device's own test; what this holds is the shell's one line
 * that hands a finished game over, which no test without a browser reaches. Behind a flag because
 * it takes minutes where the rest takes seconds.
 *
 * A walk that could not run refuses: it never passes by default.
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { decodeUsage } from '@immunity-wars/protocol';
import { listen, type Relay } from '@immunity-wars/server';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';

const CHROME =
  process.env['CHROME_PATH'] ?? 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe';
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** His Chrome tab on the S25: the shorter of the two heights the screens are held to. */
const PHONE = { width: 360, height: 641, deviceScaleFactor: 2 };

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

class Refusal extends Error {}
function refuse(reason: string): never {
  throw new Refusal(reason);
}
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Every file of a build, by the path it is served at (as `guide-walk.ts` serves its build). */
function filesOf(dir: string): Map<string, string> {
  const files = new Map<string, string>();
  for (const rel of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
    const file = join(dir, rel);
    if (statSync(file).isFile()) files.set(`/${rel.split(sep).join('/')}`, file);
  }
  return files;
}

/** One request the page made to the count's address, as Chrome recorded it. */
interface Sent {
  method: string;
  body: string;
  headers: Record<string, string>;
}

/** The stored lesson place of a phone that has done `done` chapters, set before the app starts. */
const LESSON_DONE = (done: number): string =>
  `try { localStorage.setItem('immunity-wars.lesson', JSON.stringify({ v: 1, done: ${String(done)} })); } catch (e) {}`;

/** A phone whose player has said yes and been counted, with nothing waiting. */
const SAID_YES = `try { localStorage.setItem('immunity-wars.usage', JSON.stringify({ v: 1, choice: 'yes', joined: true, chapters: 0, finished: 0, pending: {} })); } catch (e) {}`;
/**
 * Presses the button that says `label`; false when there is none to press.
 *
 * The label is handed to the page as an ARGUMENT, here and in `click`, never written into the code
 * the page runs: a value spliced into code is code, whatever it was meant to be.
 */
const press = (page: Page, label: string): Promise<boolean> =>
  page.evaluate((l: string) => {
    const b = [...document.querySelectorAll('button')].find(
      (x) => (x.textContent || '').trim() === l && !x.disabled,
    );
    if (!b) return false;
    b.click();
    return true;
  }, label);
/** The Result's verdict, `win` or `loss`; an empty string while the game is still being played. */
const VERDICT = `(() => { const v = document.querySelector('[data-result-verdict]'); return v ? v.getAttribute('data-result-verdict') ?? '' : ''; })()`;
/** Moves a playing spread on by a tap; false when none is playing. */
const TAP_ON = `(() => { const el = document.querySelector('[data-tap-advance]'); if (!el) return false; el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return true; })()`;

const ASKED = `document.querySelector('[data-usage-ask]') !== null`;
const ON_TITLE = `document.querySelector('[data-title-screen]') !== null`;
const STORED = `(() => { try { return JSON.parse(localStorage.getItem('immunity-wars.usage') ?? 'null'); } catch (e) { return 'unreadable'; } })()`;
/** Presses what answers to `sel`; false when nothing does. */
const click = (page: Page, sel: string): Promise<boolean> =>
  page.evaluate((q: string) => {
    const el = document.querySelector<HTMLElement>(q);
    if (!el) return false;
    el.click();
    return true;
  }, sel);
/** The Settings switch's option in force: `on`, `off`, or an empty string when the row is not there. */
const SWITCH = `(() => {
  const row = document.querySelector('[data-settings-row="usage"]');
  const pressed = row ? row.querySelector('[aria-pressed="true"]') : null;
  return pressed ? pressed.getAttribute('data-settings-option') ?? '' : '';
})()`;

async function until(page: Page, what: string, expr: string, ms = 8000): Promise<void> {
  const end = Date.now() + ms;
  for (;;) {
    if ((await page.evaluate(expr)) === true) return;
    if (Date.now() > end) refuse(`timed out waiting for: ${what}`);
    await wait(100);
  }
}

/** A phone: its own profile, its requests to the count's address recorded, its errors kept. */
async function phone(
  browser: Browser,
  url: string,
  countUrl: string,
  before: string | null,
): Promise<{ page: Page; sent: Sent[]; errors: string[]; close: () => Promise<void> }> {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const sent: Sent[] = [];
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e instanceof Error ? e.message : String(e)));
  page.on('request', (req) => {
    if (!req.url().startsWith(countUrl)) return;
    sent.push({ method: req.method(), body: req.postData() ?? '', headers: req.headers() });
  });
  await page.setViewport(PHONE);
  if (before !== null) await page.evaluateOnNewDocument(before);
  await page.goto(url, { waitUntil: 'load' });
  await until(page, 'the title', ON_TITLE);
  // The question is drawn with the title or not at all; a moment for anything that would be sent.
  await wait(400);
  return { page, sent, errors, close: () => context.close() };
}

const totalOf = (relay: Relay, key: string): number =>
  Object.values(relay.counts?.totals() ?? {}).reduce(
    (sum, week) => sum + ((week as Record<string, number | undefined>)[key] ?? 0),
    0,
  );
const everything = (relay: Relay): number =>
  Object.values(relay.counts?.totals() ?? {}).reduce(
    (sum, week) => sum + Object.values(week).reduce((a: number, n) => a + (n ?? 0), 0),
    0,
  );

async function untilTotal(relay: Relay, key: string, n: number, why: string): Promise<void> {
  const end = Date.now() + 8000;
  while (totalOf(relay, key) < n) {
    if (Date.now() > end) {
      refuse(
        `${why}: the relay holds ${String(totalOf(relay, key))} of ${key}, wanted ${String(n)}`,
      );
    }
    await wait(100);
  }
}

let temporary: string | null = null;
let server: Server | null = null;
let relay: Relay | null = null;
let browser: Browser | null = null;
const said: string[] = [];
const say = (line: string): void => {
  said.push(line);
  console.log(line);
};

try {
  relay = await listen({ port: 0, counts: {} });
  const countUrl = `http://127.0.0.1:${String(relay.port)}/count`;

  const dir = mkdtempSync(join(tmpdir(), 'iw-usage-'));
  temporary = dir;
  const env: NodeJS.ProcessEnv = { ...process.env, VITE_COUNT_URL: countUrl };
  delete env['VITE_RELAY_URL'];
  delete env['VITE_APP_VERSION'];
  execSync(`pnpm exec vite build --logLevel error --emptyOutDir --outDir "${dir}"`, {
    cwd: join(REPO, 'packages', 'app'),
    stdio: 'pipe',
    env,
  });
  if (!existsSync(join(dir, 'index.html'))) refuse(`the build made no index.html in ${dir}`);
  const files = filesOf(dir);
  server = createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0] ?? '/';
    const file = files.get(path === '/' ? '/index.html' : path);
    if (file === undefined) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  const s = server;
  await new Promise<void>((done) => s.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}/`;

  browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const errors: string[] = [];

  // 1. A PHONE THAT HAS NEVER PLAYED: not asked, and nothing sent. The other half of everything
  //    below: a walk in which every phone is asked would pass every "is asked" line.
  {
    const p = await phone(browser, url, countUrl, null);
    if ((await p.page.evaluate(ASKED)) === true)
      refuse('A NEW PHONE WAS ASKED, on its first screen');
    await click(p.page, '[data-title="settings"]');
    await until(p.page, 'Settings', `document.querySelector('[data-screen="settings"]') !== null`);
    const at = (await p.page.evaluate(SWITCH)) as string;
    if (at !== 'off') refuse(`a new phone's switch reads "${at}", not off`);
    const tall = (await p.page.evaluate('document.documentElement.scrollHeight')) as number;
    if (tall > PHONE.height) {
      refuse(
        `SETTINGS IS NO LONGER ONE SCREEN: ${String(tall)} px tall on a screen of ${String(PHONE.height)}`,
      );
    }
    // THE SWITCH ASKS FIRST. Pressing On turns nothing on: it opens the question, and a no there
    // leaves the switch off with nothing sent.
    await click(p.page, '[data-settings-row="usage"] [data-settings-option="on"]');
    await wait(300);
    if ((await p.page.evaluate(ASKED)) !== true) {
      refuse('THE SWITCH TURNED ON WITHOUT ASKING: pressing On did not open the question');
    }
    if ((await p.page.evaluate(SWITCH)) !== 'off') refuse('the switch read on before any answer');
    await click(p.page, '[data-usage-answer="no"]');
    await until(p.page, 'the question to go', `!(${ASKED})`);
    if ((await p.page.evaluate(SWITCH)) !== 'off') refuse('a no at the switch left it on');
    await wait(600);
    if (p.sent.length > 0) refuse(`A NEW PHONE SENT A COUNT: ${p.sent[0]?.body ?? ''}`);
    errors.push(...p.errors);
    await p.close();
    say(
      `a new phone: not asked; its switch is off, and pressing On asks first; Settings is ${String(tall)} px on a ${String(PHONE.height)} px screen; nothing sent`,
    );
  }
  if (everything(relay) !== 0) refuse('the relay counted something before anyone said yes');

  // 2. THE FIRST CHAPTER DONE, AND YES.
  {
    const p = await phone(browser, url, countUrl, LESSON_DONE(1));
    if ((await p.page.evaluate(ASKED)) !== true) {
      refuse('A PHONE WITH A CHAPTER DONE WAS NOT ASKED on the title');
    }
    const named = (await p.page.evaluate(
      `(() => { const d = document.querySelector('[data-usage-ask] [role="dialog"]'); return d ? d.getAttribute('aria-label') ?? '' : ''; })()`,
    )) as string;
    if (named === '') refuse('the question is not a dialog with a name');
    if (p.sent.length > 0) refuse(`A COUNT WAS SENT BEFORE THE ANSWER: ${p.sent[0]?.body ?? ''}`);
    await click(p.page, '[data-usage-answer="yes"]');
    await untilTotal(relay, 'optin', 1, 'A YES WAS NOT COUNTED');
    await untilTotal(
      relay,
      'lesson.chapter.1',
      1,
      'THE CHAPTER DONE BEFORE THE YES WAS NOT COUNTED',
    );
    await wait(500);
    if (everything(relay) !== 2) {
      refuse(`a yes with one chapter done counted ${String(everything(relay))} things, not 2`);
    }
    if ((await p.page.evaluate(ASKED)) === true) refuse('the question stayed up after its answer');

    // What the page sent, read from Chrome's own record: only counts, and nothing beside them.
    const posts = p.sent.filter((r) => r.method === 'POST');
    if (posts.length !== 2) refuse(`the page made ${String(posts.length)} requests for 2 counts`);
    for (const r of posts) {
      if (decodeUsage(r.body) === null) refuse(`A REQUEST CARRIED MORE THAN A COUNT: ${r.body}`);
      // Chrome's record lists `referer` with an EMPTY value for a request sent with no referrer,
      // which is not a header on the wire: read by a stand-in server on 4 December 2026, such a
      // request carried no Referer line at all. So empty is absent, and anything else is refused.
      for (const header of ['cookie', 'referer', 'authorization']) {
        const value = r.headers[header] ?? '';
        if (value !== '') refuse(`A COUNT WAS SENT WITH A ${header.toUpperCase()}: ${value}`);
      }
    }
    say(`yes, with one chapter done: the relay counted ${posts.map((r) => r.body).join(' and ')}`);

    // Asked once: the app opened again does not ask, and its switch is on.
    await p.page.reload({ waitUntil: 'load' });
    await until(p.page, 'the title again', ON_TITLE);
    await wait(400);
    if ((await p.page.evaluate(ASKED)) === true) refuse('THE QUESTION WAS ASKED A SECOND TIME');
    await click(p.page, '[data-title="settings"]');
    await until(p.page, 'Settings', `document.querySelector('[data-screen="settings"]') !== null`);
    if ((await p.page.evaluate(SWITCH)) !== 'on') refuse('after a yes the switch does not read on');

    // Off and on again is the same phone: it is not counted twice.
    await click(p.page, '[data-settings-row="usage"] [data-settings-option="off"]');
    await wait(300);
    if ((await p.page.evaluate(SWITCH)) !== 'off') refuse('the switch did not turn off');
    await click(p.page, '[data-settings-row="usage"] [data-settings-option="on"]');
    await until(p.page, 'the question, from the switch', ASKED);
    await click(p.page, '[data-usage-answer="yes"]');
    await until(p.page, 'the question to go', `!(${ASKED})`);
    if ((await p.page.evaluate(SWITCH)) !== 'on') refuse('a yes at the switch did not turn it on');
    await wait(900);
    if (totalOf(relay, 'optin') !== 1) {
      refuse(`OFF AND ON AGAIN COUNTED THE PHONE ${String(totalOf(relay, 'optin'))} TIMES`);
    }
    errors.push(...p.errors);
    await p.close();
    say('asked once; the switch reads on; off and on again did not count the phone twice');
  }

  // 3. NO, AND GOING BACK: nothing is sent, then or afterwards.
  for (const how of ['no', 'back'] as const) {
    const held = everything(relay);
    const p = await phone(browser, url, countUrl, LESSON_DONE(2));
    if ((await p.page.evaluate(ASKED)) !== true) refuse(`(${how}) the phone was not asked`);
    if (how === 'no') await click(p.page, '[data-usage-answer="no"]');
    else await p.page.evaluate('history.back()');
    await until(p.page, `(${how}) the question to go`, `!(${ASKED})`);
    await wait(900);
    const stored = (await p.page.evaluate(STORED)) as { choice?: string; pending?: object } | null;
    if (stored?.choice !== 'no') {
      refuse(`(${how}) the answer kept is "${String(stored?.choice)}", not no`);
    }
    if (Object.keys(stored.pending ?? {}).length > 0) {
      refuse(`(${how}) COUNTS ARE STILL WAITING AFTER A NO`);
    }
    await p.page.reload({ waitUntil: 'load' });
    await until(p.page, 'the title again', ON_TITLE);
    await wait(700);
    if ((await p.page.evaluate(ASKED)) === true) refuse(`(${how}) asked again after a no`);
    if (p.sent.length > 0 || everything(relay) !== held) {
      refuse(`A NO SENT A COUNT (${how}): ${p.sent[0]?.body ?? 'the relay counted something'}`);
    }
    errors.push(...p.errors);
    await p.close();
    say(
      `${how === 'no' ? 'no' : 'going back from the question'}: kept as no, nothing waiting, nothing sent`,
    );
  }

  // 4. A FINISHED GAME, with --game: the shell hands it to the counts, and the relay holds it.
  if (process.argv.includes('--game')) {
    const held = everything(relay);
    const p = await phone(browser, url, countUrl, SAID_YES);
    if ((await p.page.evaluate(ASKED)) === true) refuse('a phone that has said yes was asked');
    await click(p.page, '[data-title="new"]');
    await until(
      p.page,
      'the difficulties',
      `document.querySelector('[data-new-game="training"]') !== null`,
    );
    await click(p.page, '[data-new-game="training"]');
    let verdict = '';
    let turns = 0;
    // No move is made. Each turn: the new cards, then the board, then the turn is ended and its
    // spread tapped through. An Easy game brings infections until turn 15, so one nobody defends
    // is over before then; 20 is a limit for a walk that has stopped moving.
    for (; turns < 20 && verdict === ''; turns += 1) {
      for (let i = 0; i < 30 && verdict === ''; i += 1) {
        // The stage's one button ignores a press for half a second after it appears.
        await wait(600);
        if (await press(p.page, 'Command your cells')) continue;
        if (await press(p.page, 'End turn')) break;
        verdict = (await p.page.evaluate(VERDICT)) as string;
      }
      for (let i = 0; i < 60 && verdict === ''; i += 1) {
        await wait(150);
        verdict = (await p.page.evaluate(VERDICT)) as string;
        if (verdict !== '') break;
        if ((await p.page.evaluate(TAP_ON)) !== true && i > 8) break;
      }
    }
    if (verdict === '')
      refuse(`the game nobody defended had not ended after ${String(turns)} turns`);
    const game = `game.finished.alone.easy.${verdict === 'win' ? 'won' : 'lost'}`;
    await untilTotal(relay, game, 1, 'A FINISHED GAME WAS NOT COUNTED');
    await untilTotal(relay, 'game.nth.1', 1, 'A FINISHED GAME’S BAND WAS NOT COUNTED');
    await wait(500);
    if (everything(relay) !== held + 2) {
      refuse(
        `a finished game counted ${String(everything(relay) - held)} things, not 2: ${JSON.stringify(relay.counts?.totals())}`,
      );
    }
    const stored = (await p.page.evaluate(STORED)) as { finished?: number } | null;
    if (stored?.finished !== 1) refuse('the phone did not count its own finished game');
    errors.push(...p.errors);
    await p.close();
    say(
      `a game nobody defended, ended in ${String(turns)} turns as a ${verdict}: the relay counted ${game} and game.nth.1, and nothing else`,
    );
  }

  if (errors.length > 0) refuse(`the page threw: ${errors.join(' | ')}`);
  say(`the relay's totals at the end: ${JSON.stringify(relay.counts?.totals())}`);
  console.log('usage walk: PASS');
} catch (e) {
  if (e instanceof Refusal) {
    console.error(`usage walk: FAIL: ${e.message}`);
    process.exitCode = 1;
  } else {
    throw e;
  }
} finally {
  await browser?.close();
  await relay?.close();
  if (server !== null) {
    const s = server;
    await new Promise<void>((done) => s.close(() => done()));
  }
  if (temporary !== null) rmSync(temporary, { recursive: true, force: true });
}
// Chrome can keep the process alive after it is closed: the scripts that walk the game end
// without waiting for it (docs/LOOK_PLAN.md §14).
process.exit(process.exitCode ?? 0);
