/**
 * C3 CHECKPOINT — the extracted board/label/disease content still equals `v2_ui.html`.
 *
 * The counterpart to `data.test.ts`, which does the same job for the rules tables against
 * `v2_engine.js`. Same method and the same reason: the JSON was GENERATED from the legacy
 * values rather than retyped, so it is equal by construction — and this is what turns "by
 * construction" into "proven", and keeps it proven as the pack is edited.
 *
 * `canonical()` rather than `toEqual`, because it compares PROPERTY ORDER too.
 */

import { describe, expect, it } from 'vitest';

import * as content from '@immunity-wars/content';

import { canonical } from './hash.js';
import { skeleton, sweepDashes, upToPunctuation } from './punctuation.js';
import { legacyUiTable } from './legacy-ui.js';

/**
 * THE GEOMETRY TABLES ARE NO LONGER PINNED TO LEGACY, BY RULING — and this is the record of it.
 *
 * On 20 August 2026 the board layout moved to the A2 print's radial design, generated from the
 * PDF itself by tools/geometry-from-a2 (docs/FINDINGS.md #49: the app adopts the A2 layout;
 * later RELAXED so geometry.json may change for screen reasons). From that day these seven
 * tables were DIFFERENT from v2_ui.html on purpose, and the parity assertion below was false.
 *
 * It stayed green for thirteen days anyway: turbo's test task hashed only this package's own
 * files, so the change in packages/content never invalidated the cached pass. CI, which has no
 * cache, went red the first time the branch was pushed (docs/FINDINGS.md #51).
 *
 * What still holds for these tables is asserted elsewhere and NOT duplicated here: the content
 * schema cross-references ORGANS.branch against the drawn BRANCH steps (load.test.ts, with two
 * mutations that throw), and the generator asserts its counts against rules/board.json with a
 * --control mode. Here they are only required to still exist, and to still DIFFER from legacy —
 * a table that becomes equal again belongs back in the pinned set, not in this list.
 */
const GEOMETRY_RETIRED_FROM_PARITY: readonly string[] = [
  'VH',
  'HUB',
  'ORGAN_POS',
  'CHIP_POS',
  'BRANCH',
  'ROUTE',
  'ENTRY',
];

/** Extracted name in the pack -> the name legacy declares it under. Still equal by construction. */
const TABLES: Record<string, string> = {
  VW: 'VW', // the viewBox width survives the radialisation (660 both); VH does not
  REGIONS: 'REGIONS',
  REGION_BOX: 'REGION_BOX',
  REGION_LABEL: 'REGION_LABEL',
  FACT: 'FACT',
  DZINFO: 'DZINFO',
  DZSTATS: 'S', // BRIEF §3 renames legacy's `S` on extraction
  UM: 'UM',
  UI_: 'UI_',
  BEAT_BY_TYPE: 'BEAT_BY_TYPE', // moved into content for the pathogen card (P2.5, 4 Sep 2026)
  RNAME: 'RNAME',
  RGLYPH: 'RGLYPH',
  ORGAN_ART: 'ORGAN_ART',
};

const at = (k: string): unknown => (content as unknown as Record<string, unknown>)[k];

/**
 * THE PROSE TABLES ARE PINNED UP TO PUNCTUATION (re-baselined 5 September 2026, Shantanu's
 * ruling; the reasoning and what the comparison still guarantees are in punctuation.ts). The
 * migration these pins proved is finished; the prose is the source of record now, and the
 * no-dashes preference applies to it before the Hindi extraction. Everything else stays exact.
 */
const PROSE_TABLES = new Set(['FACT', 'DZINFO', 'BEAT_BY_TYPE']);

