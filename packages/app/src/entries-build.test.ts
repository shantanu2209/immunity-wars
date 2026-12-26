/**
 * THE DEV-ENTRY ROT CHECK (docs/APP_FLOW.md ruling 6, Shantanu's wording): a check that
 * fails if the dev entry stops building, so instrumentation cannot die because the thing it
 * hung on was replaced. It runs the REAL vite build (both inputs) and asserts both pages
 * came out — not an existence check on sources, a build of them.
 *
 * Negative control, run manually before this was trusted (recorded in the landing commit):
 * dev.html's script src pointed at a non-existent module → the build failed and this test
 * went red; restored → green. The mustPass half is every ordinary run.
 *
 * INTO A FOLDER OF ITS OWN, never the app's `dist` (25 September 2026). It deleted and rebuilt
 * `dist` on every test run, and `dist` is what `vite preview` serves and the Gate 1 audit measures:
 * a `pnpm verify` run beside the audit swapped the audit's local-relay build for a production one
 * halfway through, and every page opened after that measured the wrong build.
 *
 * AND THE WORKER'S HALF OF *UPDATE NOW* (FINDINGS #93, 30 September 2026), from the same build: the
 * generated `sw.js` must still take over when told `SKIP_WAITING`, the one thing `updateNow` asks of
 * it. The message is the plugin's, not ours, so a plugin bump that renamed it would leave the button
 * reloading into the old version, which is the failure it exists to end.
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { SKIP_WAITING } from './serviceWorker.js';

const APP = dirname(dirname(fileURLToPath(import.meta.url)));
/** The version the build is made as here, as the deploy script names one: About must carry it. */
const VERSION_PROBE = '20991231-235959-probe00';

