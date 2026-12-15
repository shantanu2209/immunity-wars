/**
 * Builds the tutor into tools/tutor/dist, the folder that is copied to the server as one release:
 *
 *   server.mjs      the service, with the Anthropic SDK bundled in, so the server needs only Node
 *   knowledge.json  the game's text the tutor answers from (src/knowledge.ts)
 *   site/index.html the page, with the list of cards it offers filled in
 *
 * No key and no address is in any of it.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'esbuild';

import { buildKnowledge } from './src/knowledge.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const CONTENT = join(ROOT, 'packages', 'content', 'src');
const DIST = join(HERE, 'dist');

const json = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(CONTENT, path), 'utf8')) as Record<string, unknown>;

function release(): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  let commit = 'nogit';
  try {
    commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim();
    const dirty = execFileSync('git', ['status', '--porcelain', '--', '.'], { cwd: HERE })
      .toString()
      .trim();
    if (dirty) commit += '-dirty';
  } catch {
    // A build outside a checkout is still a build.
  }
  return `${stamp}-${commit}`;
}

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, 'site'), { recursive: true });

const en = json('i18n/en/ui.json') as Record<string, string>;
const hi = json('i18n/hi/ui.json') as Record<string, string>;
const names = json('i18n/hi/names.json') as Record<string, string>;
const knowledge = buildKnowledge();
const releaseName = release();

writeFileSync(
  join(DIST, 'knowledge.json'),
  JSON.stringify({
    ...knowledge,
    medical: { en: en['medical.body'], hi: hi['medical.body'] },
    refused: {
      en: "I can't answer that one here. Ask me about the immune system or about the game.",
      hi: 'इसका जवाब मैं यहाँ नहीं दे सकता। मुझसे प्रतिरक्षा तंत्र या इस खेल के बारे में पूछिए।',
    },
    release: releaseName,
  }),
);

// The cards the page offers: every disease of the library, and the seven cells, in both languages.
const DZINFO = (json('diseases/diseases.json').DZINFO ?? {}) as Record<string, unknown>;
const UM = (json('labels/labels.json').UM ?? {}) as Record<string, { n: string }>;
const cards = [
  ...Object.entries(UM).map(([key, cell]) => ({
    kind: 'cell',
    en: cell.n,
    hi: names[`cell.${key}.n`] ?? cell.n,
  })),
  ...Object.keys(DZINFO)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ kind: 'disease', en: name, hi: names[`disease.${name}`] ?? name })),
];
// The page's source is page/, not site/: the root .gitignore drops every site/ folder (the CI dashboard's).
const pageSource = readFileSync(join(HERE, 'page', 'index.html'), 'utf8');
// Prettier writes the marker with a space before the brackets; either spelling is the marker.
const marker = /\/\*CARDS\*\/\s*\[\]/g;
const markers = pageSource.match(marker)?.length ?? 0;
if (markers !== 1)
  throw new Error(
    `page/index.html must hold /*CARDS*/[] exactly once; it holds it ${markers} times`,
  );
const cardsJson = JSON.stringify(cards).replace(/</g, '\\u003c');
writeFileSync(
  join(DIST, 'site', 'index.html'),
  pageSource
    .replace(marker, () => cardsJson)
    .replace('__MEDICAL_EN__', () => en['medical.body'] ?? '')
    .replace('__MEDICAL_HI__', () => hi['medical.body'] ?? ''),
);

// The sign-in page of the UAT build of the game (docs/LOOK_PLAN.md §49), as it is.
writeFileSync(
  join(DIST, 'site', 'signin.html'),
  readFileSync(join(HERE, 'page', 'signin.html'), 'utf8'),
);

await build({
  entryPoints: [join(HERE, 'src', 'server.ts')],
  outfile: join(DIST, 'server.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  banner: {
    js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);",
  },
  logLevel: 'warning',
});

const size = (file: string): string =>
  `${(readFileSync(join(DIST, file)).length / 1024).toFixed(0)} KB`;
console.log(
  `built ${releaseName}: server.mjs ${size('server.mjs')}, knowledge.json ${size('knowledge.json')}, ${cards.length} cards`,
);
