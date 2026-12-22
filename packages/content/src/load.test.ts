/**
 * The pack loader and its schema.
 *
 * TWO JOBS, and the second is the one that makes the first mean anything:
 *
 *   1. The bundled pack loads and is what the engine expects.
 *   2. A MALFORMED pack is REJECTED. A validator nobody has watched reject something is
 *      indistinguishable from no validator at all — and this project has found that exact
 *      shape of vacuous pass eight times (tests/equivalence/README.md, "things that will bite
 *      you", rule 2). So every schema rule that matters is exercised against a pack that
 *      breaks it.
 *
 * The negative cases build a corrupted copy of the REAL pack rather than a toy object, so they
 * cannot drift into testing a schema the product does not use.
 */

import { describe, expect, it } from 'vitest';

import * as pack from './load.js';
import { BoardPackS, boardPackSchema, RulesPackS } from './schema.js';

import boardJson from './rules/board.json';
import deckJson from './rules/deck.json';
import eventsJson from './rules/events.json';
import familiesJson from './rules/families.json';
import invadersJson from './rules/invaders.json';
import packJson from './rules/pack.json';
import tropismJson from './rules/tropism.json';
import tuningJson from './rules/tuning.json';
import derivedJson from './rules/derived.json';

import anatomyJson from './board/anatomy.json';
import geometryJson from './board/geometry.json';
import regionsJson from './board/regions.json';
import diseasesJson from './diseases/diseases.json';
import whyJson from './diseases/why.json';
import cellsJson from './labels/cells.json';
import labelsJson from './labels/labels.json';

/** A deep, mutable copy of exactly what load.ts assembles. */
const rawPack = (): Record<string, unknown> =>
  JSON.parse(
    JSON.stringify({
      ...packJson,
      ...boardJson,
      ...deckJson,
      ...eventsJson,
      ...familiesJson,
      ...invadersJson,
      ...tropismJson,
      ...tuningJson,
    }),
  ) as Record<string, unknown>;

