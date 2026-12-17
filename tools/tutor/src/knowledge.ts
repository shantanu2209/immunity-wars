/**
 * WHAT THE TUTOR KNOWS: the game's own text, put together at build time from the files the app
 * itself is built from, so the tutor can never know a different game from the one people play.
 *
 * In the order the tutor is told to trust them (ruled 2 October 2026: where the app and the printed
 * rulebook differ, the game as it plays is right):
 *
 *   1. the app's own words: How to play, the table of what changes between difficulties, the cell
 *      cards, the disease cards, the why essays, the glossary, the lesson, every other sentence on
 *      the screens, and the engine's own messages;
 *   2. the printed rulebook, quick reference and study packet, read from the .docx files in docs/;
 *   3. the Hindi edition: the names, the glossary, the library and How to play, so a Hindi answer
 *      uses the game's own reviewed Hindi words.
 *
 * Nothing here is written by hand except the headings. A file the app stops shipping, or a disease
 * added to the deck, changes what the tutor knows at its next build.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { docxText } from './docx.ts';
import {
  differenceRows,
  DIFFICULTIES,
  type DifferenceCell,
} from '../../../packages/ui/src/screens/difficultyFacts.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CONTENT = join(ROOT, 'packages', 'content', 'src');

type Json = Record<string, unknown>;
const read = (path: string): Json => JSON.parse(readFileSync(join(CONTENT, path), 'utf8')) as Json;
const table = <T>(file: string, name: string): T => read(file)[name] as T;
const strings = (path: string): Record<string, string> => {
  const all = read(path);
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(all))
    if (!key.startsWith('$') && typeof value === 'string') out[key] = value;
  return out;
};

/** Fills a catalogue template's {name} placeholders. */
const fill = (template: string, params: Record<string, string | number> = {}): string =>
  template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );

function differenceTable(ui: Record<string, string>): string {
  const names: Record<string, string> = {
    training: ui['difficulty.training'] ?? 'Easy',
    normal: ui['difficulty.normal'] ?? 'Normal',
    hard: ui['difficulty.hard'] ?? 'Hard',
  };
  const cell = (c: DifferenceCell): string =>
    'n' in c ? String(c.n) : fill(ui[c.key] ?? c.key, c.params);
  const lines = differenceRows().map((row) => {
    const label = ui[row.labelKey] ?? row.labelKey;
    return `- ${label}: ${DIFFICULTIES.map((d) => `${names[d]} ${cell(row.cells[d])}`).join('; ')}`;
  });
  return lines.join('\n');
}

function section(title: string, body: string): string {
  return `\n\n## ${title}\n\n${body.trim()}`;
}

function keyed(entries: Record<string, string>, prefix: string | RegExp): string {
  return Object.entries(entries)
    .filter(([key]) => (typeof prefix === 'string' ? key.startsWith(prefix) : prefix.test(key)))
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');
}

const DZ_FIELDS: Record<string, string> = {
  d: 'Discovery',
  c: 'What it does',
  w: 'Where it is found',
  p: 'Prevention',
  r: 'Treatment',
};

export interface Knowledge {
  english: string;
  hindi: string;
}