describe('both entries build', { timeout: 180_000 }, () => {
  let out = '';
  beforeAll(() => {
    out = mkdtempSync(join(tmpdir(), 'iw-entries-'));
    execSync(`pnpm exec vite build --logLevel error --emptyOutDir --outDir "${out}"`, {
      cwd: APP,
      stdio: 'pipe',
      env: { ...process.env, VITE_APP_VERSION: VERSION_PROBE },
    });
  }, 180_000);
  afterAll(() => {
    if (out !== '') rmSync(out, { recursive: true, force: true });
  });

  it('vite build produces the app AND the instrumented dev shell', () => {
    expect(existsSync(join(out, 'index.html'))).toBe(true);
    expect(existsSync(join(out, 'dev.html'))).toBe(true);
  });

  // THE VERSION ABOUT SHOWS IS IN THE BUILD (ruled 3 October 2026): the deploy script names it and
  // refuses a build without it; this holds that the app reads it at all. Control: pnpm ci:selftest
  // build-carries-its-version.
  it('the app carries the version it was built as', () => {
    const scripts = readdirSync(join(out, 'assets')).filter((f) => f.endsWith('.js'));
    const carried = scripts.filter((f) =>
      readFileSync(join(out, 'assets', f), 'utf8').includes(VERSION_PROBE),
    );
    expect(carried.length, 'THE BUILD DOES NOT CARRY ITS VERSION').toBeGreaterThan(0);
  });

  // THE CLAY ART (docs/LOOK_PLAN.md §13 and §14), held three ways. The kit page and its art must be
  // BUILT AND SERVED, or the page the kit is judged on is not there. From stage L4 the board is
  // drawn in Clay, so EVERY PICTURE THE BOARD DRAWS MUST BE STORED by the worker, or the game does
  // not play with no network. And NOTHING THAT ONLY THE KIT PAGE USES may be stored. Controls:
  // pnpm ci:selftest clay-board-art-in-the-worker, clay-not-in-the-worker.
  //
  // AND EVERY SCRIPT THE APP NEEDS MUST BE STORED (the test below this one). "Nothing of the kit is
  // stored" was half a specification, and the half that was missing broke the app: it read
  // "nothing whose name has `kit` in it", the play screen began to use the kit's components, the
  // build put them in a script named `kit-…js`, and this test went on passing while the app could
  // not start with no network. A rule that forbids must be held beside what it has to permit.
  it('the kit page and the Clay art are built and served', () => {
    expect(existsSync(join(out, 'kit.html'))).toBe(true);
    expect(existsSync(join(out, 'measure.html'))).toBe(true);
    expect(
      readdirSync(join(out, 'assets')).filter((f) => f.startsWith('OvalPlay')),
      'THE OVAL PLAY SCREEN IS IN THE PUBLIC BUILD',
    ).toEqual([]);
    // The oval board's own page, and the cells' page, are UAT's alone.
    for (const page of ['boards.html', 'cells.html'])
      expect(existsSync(join(out, page)), `A UAT PAGE IS IN THE PUBLIC BUILD: ${page}`).toBe(false);
    expect(existsSync(join(out, 'art', 'clay', 'manifest.json'))).toBe(true);
    expect(existsSync(join(out, 'art', 'clay', 'board', 'macrophage@3x.webp'))).toBe(true);
  });

  it('the worker stores every picture the board draws, and nothing else of the kit', () => {
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    // Both spellings: a production build writes `url:"…"`, and this test's build (NODE_ENV=test)
    // the readable `"url": "…"`.
    const stored = [...worker.matchAll(/["']?url["']?:\s*["']([^"']+)["']/g)].map(
      (m) => m[1] ?? '',
    );
    // Read the instrument that reports coverage: a list that matched nothing would pass the last
    // line. It did, on this test's first run: the pattern knew only the production spelling and
    // read 0 entries, and this line is what said so.
    //
    // IT ASKS WHETHER THE LIST WAS READ, NOT HOW LONG IT IS (FINDINGS #123, 2 October 2026). It
    // asked for more than 100 entries. When the art before Clay was removed the list fell from 224
    // to 133, and with the board's 39 pictures left out, which is this test's own control, to 94:
    // so the control failed on THIS line, saying the list was not read, and never reached the line
    // it is aimed at. A list that was read has the pages, their scripts and the typefaces in it
    // whatever else is missing.
    expect(stored.length, 'THE WORKER LIST WAS NOT READ').toBeGreaterThan(20);
    // What the play screen draws: the board's own picture at every size; each piece, organ and
    // way in at the one size the board and the panels name (`@3x`); and each piece as a card shows
    // it, at every size. Listed from the build, not from memory.
    const drawn = [
      ...readdirSync(join(out, 'art', 'clay', 'table')).map((f) => `art/clay/table/${f}`),
      ...readdirSync(join(out, 'art', 'clay', 'card')).map((f) => `art/clay/card/${f}`),
      ...readdirSync(join(out, 'art', 'clay', 'scene')).map((f) => `art/clay/scene/${f}`),
      ...readdirSync(join(out, 'art', 'clay', 'board'))
        .filter((f) => f.endsWith('@3x.webp'))
        .map((f) => `art/clay/board/${f}`),
    ];
    expect(drawn.length, 'THE BOARD’S PICTURES WERE NOT FOUND IN THE BUILD').toBeGreaterThan(110);
    const missing = drawn.filter((u) => !stored.includes(u));
    expect(
      missing,
      `THE WORKER DOES NOT STORE THE BOARD’S ART: ${missing.slice(0, 3).join(', ')}`,
    ).toEqual([]);
    // What only the kit page and the measuring page use: the pages, their own scripts (each named
    // by its key in the build's `input`), and the art no screen draws.
    const kit = stored.filter(
      (u) =>
        (u.includes('art/clay/') && !drawn.includes(u)) ||
        u === 'kit.html' ||
        u === 'measure.html' ||
        u === 'boards.html' ||
        u === 'cells.html' ||
        u.startsWith('assets/kitPage-') ||
        u.startsWith('assets/measurePage-') ||
        u.startsWith('assets/boardsPage-') ||
        u.startsWith('assets/cellsPage-'),
    );
    expect(kit, `THE WORKER STORES THE CLAY KIT: ${kit.slice(0, 3).join(', ')}`).toEqual([]);
    const own = readdirSync(join(out, 'assets'));
    expect(
      own.filter((f) => f.startsWith('kitPage-')).length,
      'THE KIT PAGE’S OWN SCRIPT WAS NOT FOUND IN THE BUILD, so nothing was held out of the list',
    ).toBeGreaterThan(0);
    expect(
      own.filter((f) => f.startsWith('measurePage-')).length,
      'THE MEASURING PAGE’S OWN SCRIPT WAS NOT FOUND IN THE BUILD',
    ).toBeGreaterThan(0);
  });

  // A PHONE THAT HAS OPENED THE APP MUST STILL BE ABLE TO OPEN THE DEVELOPER'S PAGES. The worker
  // answers a page it does not store with the app's own, so without an exception the kit page and
  // the measuring page open as the title on any phone that has played once, which is the phone they
  // are for. Read from the worker the build wrote; `pnpm look:frames` opens the measuring page from
  // behind a worker and so holds it by doing it. Control: pnpm ci:selftest worker-leaves-developer-pages.
  it('the worker leaves the kit page and the measuring page to the network', () => {
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    const denied = /denylist:\s*\[([^\]]*)\]/.exec(worker)?.[1] ?? '';
    const missing = ['kit\\.html', 'measure\\.html', 'boards\\.html', 'cells\\.html'].filter(
      (page) => !denied.includes(page),
    );
    expect(
      missing,
      `THE WORKER ANSWERS A DEVELOPER’S PAGE WITH THE APP: ${missing.join(', ')} is not in its exceptions (${denied === '' ? 'it has none' : denied})`,
    ).toEqual([]);
  });

  // THE STAND'S LINK GOES TO THE SERVER, AND NOTHING WIDER DOES (3 December 2026). A printed QR code
  // points at `/play`, which the server redirects to Google Play or to the app. A worker that
  // answered it would give a phone that has played before the web app, and the redirect would never
  // be reached. The exceptions are read out of the worker the build wrote and asked as Workbox asks
  // them, of the path and whatever follows its question mark. Both halves: what the server
  // redirects is left to it, and a path the server does not answer stays the worker's, since there
  // the network's answer is a 404. Controls: pnpm ci:selftest worker-leaves-the-stands-link and
  // worker-exception-is-no-wider.
  it('the worker leaves the stand’s link to the server, and nothing wider', () => {
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    const denied = /denylist:\s*\[([^\]]*)\]/.exec(worker)?.[1] ?? '';
    const exceptions = [...denied.matchAll(/\/((?:\\.|[^/\\])+)\/([a-z]*)/g)].map(
      (m) => new RegExp(m[1] ?? '', m[2] ?? ''),
    );
    expect(
      exceptions.length,
      `THE WORKER’S EXCEPTIONS WERE NOT READ: ${denied === '' ? 'it has none' : denied}`,
    ).toBeGreaterThan(0);
    const toNetwork = (path: string): boolean => exceptions.some((re) => re.test(path));

    const answered = ['/play', '/play/', '/play?from=stand'].filter((path) => !toNetwork(path));
    expect(
      answered,
      `THE WORKER ANSWERS THE STAND’S LINK WITH THE APP: ${answered.join(', ')} is not in its exceptions (${denied})`,
    ).toEqual([]);

    // The page served beside the app (6 December 2026). Control: pnpm ci:selftest
    // worker-leaves-the-page-beside-the-app.
    const beside = ['/what-if', '/what-if?from=finals'].filter((path) => !toNetwork(path));
    expect(
      beside,
      `THE WORKER ANSWERS THE PAGE BESIDE THE APP WITH THE APP: ${beside.join(', ')} is not in its exceptions (${denied})`,
    ).toEqual([]);

    const handedOver = [
      '/',
      '/index.html',
      '/playground',
      '/play.html',
      '/players',
      '/what-if/',
      '/what-if.html',
      '/what-ifs',
    ].filter(toNetwork);
    expect(
      handedOver,
      `THE WORKER HANDS THE NETWORK A PAGE THE SERVER DOES NOT ANSWER: ${handedOver.join(', ')} (${denied})`,
    ).toEqual([]);
  });

  // Control: pnpm ci:selftest app-scripts-in-the-worker.
  it('the worker stores every script the app’s page needs, however the build names them', () => {
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    const stored = [...worker.matchAll(/["']?url["']?:\s*["']([^"']+)["']/g)].map(
      (m) => m[1] ?? '',
    );
    // From the page itself: its scripts and what it preloads; then, script by script, what each
    // one imports from beside it, until nothing new is found.
    const page = readFileSync(join(out, 'index.html'), 'utf8');
    const needed = new Set(
      [...page.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+\.(?:js|css))"/g)].map(
        (m) => m[1] ?? '',
      ),
    );
    const direct = needed.size;
    const queue = [...needed].filter((u) => u.endsWith('.js'));
    for (let u = queue.pop(); u !== undefined; u = queue.pop()) {
      const text = readFileSync(join(out, u), 'utf8');
      for (const m of text.matchAll(/(?:from|import)\s*\(?\s*["']\.\/([\w.-]+\.js)["']/g)) {
        const next = `assets/${m[1] ?? ''}`;
        if (!needed.has(next)) {
          needed.add(next);
          queue.push(next);
        }
      }
    }
    // Read the coverage: a page read as needing nothing would pass the last line.
    expect(direct, 'THE APP’S PAGE WAS NOT READ: it names no script').toBeGreaterThan(0);
    expect(needed.size, 'THE APP’S SCRIPTS WERE NOT FOLLOWED').toBeGreaterThanOrEqual(3);
    const missing = [...needed].filter((u) => !stored.includes(u));
    expect(
      missing,
      `THE WORKER DOES NOT STORE A SCRIPT THE APP NEEDS: ${missing.join(', ')}`,
    ).toEqual([]);
  });

  // THE APP'S ICON IS STORED (ruled 3 October 2026): every icon the page names and every icon the
  // manifest lists is in the build and in what the worker stores. One that is not is a request that
  // fails with no network, which is why the page named no icon until this day. Control:
  // pnpm ci:selftest app-icons-in-the-worker.
  it('every icon the page and the manifest name is built, and stored by the worker', () => {
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    const stored = [...worker.matchAll(/["']?url["']?:\s*["']([^"']+)["']/g)].map(
      (m) => m[1] ?? '',
    );
    const page = readFileSync(join(out, 'index.html'), 'utf8');
    const linked = [
      ...page.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="\/?([^"]+)"/g),
    ].map((m) => m[1] ?? '');
    const manifest = JSON.parse(readFileSync(join(out, 'manifest.webmanifest'), 'utf8')) as {
      icons: { src: string; purpose?: string }[];
    };
    const listed = manifest.icons.map((i) => i.src.replace(/^\//, ''));
    // Read the coverage: a page and a manifest read as naming nothing would pass the last line.
    expect(linked.length, 'THE PAGE NAMES NO ICON').toBe(2);
    expect(listed.length, 'THE MANIFEST LISTS NO ICON').toBe(3);
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
    const named = [...new Set([...linked, ...listed])];
    for (const icon of named)
      expect(existsSync(join(out, icon)), `${icon} is not built`).toBe(true);
    const missing = named.filter((icon) => !stored.includes(icon));
    expect(missing, `THE WORKER DOES NOT STORE AN ICON: ${missing.join(', ')}`).toEqual([]);
  });

  // THE FONTS ARE STORED (the Hindi edition's own face, ruled bundled on 25 November 2026;
  // docs/LOOK_PLAN.md §34). The page names each face by its file. A face whose file is not built is
  // text in whatever the phone has, and one the worker does not store is that with no network, which
  // for Hindi is the whole edition. And the Devanagari face is held to its script, so that it is
  // fetched only where Devanagari is drawn. Control: pnpm ci:selftest app-fonts-in-the-worker.
  it('every font the page names is built, stored by the worker, and the Hindi one kept to its script', () => {
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    const stored = [...worker.matchAll(/["']?url["']?:\s*["']([^"']+)["']/g)].map(
      (m) => m[1] ?? '',
    );
    const page = readFileSync(join(out, 'index.html'), 'utf8');
    const faces = [...page.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1] ?? '');
    const fileOf = (face: string): string => /url\(['"]?\/?([^'")]+)['"]?\)/.exec(face)?.[1] ?? '';
    const named = faces.map(fileOf);
    // Read the coverage: a page read as naming no font would pass every line below.
    // Nunito, and the ten Noto faces of the scripts the game is shown in (15 December 2026).
    expect(named.length, 'THE PAGE NAMES NO FONT').toBe(11);
    for (const font of named)
      expect(existsSync(join(out, font)), `A FONT THE PAGE NAMES IS NOT BUILT: ${font}`).toBe(true);
    const missing = named.filter((font) => !stored.includes(font));
    expect(missing, `THE WORKER DOES NOT STORE A FONT: ${missing.join(', ')}`).toEqual([]);
    const hindi = faces.find((f) => f.includes('Noto Sans Devanagari')) ?? '';
    expect(hindi, 'THE PAGE HAS NO DEVANAGARI FACE').not.toBe('');
    expect(
      // The build writes the range its own way (U+900-97F), so it is read either way.
      /unicode-range:[^;}]*U\+0?900-0?97F/i.test(hindi),
      'THE DEVANAGARI FACE IS NOT KEPT TO ITS SCRIPT',
    ).toBe(true);
    // And its licence goes with it, as the Open Font License asks.
    expect(existsSync(join(out, 'fonts', 'OFL-NotoSansDevanagari.txt'))).toBe(true);
    // Every other Noto face is kept to its own script too, and carries its licence.
    for (const face of faces.filter((f) => f.includes('Noto Sans'))) {
      const family = /font-family:\s*['"]?([^'";]+)/.exec(face)?.[1] ?? '';
      expect(/unicode-range:/i.test(face), `${family} IS NOT KEPT TO ITS SCRIPT`).toBe(true);
      const licence = `OFL-${family.replace(/\s+/g, '')}.txt`;
      expect(existsSync(join(out, 'fonts', licence)), `NO LICENCE FOR ${family}`).toBe(true);
    }
  });

  // THE LANGUAGES LOADED ON DEMAND ARE STORED (15 December 2026). Eighteen languages are their own
  // chunks, fetched when chosen; one the worker does not store is a language that cannot be chosen
  // with no network.
  it('the worker stores every language chunk', () => {
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    const stored = [...worker.matchAll(/["']?url["']?:\s*["']([^"']+)["']/g)].map(
      (m) => m[1] ?? '',
    );
    const js = stored.filter((u) => u.endsWith('.js'));
    // ui, engine, names and library for each of the 18: at least 72 chunks beyond the app's own.
    expect(js.length, 'THE WORKER STORES TOO FEW SCRIPTS FOR THE LANGUAGES').toBeGreaterThan(72);
  });

  // THE PRIVACY PAGE IS STORED (ruled 3 October 2026): Google Play links to /privacy.html. A page the
  // worker does not store it answers with the app (its navigation fallback), so a phone that had
  // opened the game would be shown the title instead of the policy. Control: pnpm ci:selftest
  // privacy-page-in-the-worker.
  it('the privacy page is built and stored, so the worker serves it and not the app', () => {
    expect(existsSync(join(out, 'privacy.html')), 'THE PRIVACY PAGE IS NOT BUILT').toBe(true);
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    const stored = [...worker.matchAll(/["']?url["']?:\s*["']([^"']+)["']/g)].map(
      (m) => m[1] ?? '',
    );
    expect(stored.length, 'THE WORKER’S LIST WAS NOT READ').toBeGreaterThan(20);
    expect(stored, 'THE WORKER DOES NOT STORE THE PRIVACY PAGE').toContain('privacy.html');
  });

  it('the worker it builds takes over when told SKIP_WAITING, which Update now depends on', () => {
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    // Either way round: a production build writes `"SKIP_WAITING"===e.data.type&&self.skipWaiting()`,
    // and this test's build (NODE_ENV=test) the readable `event.data.type === 'SKIP_WAITING') {`
    // followed by `self.skipWaiting();`. Both measured, 30 September 2026.
    const named = String.raw`["']${SKIP_WAITING.type}["']`;
    const listens = new RegExp(
      String.raw`(${named}\s*===\s*\w+\.data\.type|\w+\.data\.type\s*===\s*${named})[\s\S]{0,40}?self\.skipWaiting\(\)`,
    );
    expect(worker).toMatch(listens);
  });

  // PR #292: the UAT issue report tool must never be bundled into the public web build.
  // Control: pnpm ci:selftest uat-report-not-in-public-build.
  it('excludes the UAT-only issue report tool from the public web build', () => {
    const scripts = readdirSync(join(out, 'assets')).filter((f) => f.endsWith('.js'));
    const leaked = scripts.filter((f) => {
      const code = readFileSync(join(out, 'assets', f), 'utf8');
      return code.includes('data-uat-report-banner') || code.includes('iw-report-T');
    });
    expect(leaked, `UAT REPORT TOOL LEAKED INTO PUBLIC BUILD: ${leaked.join(', ')}`).toEqual([]);
  });
});