describe('the bundled pack loads', () => {
  it('validates as it ships', () => {
    expect(() => RulesPackS.parse(rawPack())).not.toThrow();
  });

  it('carries its stamp', () => {
    expect(pack.PACK_ID).toBe('immunity-wars-core');
    expect(pack.PACK_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pack.RULES_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('rebuilds NOT_ALIVE as a Set — the one table JSON cannot hold', () => {
    expect(pack.NOT_ALIVE).toBeInstanceOf(Set);
    expect(pack.NOT_ALIVE.has('toxin')).toBe(true);
    expect(pack.NOT_ALIVE.has('venom')).toBe(true);
    expect(pack.NOT_ALIVE.has('bacteria')).toBe(false);
  });
});

/**
 * KEY ORDER SURVIVES THE LOADER.
 *
 * load.ts discards Zod's return value precisely so it cannot reorder anything. This is the test
 * that would fail if someone "tidied" `RulesPackS.parse(raw)` into `return RulesPackS.parse(raw)`
 * — measured, not assumed: z.object rebuilds in SCHEMA order and z.record with a key enum
 * rebuilds in ENUM order.
 */
describe('the loader does not rebuild the tables', () => {
  it('TROPISM key order is the JSON key order — it feeds rollOrgan', () => {
    const fromJson = Object.keys(
      (tropismJson as unknown as { TROPISM: Record<string, unknown> }).TROPISM,
    );
    expect(Object.keys(pack.TROPISM)).toEqual(fromJson);
  });

  it('FAM_KEYS order is unchanged — it feeds the kidney antibody leak', () => {
    expect([...pack.FAM_KEYS]).toEqual(['ENV', 'NAK', 'EXB', 'ICB', 'TOX', 'EUK']);
  });

  it('ORGANS key order is the JSON key order, not the schema enum order', () => {
    // The schema's OrganKeyS enum starts heart,lungs,liver,marrow,brain,... and so does the
    // JSON, so this test would pass by luck on order alone. Compare against the FILE.
    const fromJson = Object.keys(
      (boardJson as unknown as { ORGANS: Record<string, unknown> }).ORGANS,
    );
    expect(Object.keys(pack.ORGANS)).toEqual(fromJson);
  });

  it('every table is the SAME OBJECT as its JSON module, not a copy', () => {
    // The strongest form: if Zod's output were being returned, these would be equal but not
    // identical. Same argument as the engine/content identity test in exports.test.ts.
    expect(pack.ORGANS).toBe((boardJson as unknown as { ORGANS: unknown }).ORGANS);
    expect(pack.DECK_MASTER).toBe((deckJson as unknown as { DECK_MASTER: unknown }).DECK_MASTER);
    expect(pack.TROPISM).toBe((tropismJson as unknown as { TROPISM: unknown }).TROPISM);
    expect(pack.FLAGS).toBe((tuningJson as unknown as { FLAGS: unknown }).FLAGS);
  });
});

/**
 * THE NEGATIVE CASES. Each corrupts the real pack in one way and expects a throw.
 *
 * `it.each` over a table so adding a rule to the schema without a rejection case for it is
 * visibly a gap rather than an oversight.
 */
describe('a malformed pack is rejected', () => {
  const corrupt = (fn: (p: Record<string, unknown>) => void): (() => unknown) => {
    const p = rawPack();
    fn(p);
    return () => RulesPackS.parse(p);
  };

  const cases: [string, (p: Record<string, unknown>) => void][] = [
    ['a missing table', (p) => delete p['TROPISM']],
    ['an unknown table (typo) — strictObject, not silently stripped', (p) => (p['TROPSIM'] = {})],
    [
      'an unknown key inside a card',
      (p) => ((p['DECK_MASTER'] as Record<string, unknown>[])[0]!['sneaky'] = true),
    ],
    [
      'a card with an invalid invader type',
      (p) => ((p['DECK_MASTER'] as Record<string, unknown>[])[0]!['type'] = 'gremlin'),
    ],
    [
      'a card with an invalid lane',
      (p) => ((p['DECK_MASTER'] as Record<string, unknown>[])[0]!['lane'] = 'earlobe'),
    ],
    [
      'a card with an empty disease name',
      (p) => ((p['DECK_MASTER'] as Record<string, unknown>[])[0]!['dz'] = ''),
    ],
    ['an empty deck', (p) => (p['DECK_MASTER'] = [])],
    [
      'an organ that is not a real organ',
      (p) => ((p['ORGANS'] as Record<string, unknown>)['spleeen'] = {}),
    ],
    [
      'an organ with a missing field',
      (p) => delete (p['ORGANS'] as Record<string, Record<string, unknown>>)['brain']!['bio'],
    ],
    [
      'an organ with zero integrity',
      (p) => ((p['ORGANS'] as Record<string, Record<string, unknown>>)['brain']!['integrity'] = 0),
    ],
    [
      'a tropism naming an organ that does not exist',
      (p) => ((p['TROPISM'] as Record<string, unknown>)['Influenza'] = ['pancreas']),
    ],
    [
      'a tropism with an empty organ list',
      (p) => ((p['TROPISM'] as Record<string, unknown>)['Influenza'] = []),
    ],
    [
      'a FAMILY value that is not one of the six antigen classes',
      (p) => ((p['FAMILY'] as Record<string, unknown>)['Influenza'] = 'ZZZ'),
    ],
    [
      'a family colour that is not a hex code',
      (p) =>
        ((p['FAMILIES'] as Record<string, Record<string, unknown>>)['ENV']!['col'] = 'reddish'),
    ],
    [
      'a SPAWN_TABLE row that is not six faces of a d6',
      (p) => ((p['SPAWN_TABLE'] as Record<string, unknown>)['hard'] = [1, 2, 3]),
    ],
    ['a missing difficulty', (p) => delete (p['DIFF'] as Record<string, unknown>)['hard']],
    ['a REINFECT_PC above 1', (p) => (p['REINFECT_PC'] = 1.5)],
    ['a non-integer tuning constant', (p) => (p['VACCINE_COST'] = 2.5)],
    ['a negative tuning constant', (p) => (p['WORM_MAX_PER_GAME'] = -1)],
    ['a missing feature flag', (p) => delete (p['FLAGS'] as Record<string, unknown>)['worms']],
    [
      'an unknown feature flag',
      (p) => ((p['FLAGS'] as Record<string, unknown>)['telepathy'] = true),
    ],
    ['a malformed pack version', (p) => (p['packVersion'] = 'v1')],
    ['a missing rulesVersion', (p) => delete p['rulesVersion']],
    ['a NOT_ALIVE entry that is not an invader type', (p) => (p['NOT_ALIVE'] = ['toxin', 'ghost'])],
  ];

  it.each(cases)('rejects %s', (_label, mutate) => {
    expect(corrupt(mutate)).toThrow();
  });

  /**
   * THE COMPLETENESS CHECK — docs/DEVIATIONS.md #5, fixing docs/FINDINGS.md #13.
   *
   * Every card needs a FAMILY entry or an explicit NOVEL_ANTIGENS exemption. These are the arms
   * that make that real rather than aspirational.
   */
  it('rejects a card with no FAMILY entry and no exemption', () => {
    expect(
      corrupt((p) => {
        (p['DECK_MASTER'] as Record<string, unknown>[]).push({
          dz: 'Mystery Plague',
          type: 'bacteria',
          lane: 'nose',
        });
      }),
    ).toThrow(/no FAMILY entry and is not listed in NOVEL_ANTIGENS/);
  });

  it('rejects removing a FAMILY entry that a card depends on', () => {
    expect(
      corrupt((p) => {
        delete (p['FAMILY'] as Record<string, unknown>)['Influenza'];
      }),
    ).toThrow(/no FAMILY entry/);
  });

  it('rejects an exemption for a card that is not in the deck', () => {
    expect(
      corrupt((p) => {
        (p['NOVEL_ANTIGENS'] as string[]).push('Pathogen Y');
      }),
    ).toThrow(/is not a card in the deck/);
  });

  it('rejects a disease that is BOTH exempted and classed — pick one', () => {
    expect(
      corrupt((p) => {
        (p['FAMILY'] as Record<string, unknown>)['Pathogen X'] = 'EXB';
      }),
    ).toThrow(/ALSO has a FAMILY entry/);
  });

  /*
   * Queue Q22: a disease's real organs stand beside a TROPISM row, and name an organ beyond
   * today's board, so that today's game never reads them.
   */
  it('rejects real organs for a disease with no TROPISM row', () => {
    expect(
      corrupt((p) => {
        (p['TROPISM_REAL'] as Record<string, unknown>)['Not a disease'] = ['skin'];
      }),
    ).toThrow(/no TROPISM row to stand in for them/);
  });

  it("rejects real organs that are all on today's board", () => {
    expect(
      corrupt((p) => {
        (p['TROPISM_REAL'] as Record<string, unknown>)['Ringworm'] = ['lungs', 'brain'];
      }),
    ).toThrow(/would change today's game/);
  });

  it('accepts real organs beside a board organ, as Leprosy has', () => {
    const p = rawPack();
    expect((p['TROPISM_REAL'] as Record<string, unknown>)['Leprosy']).toEqual(['skin', 'brain']);
    expect(() => RulesPackS.parse(p)).not.toThrow();
  });

  it('accepts the shipped pack, where Pathogen X is exempted and nothing else is', () => {
    const p = rawPack();
    expect(p['NOVEL_ANTIGENS']).toEqual(['Pathogen X']);
    expect(() => RulesPackS.parse(p)).not.toThrow();
  });

  it('the corruption helper does not itself invalidate the pack', () => {
    // Guards the negative suite from the failure it exists to prevent: if rawPack() produced
    // something invalid, every case above would "pass" while testing nothing at all.
    expect(() => RulesPackS.parse(rawPack())).not.toThrow();
  });
});

/**
 * THE BOARD PACK — geometry, and the cross-checks that are the point of C3.
 *
 * `geometry.json` is the single source for the on-screen SVG board and the printed A2 artwork.
 * These are what stop it drifting from the rules it draws.
 */
describe('the board pack', () => {
  const rawBoard = (): Record<string, unknown> =>
    JSON.parse(
      JSON.stringify({
        ...packJson,
        ...geometryJson,
        ...regionsJson,
        ...anatomyJson,
        ...diseasesJson,
        ...whyJson,
        ...derivedJson,
        ...labelsJson,
        ...cellsJson,
      }),
    ) as Record<string, unknown>;

  const corruptBoard = (fn: (p: Record<string, unknown>) => void): (() => unknown) => {
    const p = rawBoard();
    fn(p);
    return () => BoardPackS.parse(p);
  };

  it('validates as it ships', () => {
    expect(() => BoardPackS.parse(rawBoard())).not.toThrow();
  });

  /** THE CELL CARDS (P2.5 item 12): one entry per rules cell, nothing else, no empty prose. */
  it('rejects a cell card for a cell the rules do not list', () => {
    expect(
      corruptBoard((p) => {
        (p['CELL_CARDS'] as Record<string, unknown>)['osteoclast'] = {};
      }),
    ).toThrow(/osteoclast/);
  });

  it('rejects a missing cell card entry', () => {
    expect(
      corruptBoard((p) => {
        delete (p['CELL_CARDS'] as Record<string, unknown>)['helper'];
      }),
    ).toThrow(/helper/);
  });

  it('rejects a cell card field that is an empty string', () => {
    expect(
      corruptBoard((p) => {
        (p['CELL_CARDS'] as Record<string, Record<string, unknown>>)['bcell']!['role'] = '';
      }),
    ).toThrow();
  });

  /**
   * THE ANATOMICAL LAYOUT (P2.5 item 12). The same discipline as the geometry: an organ the
   * rules know must have a position, a position must name a real organ, and every position
   * must be inside the frame it is authored against. Each rule is made to fire once here.
   */
  it('rejects an anatomy that gives a rules organ no position', () => {
    expect(
      corruptBoard((p) => {
        delete (p['ANATOMY_POS'] as Record<string, unknown>)['spleen'];
      }),
    ).toThrow(/spleen/);
  });

  it('rejects an anatomy that places an organ the rules do not list', () => {
    expect(
      corruptBoard((p) => {
        (p['ANATOMY_POS'] as Record<string, unknown>)['pancreas'] = { x: 100, y: 250 };
      }),
    ).toThrow(/pancreas/);
  });

  it('rejects an anatomy position outside the frame', () => {
    expect(
      corruptBoard((p) => {
        (p['ANATOMY_POS'] as Record<string, Record<string, number>>)['brain']!['y'] = 9999;
      }),
    ).toThrow(/frame/);
  });

  it('rejects an anatomy that gives a rules route no entry position', () => {
    expect(
      corruptBoard((p) => {
        delete (p['ANATOMY_ENTRY'] as Record<string, unknown>)['bite'];
      }),
    ).toThrow(/bite/);
  });

  it('rejects an entry position outside the frame', () => {
    expect(
      corruptBoard((p) => {
        (p['ANATOMY_ENTRY'] as Record<string, Record<string, number>>)['gut']!['x'] = -5;
      }),
    ).toThrow(/frame/);
  });

  // The frame is a size and nothing else: it named a picture until that picture was removed
  // (2 October 2026), and a name for a file that does not exist must not come back unnoticed.
  it('rejects a frame that names a picture', () => {
    expect(
      corruptBoard((p) => {
        (p['FRAME'] as Record<string, unknown>)['asset'] = 'frame/body';
      }),
    ).toThrow(/asset/);
  });

  it('rejects a frame with no size', () => {
    expect(
      corruptBoard((p) => {
        (p['FRAME'] as Record<string, unknown>)['w'] = 0;
      }),
    ).toThrow();
  });

  /**
   * PHYSICAL/DIGITAL PARITY. CLAUDE.md makes this a hard rule, and until C3 nothing enforced it:
   * the printed board and the app were two independent copies of the same numbers.
   *
   * The Heart is the case that makes it real. It is the ONLY organ with a 2-step branch
   * (docs/FINDINGS.md #15), so it is precisely the one a future edit gets right in one file and
   * wrong in the other.
   */
  it('rejects geometry that draws more branch steps than the rules allow', () => {
    expect(
      corruptBoard((p) => {
        const branch = p['BRANCH'] as Record<string, Record<string, unknown>>;
        branch['heart']!['3'] = { x: 100, y: 100 }; // Heart is branch 2, not 3
      }),
    ).toThrow(/branch/i);
  });

  it('rejects geometry that draws fewer branch steps than the rules allow', () => {
    expect(
      corruptBoard((p) => {
        const branch = p['BRANCH'] as Record<string, Record<string, unknown>>;
        delete branch['brain']!['3']; // Brain is branch 3 — the number this project exists to protect
      }),
    ).toThrow(/branch/i);
  });

  it('rejects a route drawn with the wrong number of steps', () => {
    expect(
      corruptBoard((p) => {
        const route = p['ROUTE'] as Record<string, Record<string, unknown>>;
        delete route['blood']!['3']; // Blood is length 3 — short on purpose, a needle bypasses tissue
      }),
    ).toThrow(/route/i);
  });

  it('rejects a coordinate outside the viewBox', () => {
    expect(
      corruptBoard((p) => {
        (p['ORGAN_POS'] as Record<string, Record<string, number>>)['heart']!['x'] = 99999;
      }),
    ).toThrow(/viewBox/);
  });

  it('rejects a negative coordinate', () => {
    expect(
      corruptBoard((p) => {
        (p['HUB'] as Record<string, number>)['y'] = -1;
      }),
    ).toThrow(/viewBox/);
  });

  it('rejects a step key that is not a positive integer', () => {
    expect(
      corruptBoard((p) => {
        const branch = p['BRANCH'] as Record<string, Record<string, unknown>>;
        branch['brain']!['lymph'] = { x: 10, y: 10 };
      }),
    ).toThrow();
  });

  it('rejects an unknown region', () => {
    expect(
      corruptBoard((p) => {
        (p['REGIONS'] as Record<string, unknown>)['pancreas'] = { cx: 1, cy: 1, scale: 1 };
      }),
    ).toThrow();
  });

  it('rejects a disease stat outside 1..5', () => {
    expect(
      corruptBoard((p) => {
        (p['DZSTATS'] as Record<string, unknown[]>)['Influenza']![0] = 9;
      }),
    ).toThrow();
  });

  it('rejects an unknown rarity label', () => {
    expect(
      corruptBoard((p) => {
        (p['DZSTATS'] as Record<string, unknown[]>)['Influenza']![4] = 'Mythic';
      }),
    ).toThrow();
  });

  it('rejects a DZINFO entry missing one of its five fields', () => {
    expect(
      corruptBoard((p) => {
        delete (p['DZINFO'] as Record<string, Record<string, unknown>>)['Influenza']!['p'];
      }),
    ).toThrow();
  });

  /**
   * The organ/route EXISTENCE drift, as opposed to the step-count drift above.
   *
   * These use the injected form so the rules side can be doctored. That injection exists
   * precisely so these two arms are reachable from a test instead of being dead defensive code
   * — see the note on `boardPackSchema` in schema.ts.
   */
  it('rejects geometry drawing a branch for an organ the rules do not list', () => {
    const rulesMissingBrain = { heart: { branch: 2 }, lungs: { branch: 3 } };
    const schema = boardPackSchema(rulesMissingBrain, {
      nose: { len: 5 },
      gut: { len: 5 },
      contact: { len: 5 },
      wound: { len: 5 },
      bite: { len: 5 },
      blood: { len: 3 },
    });
    expect(() => schema.parse(rawBoard())).toThrow(/does not list as an organ/);
  });

  it('rejects geometry drawing a route the rules do not list', () => {
    const schema = boardPackSchema(
      {
        heart: { branch: 2 },
        lungs: { branch: 3 },
        liver: { branch: 3 },
        marrow: { branch: 3 },
        brain: { branch: 3 },
        spleen: { branch: 3 },
        kidneys: { branch: 3 },
      },
      { nose: { len: 5 } },
    );
    expect(() => schema.parse(rawBoard())).toThrow(/does not list as a route/);
  });

  /* The full-body board (docs/LOOK_PLAN.md §83) is held to the rules as today's board is. */
  it('rejects a full-body branch drawn with the wrong number of steps', () => {
    expect(
      corruptBoard((p) => {
        const full = p['FULL'] as Record<string, Record<string, Record<string, unknown>>>;
        delete full['BRANCH']!['throat']!['2'];
      }),
    ).toThrow(/branch steps but the rules give throat branch 2/);
  });

  it('rejects a full-body point outside the canvas', () => {
    expect(
      corruptBoard((p) => {
        const full = p['FULL'] as Record<string, Record<string, Record<string, number>>>;
        full['CHIP_POS']!['skin']!['x'] = 9999;
      }),
    ).toThrow(/FULL|viewBox/);
  });

  it('rejects a full-body board that leaves out an organ the rules have', () => {
    expect(
      corruptBoard((p) => {
        const full = p['FULL'] as Record<string, Record<string, unknown>>;
        delete full['ORGAN_POS']!['muscles'];
      }),
    ).toThrow();
  });

  it('the board corruption helper does not itself invalidate the pack', () => {
    expect(() => BoardPackS.parse(rawBoard())).not.toThrow();
  });
});

/**
 * THE UI CATALOGUE VALIDATOR, controlled both ways. It had never fired: the coverage gate
 * listed its throw as unreachable, which is the definition of a check not known to work.
 */
describe('UI_I18N_EN: every non-$ key maps to a string', () => {
  it('mustFail — a non-string value throws, naming the key', () => {
    const raw: Record<string, unknown> = { ...(pack.UI_I18N_EN as Record<string, unknown>) };
    raw['title.name'] = 42;
    expect(() => pack.buildUiCatalogue(raw)).toThrow(/title.name is not a string/);
  });

  it('mustPass — the committed catalogue builds, $-keys dropped, nothing else lost', () => {
    const built = pack.buildUiCatalogue({ $meta: { note: 'ignored' }, ...pack.UI_I18N_EN });
    expect(Object.keys(built)).not.toContain('$meta');
    expect(built).toEqual(pack.UI_I18N_EN);
    expect(Object.keys(built).length).toBeGreaterThan(50);
  });
});