/**
 * A VALUE CHANGED FROM LEGACY BY RULING, one at a time and each with its reason. The table it is
 * in stays pinned: everything else in it must still be legacy's, exactly. What is asserted of a
 * ruled value is BOTH that the pack carries what was ruled and that legacy still carries the old
 * one, so a ruling that is undone, or one that legacy somehow came to agree with, fails here.
 *
 * - `UI_.hidden.n`: the kind's name was "Hidden Virus", and two of its thirteen diseases are
 *   protozoa (Toxoplasmosis and Chagas disease). The printed rulebook already tells a player to
 *   read the board's "Hidden virus" as "Hidden". Shantanu, 2 October 2026 (docs/LOOK_PLAN.md §22).
 * - `DZINFO.Diphtheria.c` and `.r`: the card said its toxin "is pre-formed" and that only antitoxin
 *   helps. Diphtheria is a bacterium that releases its toxin since queue Q15 (the same day,
 *   docs/DEVIATIONS.md #15), and the card says so.
 *
 * - THE MEDICAL STUDENTS' CORRECTIONS, relayed from Shantanu on 26 November 2026 and checked against
 *   their sources (docs/LOOK_PLAN.md §41): Rabies `.p` and `.r`, washing for 15 minutes and the
 *   vaccine by the kind of exposure (WHO's three categories); Human papillomavirus `.p` and `.r`,
 *   which called it the first vaccine to prevent a cancer, where the Hepatitis B card rightly says
 *   that was Hepatitis B's; Brucellosis `.d`, where Bruce found the bacterium in soldiers in 1887
 *   and goat's milk was shown to be the source by Zammit in 1905; Tuberculosis `.c`, fever with the
 *   other three of India's NTEP symptoms; Hand-foot-and-mouth `.w`, most common under 5; and
 *   Diphtheria `.c`, whose membrane covers the throat.
 * - `DZINFO['Snake venom'].r`: a hospital line before the antivenom, "A snakebite needs a hospital
 *   straight away. Keep the person still.", and no other first aid. Shantanu, 4 December 2026, as
 *   relayed by the session working on the pitch: "Yes, all three" (docs/TODO.md row 24).
 *
 * AND A RECORD ADDED BY RULING, which legacy does not have at all: `Anthrax toxin`, which the
 * Anthrax bacterium releases since the same change; and, since queue Q23 (Shantanu, 17 December
 * 2026: "New cards with no rule change, in batches"), every card in `DECK_MORE`. Each is taken out
 * before its table is compared, and required to be in the pack and absent from legacy.
 */