export function buildKnowledge(): Knowledge {
  const ui = strings('i18n/en/ui.json');
  const engine = strings('i18n/en/engine.json');
  const glossary = strings('i18n/en/glossary.json');

  const UM = table<Record<string, { n: string; r: string }>>('labels/labels.json', 'UM');
  const KINDS = table<Record<string, { n: string }>>('labels/labels.json', 'UI_');
  const BEAT = table<Record<string, string>>('labels/labels.json', 'BEAT_BY_TYPE');
  const CELL_CARDS = table<Record<string, Record<string, string>>>(
    'labels/cells.json',
    'CELL_CARDS',
  );
  const FAMILIES = table<Record<string, { name: string; bio: string }>>(
    'rules/families.json',
    'FAMILIES',
  );
  const FAMILY = table<Record<string, string>>('rules/families.json', 'FAMILY');
  const TROPISM = table<Record<string, string[] | string>>('rules/tropism.json', 'TROPISM');
  const ORGANS = table<Record<string, { name: string; effect?: string; bio?: string }>>(
    'rules/board.json',
    'ORGANS',
  );
  const ROUTES = table<Record<string, { name: string }>>('rules/board.json', 'ROUTES');
  const RESIDENTS = table<Record<string, string>>('rules/board.json', 'RESIDENT_NAME');
  const DECK = table<Array<{ dz: string; type: string; lane: string }>>(
    'rules/deck.json',
    'DECK_MASTER',
  );
  const DECK_MORE = table<Array<{ dz: string; type: string; lane: string }>>(
    'rules/deck.json',
    'DECK_MORE',
  );
  const DERIVED = table<Record<string, { from: string; type: string }>>(
    'rules/derived.json',
    'DERIVED',
  );
  const DZINFO = table<Record<string, Record<string, string>>>('diseases/diseases.json', 'DZINFO');
  const FACT = table<Record<string, string>>('diseases/diseases.json', 'FACT');
  const DZSTATS = table<Record<string, unknown[]>>('diseases/diseases.json', 'DZSTATS');
  const WHY = table<Array<{ key: string; text: string }>>('diseases/why.json', 'WHY');

  const used = new Set<string>();
  const take = (prefix: string): string => {
    const lines = Object.entries(ui).filter(([key]) => key.startsWith(prefix));
    for (const [key] of lines) used.add(key);
    return lines.map(([key, value]) => `${key}: ${value}`).join('\n');
  };

  const cells = Object.entries(UM)
    .map(([key, cell]) => {
      const card = CELL_CARDS[key] ?? {};
      const fields = Object.entries(card)
        .map(([field, text]) => `  ${field}: ${text}`)
        .join('\n');
      return `### ${cell.n} (${cell.r})\n${fields}`;
    })
    .join('\n\n');

  const kinds = Object.entries(KINDS)
    .map(([key, kind]) => `- ${kind.n} (${key}): ${BEAT[key] ?? ''}`)
    .join('\n');

  const classes = Object.entries(FAMILIES)
    .map(([key, family]) => `- ${key}, ${family.name}: ${family.bio}`)
    .join('\n');

  const organs = Object.entries(ORGANS)
    .map(
      ([key, organ]) =>
        `- ${organ.name}: what its damage costs: ${organ.effect ?? 'none'}. Its resident: ${RESIDENTS[key] ?? 'none'}. ${organ.bio ?? ''}`,
    )
    .join('\n');

  const deckByName = new Map(DECK.map((card) => [card.dz, card]));
  const moreByName = new Map(DECK_MORE.map((card) => [card.dz, card]));
  const diseases = Object.entries(DZINFO)
    .map(([name, info]) => {
      const more = moreByName.get(name);
      const card = deckByName.get(name) ?? more;
      const derived = DERIVED[name];
      const kind = card
        ? (KINDS[card.type]?.n ?? card.type)
        : derived
          ? (KINDS[derived.type]?.n ?? derived.type)
          : '';
      const facts: string[] = [];
      if (kind) facts.push(`kind: ${kind}`);
      const family = FAMILY[name];
      if (family) facts.push(`antigen class: ${family} (${FAMILIES[family]?.name ?? family})`);
      if (card) facts.push(`way in: ${ROUTES[card.lane]?.name ?? card.lane}`);
      if (more) facts.push('in the library, not dealt in the standard game yet');
      else if (derived)
        facts.push(`released in the body by ${derived.from}, not a card of the deck`);
      else facts.push('not dealt from the deck');
      const aim = TROPISM[name];
      const targets = aim === undefined ? [] : Array.isArray(aim) ? aim : [aim];
      if (targets.length)
        facts.push(`heads for: ${targets.map((t) => ORGANS[t]?.name ?? t).join(', ')}`);
      const stats = DZSTATS[name];
      const tier = stats?.[4];
      if (typeof tier === 'string') facts.push(`card tier: ${tier}`);
      const body = Object.entries(DZ_FIELDS)
        .filter(([field]) => info[field])
        .map(([field, label]) => `  ${label}: ${info[field]}`)
        .join('\n');
      const fact = FACT[name] ? `\n  On the card's front: ${FACT[name]}` : '';
      return `### ${name}\n  ${facts.join('; ')}\n${body}${fact}`;
    })
    .join('\n\n');

  const why = WHY.map((essay) => `### ${essay.key}\n${essay.text}`).join('\n\n');

  const english = [
    section("About the game (the app's About screen)", take('about.')),
    section(
      "The game's medical notice (say it word for word when asked for medical advice)",
      take('medical.'),
    ),
    section("How to play (the app's own guide)", take('help.')),
    section("What changes between Easy, Normal and Hard (the app's table)", differenceTable(ui)),
    section('The cells you command, and their cards', cells),
    section('The kinds of invader, and what beats each', kinds),
    section('The six antigen classes', classes),
    section('The organs', organs),
    section('The disease cards (the library)', diseases),
    section('Why the game works this way (the why essays)', why),
    section('Glossary', keyed(glossary, /\.(term|meaning)$/)),
    section('The guided lesson and its chapters', `${take('guide.')}\n${take('chapters.')}`),
    section('The table of differences, sentence by sentence', take('differences.')),
    section(
      "Every other sentence on the app's screens (catalogue key: text)",
      Object.entries(ui)
        .filter(([key]) => !used.has(key))
        .map(([key, value]) => `${key}: ${value}`)
        .join('\n'),
    ),
    section(
      "The engine's own messages: what the game logs, and why it refuses a move",
      Object.entries(engine)
        .map(([key, value]) => `${key}: ${value}`)
        .join('\n'),
    ),
    section(
      'The printed rulebook (written for the table; where it differs from the app, the app is right)',
      docxText(join(ROOT, 'docs', 'Immunity_Wars_Rulebook_v3_1.docx')),
    ),
    section(
      'The printed quick reference',
      docxText(join(ROOT, 'docs', 'Immunity_Wars_Quick_Reference_v3.docx')),
    ),
    section(
      'The printed study packet',
      docxText(join(ROOT, 'docs', 'Immunity_Wars_Study_Packet_v3_1.docx')),
    ),
  ].join('');

  const hiUi = strings('i18n/hi/ui.json');
  const hindi = [
    section(
      'Hindi: the names of everything in the game (key: Hindi)',
      keyed(strings('i18n/hi/names.json'), /./),
    ),
    section('Hindi: the glossary', keyed(strings('i18n/hi/glossary.json'), /./)),
    section(
      'Hindi: the library (disease cards, cell cards, why essays, notes)',
      keyed(strings('i18n/hi/library.json'), /./),
    ),
    section(
      'Hindi: How to play, the table of differences and the medical notice',
      keyed(hiUi, /^(help|differences|difficulty|medical)\./),
    ),
  ].join('');

  return { english, hindi };
}