const RULED_VALUES: readonly {
  table: string;
  path: readonly string[];
  legacy: string;
  ruled: string;
}[] = [
  { table: 'UI_', path: ['hidden', 'n'], legacy: 'Hidden Virus', ruled: 'Hidden Pathogen' },
  {
    table: 'DZINFO',
    path: ['Diphtheria', 'c'],
    legacy:
      'A grey membrane chokes the throat, and its TOXIN attacks the heart. The toxin is pre-formed — it poisons you directly.',
    ruled:
      'A grey membrane covers the throat. Left alone, the bacteria release a TOXIN that attacks the heart.',
  },
  {
    table: 'DZINFO',
    path: ['Diphtheria', 'r'],
    legacy: 'ANTITOXIN — antibodies. No cell can eat a toxin.',
    ruled: 'Coat and engulf the bacteria early. Once the toxin is out, only ANTITOXIN stops it.',
  },
  {
    table: 'DZINFO',
    path: ['Rabies', 'p'],
    legacy: 'Vaccinate dogs. After a bite: wash it, and get the vaccine IMMEDIATELY.',
    ruled:
      'Vaccinate dogs. Wash any bite or scratch with soap and running water for 15 minutes, then see a doctor at once.',
  },
  {
    table: 'DZINFO',
    path: ['Rabies', 'r'],
    legacy: 'Post-exposure vaccine works BEFORE symptoms start. After that, nothing does.',
    ruled:
      'The doctor decides by the kind of exposure. A lick on unbroken skin needs no vaccine. A graze that does not bleed needs the vaccine. A bite or scratch that bleeds needs the vaccine and immunoglobulin. It works only BEFORE symptoms start.',
  },
  {
    table: 'DZINFO',
    path: ['Human papillomavirus', 'p'],
    legacy:
      'The HPV VACCINE — the first vaccine that prevents a cancer. India began rolling it out nationally; it works best given before exposure.',
    ruled:
      'The HPV VACCINE protects against the types that cause most cervical cancer. India began rolling it out nationally; it works best given before exposure.',
  },
  {
    table: 'DZINFO',
    path: ['Human papillomavirus', 'r'],
    legacy:
      'No antiviral. Screening catches early changes. This is the clearest case in the whole deck of a vaccine stopping a cancer before it starts.',
    ruled:
      'No antiviral. Screening catches early changes. Like the Hepatitis B vaccine before it, this vaccine stops a cancer before it starts.',
  },
  {
    table: 'DZINFO',
    path: ['Brucellosis', 'd'],
    legacy: "Traced to goat's milk by David Bruce, 1887.",
    ruled:
      "Found by David Bruce in 1887, in soldiers with Malta fever. Goat's milk was shown to be the source in 1905, by Themistocles Zammit.",
  },
  {
    table: 'DZINFO',
    path: ['Tuberculosis', 'c'],
    legacy: 'Chronic cough, weight loss, night sweats. Can lie dormant for YEARS.',
    ruled:
      'Cough for two weeks or more, fever, weight loss, night sweats. Can lie dormant for YEARS.',
  },
  {
    table: 'DZINFO',
    path: ['Hand-foot-and-mouth', 'w'],
    legacy: 'Worldwide; common in schools.',
    ruled: 'Worldwide; most common in children under 5, and spreads fast in playschools.',
  },
  {
    table: 'DZINFO',
    path: ['Snake venom', 'r'],
    legacy: 'ANTIVENOM — borrowed antibodies. PASSIVE immunity: instant, but temporary.',
    ruled:
      'A snakebite needs a hospital straight away. Keep the person still. ANTIVENOM. Borrowed antibodies. PASSIVE immunity: instant, but temporary.',
  },
  // Queue Q18, 6 December 2026 (docs/DEVIATIONS.md #18): transfusion malaria arrives already in the
  // blood, as the medical students said (docs/LOOK_PLAN.md §41), and the card says what it now does.
  {
    table: 'DZINFO',
    path: ['Transfusion malaria', 'c'],
    legacy: 'It SKIPS the mosquito and skips the tissues. It goes directly to the liver.',
    ruled:
      'It SKIPS the mosquito and the liver. The parasites arrive already inside red blood cells, so there is no liver stage and nothing hides there to come back later.',
  },
];
const RULED_ADDED: readonly { table: string; key: string }[] = [
  { table: 'DZINFO', key: 'Anthrax toxin' },
  { table: 'DZSTATS', key: 'Anthrax toxin' },
  // Queue Q23 (17 December 2026): the cards a pack brings beyond today's deck, each with its
  // library text, its fact and its stats. Legacy has none of them.
  // A fact is optional: since queue Q32 (18 December 2026) a card has one only where there is a
  // fact worth telling, as Anthrax toxin has none.
  ...content.DECK_MORE.flatMap((c) =>
    ['DZINFO', 'DZSTATS', ...(c.dz in content.FACT ? ['FACT'] : [])].map((table) => ({
      table,
      key: c.dz,
    })),
  ),
];
/** A copy of a table without one of its keys. */
function without(table: unknown, key: string): unknown {
  const copy = JSON.parse(JSON.stringify(table)) as Record<string, unknown>;
  delete copy[key];
  return copy;
}

/** The value at a path of keys, and a copy of a table with that value replaced. */
const valueAt = (table: unknown, path: readonly string[]): unknown =>
  path.reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], table);
function withValue(table: unknown, path: readonly string[], value: string): unknown {
  const copy = JSON.parse(JSON.stringify(table)) as Record<string, unknown>;
  const last = path[path.length - 1] ?? '';
  const parent = valueAt(copy, path.slice(0, -1)) as Record<string, unknown>;
  parent[last] = value;
  return copy;
}

describe('C3: extracted UI content matches v2_ui.html (exactly, or up to punctuation for prose)', () => {
  for (const [ours, theirs] of Object.entries(TABLES)) {
    const loose = PROSE_TABLES.has(ours);
    it(`${ours} — same values, same key order${loose ? ', up to punctuation' : ''}`, () => {
      // A value changed by ruling is put back to legacy's for the comparison, so that the rest of
      // its table is still held exactly; the ruled value itself is held by the test below.
      const kept = RULED_ADDED.filter((r) => r.table === ours).reduce<unknown>(
        (table, r) => without(table, r.key),
        at(ours),
      );
      const asLegacy = RULED_VALUES.filter((r) => r.table === ours).reduce<unknown>(
        (table, r) => withValue(table, r.path, r.legacy),
        kept,
      );
      const mine = loose ? upToPunctuation(asLegacy) : asLegacy;
      const legacy = loose ? upToPunctuation(legacyUiTable(theirs)) : legacyUiTable(theirs);
      expect(canonical(mine)).toBe(canonical(legacy));
    });
  }

  for (const r of RULED_VALUES) {
    it(`${r.table}.${r.path.join('.')} — changed by ruling, and only as ruled`, () => {
      const ours = valueAt(at(r.table), r.path);
      if (ours !== r.ruled)
        throw new Error(
          `A RULED LABEL IS NOT WHAT WAS RULED: ${r.table}.${r.path.join('.')} is "${String(ours)}", ruled "${r.ruled}"`,
        );
      expect(valueAt(legacyUiTable(TABLES[r.table] ?? r.table), r.path)).toBe(r.legacy);
    });
  }

  for (const r of RULED_ADDED) {
    it(`${r.table}.${r.key} — added by ruling, and not in legacy`, () => {
      expect(valueAt(at(r.table), [r.key]), 'A RULED RECORD IS NOT IN THE PACK').toBeDefined();
      expect(valueAt(legacyUiTable(TABLES[r.table] ?? r.table), [r.key])).toBeUndefined();
    });
  }
});

describe('C3 CONTROL: the loosened pin still catches everything but punctuation', () => {
  const legacyInfo = legacyUiTable('DZINFO') as Record<string, Record<string, string>>;
  const [dz, fields] = Object.entries(legacyInfo).find(([, f]) =>
    Object.values(f).some((v) => v.includes('—')),
  ) as [string, Record<string, string>];
  const field = Object.keys(fields).find((k) => fields[k]?.includes('—')) as string;

  it('found a legacy string with a dash to mutate (vacuity guard)', () => {
    expect(dz).toBeDefined();
    expect(field).toBeDefined();
  });

  it('mustPass: a dash-only rewrite of a legacy string is still parity', () => {
    const original = fields[field] as string;
    const rewritten = sweepDashes(original);
    expect(rewritten).not.toBe(original);
    expect(skeleton(rewritten)).toBe(skeleton(original));
  });

  it('mustFail: one changed letter in the same string breaks parity', () => {
    const original = fields[field] as string;
    const m = /\p{L}/u.exec(original) as RegExpExecArray;
    const i = m.index;
    const swapped =
      original.slice(0, i) + (original[i] === 'x' ? 'y' : 'x') + original.slice(i + 1);
    expect(skeleton(swapped)).not.toBe(skeleton(original));
  });

  it('mustFail: a dropped word breaks parity', () => {
    const original = fields[field] as string;
    const dropped = original.replace(/\p{L}+\s*/u, '');
    expect(skeleton(dropped)).not.toBe(skeleton(original));
  });
});

describe('C3: the geometry tables retired from legacy parity (FINDINGS #49)', () => {
  for (const name of GEOMETRY_RETIRED_FROM_PARITY) {
    it(`${name} — still present, and still different from v2_ui.html`, () => {
      const v = at(name);
      expect(v, `${name} is gone from the content pack`).toBeDefined();
      expect(JSON.stringify(v).length).toBeGreaterThan(2);
      // Equal again would mean the retirement is stale: re-pin it in TABLES instead.
      expect(canonical(v), `${name} equals legacy again — move it back into TABLES`).not.toBe(
        canonical(legacyUiTable(name)),
      );
    });
  }
});

/**
 * THE INTEGER-KEY QUESTION, which the C0 probe flagged and left as an assumption.
 *
 * JavaScript orders an object's own keys with the INTEGER-LIKE ones first, ascending, ahead of
 * the string keys in insertion order. `BRANCH` and `ROUTE` are the only place in the whole
 * content where keys are integer-like — `"1"`, `"2"`, … — so they are the only place key order
 * is NOT simply preserved-by-insertion.
 *
 * Nothing observable moves, because within each of those objects EVERY key is integer-like and
 * they are already ascending. But "already ascending" is a property that happens to hold, not
 * one anything enforces — the same shape as the worm safeguard in docs/FINDINGS.md #14, which
 * holds by placement rather than by intent. So it is asserted here rather than assumed.
 *
 * What would break it: a step numbered `"01"`, or a non-numeric key like `"lymph"` mixed in.
 * Either would put the keys in an order that is no longer the order they were written in, and
 * the SVG board would draw the branch in the wrong sequence.
 */
describe('C3: the one place in the content with integer-like keys', () => {
  const intLike = (k: string): boolean => String(Math.trunc(Number(k))) === k && Number(k) >= 0;

  const stepMaps: [string, Record<string, Record<string, unknown>>][] = [
    ['BRANCH', content.BRANCH as unknown as Record<string, Record<string, unknown>>],
    ['ROUTE', content.ROUTE as unknown as Record<string, Record<string, unknown>>],
    // The full-body board's own steps (docs/LOOK_PLAN.md §83), held to the same three rules.
    [
      'FULL_GEOMETRY.BRANCH',
      content.FULL_GEOMETRY.BRANCH as unknown as Record<string, Record<string, unknown>>,
    ],
    [
      'FULL_GEOMETRY.ROUTE',
      content.FULL_GEOMETRY.ROUTE as unknown as Record<string, Record<string, unknown>>,
    ],
  ];

  for (const [name, table] of stepMaps) {
    it(`${name}: every step key is integer-like, so none can jump the queue`, () => {
      // A MIXED object is the dangerous case: string keys would be pushed after the integers
      // regardless of where they were written.
      for (const [outer, steps] of Object.entries(table)) {
        const keys = Object.keys(steps);
        expect(
          keys.every(intLike),
          `${name}.${outer} has a non-integer key: ${keys.join(',')}`,
        ).toBe(true);
      }
    });

    it(`${name}: step keys are 1..n with no gaps, ascending`, () => {
      for (const [outer, steps] of Object.entries(table)) {
        const keys = Object.keys(steps);
        const expected = keys.map((_, i) => String(i + 1));
        expect(keys, `${name}.${outer}`).toEqual(expected);
      }
    });

    it(`${name}: canonical order survives a JSON round trip`, () => {
      // The actual property at stake, tested end to end rather than by reasoning about it.
      expect(canonical(JSON.parse(JSON.stringify(table)))).toBe(canonical(table));
    });
  }

  it('no OTHER table in the content has integer-like keys', () => {
    // If one ever appears, this fails and someone has to think about ordering rather than
    // discovering it from a board drawn in the wrong sequence.
    const found: string[] = [];
    const walk = (path: string, v: unknown): void => {
      if (v === null || typeof v !== 'object' || v instanceof Set) return;
      if (Array.isArray(v)) return;
      const keys = Object.keys(v as object);
      if (keys.some(intLike)) found.push(path);
      for (const k of keys) walk(`${path}.${k}`, (v as Record<string, unknown>)[k]);
    };
    for (const [k, v] of Object.entries(content)) {
      if (k === 'BRANCH' || k === 'ROUTE') continue;
      if (k === 'FULL_GEOMETRY') {
        for (const [fk, fv] of Object.entries(v as object)) {
          if (fk !== 'BRANCH' && fk !== 'ROUTE') walk(`${k}.${fk}`, fv);
        }
        continue;
      }
      if (typeof v !== 'function') walk(k, v);
    }
    expect(found).toEqual([]);
  });
});

/**
 * RNAME and RESIDENT_NAME are two copies of the same seven strings.
 *
 * Legacy carries both — `RESIDENT_NAME` in the engine, `RNAME` in the UI — so the port carries
 * both, and Phase 2 collapses them when the UI stops reading its own. Until then the only thing
 * keeping them equal is that nobody has edited one, which is not a mechanism.
 */
describe('C3: the duplicated label tables agree', () => {
  it('RNAME is byte-identical to RESIDENT_NAME, for the organs the board draws', () => {
    // RNAME is a label of the board, so it names the board's organs; RESIDENT_NAME also names an
    // organ the engine plays before the board draws it (queue Q21: the Skin; Q24: the Gut; Q25: the tract; Q28: the Eyes). Only that may differ.
    const onBoard = Object.fromEntries(
      Object.entries(content.RESIDENT_NAME).filter(([o]) =>
        content.ALL_ORGANS.includes(o as never),
      ),
    );
    expect(canonical(content.RNAME)).toBe(canonical(onBoard));
    expect(
      Object.keys(content.RESIDENT_NAME).filter((o) => !content.ALL_ORGANS.includes(o as never)),
    ).toEqual(['skin', 'gut', 'tract', 'eyes', 'bones', 'mouth', 'ears', 'muscles', 'throat']);
  });

  it('UM cell names agree with CNAME, for the six cells CNAME covers', () => {
    // CNAME has no eosinophil entry in legacy; that asymmetry is preserved, so compare only
    // the keys CNAME actually has rather than asserting a completeness legacy does not have.
    for (const [cell, name] of Object.entries(content.CNAME)) {
      const um = (content.UM as unknown as Record<string, { n: string }>)[cell];
      expect(um?.n, `UM.${cell}`).toBe(name);
    }
  });
});
