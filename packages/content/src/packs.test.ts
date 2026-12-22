/**
 * THE PACKS AND THE MODES, AS FILES (docs/LOOK_PLAN.md section 52).
 *
 * `packs/packs.json` shares out everything the game holds: every disease, cell, organ, way in,
 * antigen class, crisis and rare event belongs to exactly one pack, and every mechanic and medicine
 * this rules version plays is in exactly one. `packs/modes.json` says which packs each way to play
 * plays. Each rule they are held to when the content loads is made to fire here, and the rules
 * are also required to PASS on purpose: a second pack that brings a new row of its own is
 * accepted, so the check is not one that refuses every pack but the core.
 */
import { describe, expect, it } from 'vitest';

import { DECK_MORE, MODES, PACKS } from './index.js';
import uiEn from './i18n/en/ui.json';
import modesJson from './packs/modes.json';
import packsJson from './packs/packs.json';
import { PacksAndModesS, packsSchema, type PackTables } from './schema.js';

type Brings = Record<
  | 'diseases'
  | 'cells'
  | 'organs'
  | 'routes'
  | 'classes'
  | 'events'
  | 'rareEvents'
  | 'medicines'
  | 'mechanics',
  string[]
>;
interface Pack {
  id: string;
  access: string;
  rules: string;
  needs: string[];
  brings: Brings;
}
interface Packs {
  $meta: { note: string };
  MECHANICS: string[];
  MEDICINES: string[];
  PACKS: Pack[];
}
interface Mode {
  id: string;
  kind: string;
  packs: string[];
  players: string[];
  choose: boolean;
}
interface Modes {
  $meta: { note: string };
  MODES: Mode[];
}
const copy = <T>(x: unknown): T => JSON.parse(JSON.stringify(x)) as T;
const parse = (packs: Packs, modes: Modes = copy<Modes>(modesJson)): unknown =>
  PacksAndModesS.parse({ packs, modes });
/** The messages the load gives for a corrupted pair, joined: empty when it loads. */
const corrupt = (fn: (p: Packs, m: Modes) => void): string => {
  const p = copy<Packs>(packsJson);
  const m = copy<Modes>(modesJson);
  fn(p, m);
  const r = PacksAndModesS.safeParse({ packs: p, modes: m });
  return r.success ? '' : r.error.issues.map((i) => i.message).join('\n');
};
const core = (p: Packs): Pack => {
  const c = p.PACKS.find((x) => x.id === 'core');
  if (!c) throw new Error('there is no core pack: this test is aimed at nothing');
  return c;
};
const emptyPack = (id: string): Pack => ({
  id,
  access: 'locked',
  rules: '4.3.0',
  needs: ['core'],
  brings: {
    diseases: [],
    cells: [],
    organs: [],
    routes: [],
    classes: [],
    events: [],
    rareEvents: [],
    medicines: [],
    mechanics: [],
  },
});

describe('the packs as they ship', () => {
  it('validate', () => {
    expect(() => parse(copy<Packs>(packsJson))).not.toThrow();
  });

  it("are the core, free and today's whole game, and Skin, the Gut, the tract, the lymph nodes, the body's own flora and the Eyes, locked and played by no mode offered", () => {
    expect(PACKS.map((p) => p.id)).toEqual([
      'core',
      'skin',
      'gut',
      'tract',
      'lymph',
      'diseases1',
      'flora',
      'eyes',
      'bones',
      'newborn',
      'weakened',
      'food',
      'bites',
      'breathing',
      'touch',
      'haemorrhagic',
      'sexual',
      'hospital',
      'acquired',
      'rare',
      'opportunists',
      'mouth',
      'ears',
      'lice',
      'extra',
      'muscles',
      'throat',
    ]);
    expect(PACKS[0]?.access).toBe('free');
    expect(PACKS[1]?.access).toBe('locked');
    expect(PACKS[1]?.brings.organs).toEqual(['skin']);
    // Queue Q24: the Gut, built as the Skin was.
    expect(PACKS[2]?.access).toBe('locked');
    expect(PACKS[2]?.brings.organs).toEqual(['gut']);
    // Queue Q25: the urinary and reproductive tract, built as the Gut was.
    expect(PACKS[3]?.access).toBe('locked');
    expect(PACKS[3]?.brings.organs).toEqual(['tract']);
    const offered = MODES.filter((m) => m.choose).flatMap((m) => m.packs);
    expect(offered).not.toContain('skin');
    expect(offered).not.toContain('gut');
    expect(offered).not.toContain('tract');
    // Queue Q26: the lymph nodes as places, a mechanic and no organ.
    expect(PACKS[4]?.access).toBe('locked');
    expect(PACKS[4]?.brings.mechanics).toEqual(['lymphNodes']);
    expect(offered).not.toContain('lymph');
    // Queue Q23: the first batch of new cards, free as all science is, and played by no mode
    // offered, so today's game deals today's deck.
    expect(PACKS[5]?.access).toBe('free');
    const flora = PACKS[6]?.brings.diseases ?? [];
    const eyes = PACKS[7]?.brings.diseases ?? [];
    const bones = PACKS[8]?.brings.diseases ?? [];
    const newborn = PACKS[9]?.brings.diseases ?? [];
    const food = PACKS[11]?.brings.diseases ?? [];
    const bites = PACKS[12]?.brings.diseases ?? [];
    const themed = [13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26].flatMap(
      (i) => PACKS[i]?.brings.diseases ?? [],
    );
    expect(PACKS[5]?.brings.diseases).toEqual(
      DECK_MORE.map((c) => c.dz).filter(
        (dz) =>
          !flora.includes(dz) &&
          !eyes.includes(dz) &&
          !bones.includes(dz) &&
          !newborn.includes(dz) &&
          !food.includes(dz) &&
          !bites.includes(dz) &&
          !themed.includes(dz),
      ),
    );
    expect(offered).not.toContain('diseases1');
    // Queue Q27: the body's own flora, six new cards and a mechanic, needing every home organ.
    expect(PACKS[6]?.access).toBe('locked');
    expect(PACKS[6]?.brings.mechanics).toEqual(['ownFlora']);
    expect(flora).toHaveLength(6);
    expect(PACKS[6]?.needs).toEqual(['core', 'skin', 'gut', 'tract']);
    expect(offered).not.toContain('flora');
    // Queue Q28: the Eyes, an organ and three cards of their own.
    expect(PACKS[7]?.access).toBe('locked');
    expect(PACKS[7]?.brings.organs).toEqual(['eyes']);
    expect(eyes).toEqual(['River blindness', 'Fungal keratitis', 'Acanthamoeba keratitis']);
    expect(offered).not.toContain('eyes');
    // Queue Q29: bones and joints, an organ and three cards of their own.
    expect(PACKS[8]?.access).toBe('locked');
    expect(PACKS[8]?.brings.organs).toEqual(['bones']);
    expect(bones).toEqual(['Septic arthritis', 'Osteomyelitis', 'Mycetoma']);
    expect(offered).not.toContain('bones');
    // Queue Q30: from mother to baby, a mechanic and three cards that come only from the mother,
    // played by a hidden mode of its own, never by the full body: an adult has no mother's cards.
    expect(PACKS[9]?.access).toBe('locked');
    expect(PACKS[9]?.brings.mechanics).toEqual(['newborn']);
    expect(newborn).toEqual(['Group B strep sepsis', 'Neonatal herpes', 'Newborn eye infection']);
    expect(offered).not.toContain('newborn');
    expect(MODES.find((m) => m.id === 'fullBody')?.packs).not.toContain('newborn');
    expect(MODES.find((m) => m.id === 'newborn')?.packs).toContain('newborn');
    // Queue Q31: the weakened body, a mechanic and no card, played on Hard by a hidden mode of its
    // own over the full body, never by the newborn's.
    expect(PACKS[10]?.access).toBe('locked');
    expect(PACKS[10]?.brings.mechanics).toEqual(['weakened']);
    expect(PACKS[10]?.brings.diseases).toEqual([]);
    expect(offered).not.toContain('weakened');
    const weakened = MODES.find((m) => m.id === 'weakened');
    expect(weakened?.difficulty).toBe('hard');
    expect(weakened?.packs).toEqual([
      ...(MODES.find((m) => m.id === 'fullBody')?.packs ?? []),
      'weakened',
      'hospital',
      'opportunists',
    ]);
    // Queue Q32: the food and water pack, twenty cards and nothing else, free as all science is,
    // needing the Gut and dealt by every hidden mode of the whole body and by no mode offered.
    expect(PACKS[11]?.access).toBe('free');
    expect(PACKS[11]?.needs).toEqual(['core', 'gut']);
    expect(food).toHaveLength(20);
    expect(offered).not.toContain('food');
    for (const id of ['fullBody', 'newborn', 'weakened'])
      expect(MODES.find((m) => m.id === id)?.packs, id).toContain('food');
    // Queue Q33: the ticks and mosquitoes pack, twenty cards by a bite and nothing else, free,
    // needing the organs its cards head for, and dealt as the food and water pack is.
    expect(PACKS[12]?.access).toBe('free');
    expect(PACKS[12]?.needs).toEqual(['core', 'skin', 'eyes', 'bones']);
    expect(bites).toHaveLength(20);
    expect(offered).not.toContain('bites');
    for (const id of ['fullBody', 'newborn', 'weakened'])
      expect(MODES.find((m) => m.id === id)?.packs, id).toContain('bites');
    // Queues Q34 to Q36: the breathing, the skin and touch, and the haemorrhagic fevers packs,
    // each its cards and nothing else, free, needing the organs its cards head for, and dealt as
    // the food and water pack is.
    for (const [i, id, needs, n] of [
      [13, 'breathing', ['core', 'skin', 'eyes'], 20],
      [14, 'touch', ['core', 'skin', 'bones'], 20],
      [15, 'haemorrhagic', ['core', 'eyes'], 19],
      [16, 'sexual', ['core', 'tract', 'skin'], 15],
    ] as const) {
      expect(PACKS[i]?.id).toBe(id);
      expect(PACKS[i]?.access).toBe('free');
      expect(PACKS[i]?.needs).toEqual(needs);
      expect(PACKS[i]?.brings.diseases, id).toHaveLength(n);
      expect(offered).not.toContain(id);
      for (const m of ['fullBody', 'newborn', 'weakened'])
        expect(MODES.find((x) => x.id === m)?.packs, m).toContain(id);
    }
    // Queue Q38: the hospital pack, fifteen opportunists, locked, and played only by the weakened
    // body.
    expect(PACKS[17]?.id).toBe('hospital');
    expect(PACKS[17]?.access).toBe('locked');
    expect(PACKS[17]?.needs).toEqual(['core', 'skin', 'gut', 'tract', 'eyes']);
    expect(PACKS[17]?.brings.diseases).toHaveLength(15);
    expect(MODES.filter((m) => m.packs.includes('hospital')).map((m) => m.id)).toEqual([
      'weakened',
    ]);
    // Queue Q39: the conditions the body picks up in play, a mechanic and no card, locked, and
    // played by every hidden mode of the whole body.
    expect(PACKS[18]?.id).toBe('acquired');
    expect(PACKS[18]?.access).toBe('locked');
    expect(PACKS[18]?.brings.mechanics).toEqual(['acquired']);
    expect(PACKS[18]?.brings.diseases).toEqual([]);
    expect(offered).not.toContain('acquired');
    expect(MODES.filter((m) => m.packs.includes('acquired')).map((m) => m.id)).toEqual([
      'fullBody',
      'newborn',
      'weakened',
    ]);
    // Queue Q40: the rare pack, thirty-three cards that need no new part of the body, free, and
    // dealt by every hidden mode of the whole body.
    expect(PACKS[19]?.id).toBe('rare');
    expect(PACKS[19]?.access).toBe('free');
    expect(PACKS[19]?.needs).toEqual(['core', 'skin', 'gut', 'eyes']);
    expect(PACKS[19]?.brings.diseases).toHaveLength(33);
    expect(offered).not.toContain('rare');
    expect(MODES.filter((m) => m.packs.includes('rare')).map((m) => m.id)).toEqual([
      'fullBody',
      'newborn',
      'weakened',
    ]);
    // Queue Q41: the opportunists pack, ten more opportunists, locked, and played only by the
    // weakened body.
    expect(PACKS[20]?.id).toBe('opportunists');
    expect(PACKS[20]?.access).toBe('locked');
    // Queue Q46: two more opportunists, of the Muscles, so the pack needs them too.
    expect(PACKS[20]?.needs).toEqual(['core', 'skin', 'tract', 'muscles']);
    expect(PACKS[20]?.brings.diseases).toHaveLength(12);
    expect(MODES.filter((m) => m.packs.includes('opportunists')).map((m) => m.id)).toEqual([
      'weakened',
    ]);
    // Queues Q42 to Q44: the mouth and teeth and the ears, each an organ and its cards, locked;
    // lice and fleas, a mechanic and its cards, free; all dealt by every hidden mode of the whole
    // body and by no mode offered.
    for (const [i, id, access, organs, mechanics, n] of [
      [21, 'mouth', 'locked', ['mouth'], [], 6],
      [22, 'ears', 'locked', ['ears'], [], 4],
      [23, 'lice', 'free', [], ['vectors'], 4],
      // Queue Q45: the cards the parts already built can hold, free, needing every part they go to.
      [24, 'extra', 'free', [], [], 41],
      // Queue Q46: the Muscles, an organ and its cards, locked.
      [25, 'muscles', 'locked', ['muscles'], [], 3],
      // Queue Q47: the throat and sinuses, an organ and its cards, locked.
      [26, 'throat', 'locked', ['throat'], [], 4],
    ] as const) {
      expect(PACKS[i]?.id).toBe(id);
      expect(PACKS[i]?.access).toBe(access);
      expect(PACKS[i]?.brings.organs).toEqual(organs);
      expect(PACKS[i]?.brings.mechanics).toEqual(mechanics);
      expect(PACKS[i]?.brings.diseases, id).toHaveLength(n);
      expect(offered).not.toContain(id);
      expect(MODES.filter((m) => m.packs.includes(id)).map((m) => m.id)).toEqual([
        'fullBody',
        'newborn',
        'weakened',
      ]);
    }
  });

  it('offer the standard game to choose, alone and together, and the lesson apart', () => {
    expect(MODES.filter((m) => m.choose).map((m) => m.id)).toEqual(['standard']);
    expect(MODES.find((m) => m.id === 'standard')?.players).toEqual(['alone', 'together']);
    expect(MODES.find((m) => m.id === 'lesson')?.choose).toBe(false);
  });
});

describe('every row belongs to exactly one pack', () => {
  it('refuses a disease that belongs to no pack', () => {
    expect(
      corrupt((p) => {
        core(p).brings.diseases = core(p).brings.diseases.filter((d) => d !== 'Cholera');
      }),
    ).toMatch(/diseases "Cholera" belongs to no pack/u);
  });

  it('refuses an organ brought by two packs', () => {
    expect(
      corrupt((p) => {
        const extra = emptyPack('more');
        extra.brings.organs = ['heart'];
        p.PACKS.push(extra);
      }),
    ).toMatch(/organs "heart" is brought by "core" and by "more"/u);
  });

  it('refuses a row the game does not have', () => {
    expect(
      corrupt((p) => {
        core(p).brings.cells.push('mastCell');
      }),
    ).toMatch(/brings cells "mastCell", which the game does not have/u);
  });

  it('refuses a mechanic this rules version cannot play', () => {
    expect(
      corrupt((p) => {
        core(p).brings.mechanics.push('surgery');
      }),
    ).toMatch(/the mechanic "surgery", which this rules version cannot play/u);
  });

  it('refuses a mechanic the rules version plays that no pack brings', () => {
    expect(
      corrupt((p) => {
        core(p).brings.mechanics = core(p).brings.mechanics.filter((m) => m !== 'memory');
      }),
    ).toMatch(/the mechanic "memory" is in 0 packs/u);
  });

  it('refuses a medicine the rules version plays that no pack brings', () => {
    expect(
      corrupt((p) => {
        core(p).brings.medicines = core(p).brings.medicines.filter((m) => m !== 'vaccine');
      }),
    ).toMatch(/the medicine "vaccine" is in 0 packs/u);
  });

  it('refuses a pack written for newer rules than this game plays', () => {
    expect(
      corrupt((p) => {
        core(p).rules = '99.0.0';
      }),
    ).toMatch(/written for rules 99\.0\.0, newer than this game's/u);
  });

  it('refuses two packs of one name', () => {
    expect(
      corrupt((p) => {
        p.PACKS.push(emptyPack('core'));
      }),
    ).toMatch(/two packs are named "core"/u);
  });

  it('refuses a pack that needs itself', () => {
    expect(
      corrupt((p) => {
        p.PACKS.push({ ...emptyPack('more'), needs: ['more'] });
      }),
    ).toMatch(/pack "more" needs "more", which is no other pack/u);
  });

  it('refuses a medicine this rules version cannot play', () => {
    expect(
      corrupt((p) => {
        core(p).brings.medicines.push('antibiotic');
      }),
    ).toMatch(/the medicine "antibiotic", which this rules version cannot play/u);
  });

  it('accepts a pack written for an older rules version, and refuses one a minor version on', () => {
    expect(
      corrupt((p) => {
        core(p).rules = '4.2.9';
      }),
    ).toBe('');
    expect(
      corrupt((p) => {
        core(p).rules = '4.10.0';
      }),
    ).toMatch(/newer than this game's/u);
  });

  it('refuses a pack that needs a pack there is not', () => {
    expect(
      corrupt((p) => {
        p.PACKS.push({ ...emptyPack('more'), needs: ['nowhere'] });
      }),
    ).toMatch(/pack "more" needs "nowhere", which is no other pack/u);
  });
});

describe('the modes', () => {
  it('refuse a mode that plays a pack there is not', () => {
    expect(
      corrupt((_p, m) => {
        m.MODES[0]?.packs.push('nowhere');
      }),
    ).toMatch(/plays "nowhere", which is no pack/u);
  });

  it('refuse a mode that plays a pack without what it needs', () => {
    expect(
      corrupt((p, m) => {
        p.PACKS.push(emptyPack('more'));
        m.MODES.push({
          id: 'more',
          kind: 'standard',
          packs: ['more'],
          players: ['alone'],
          choose: true,
        });
      }),
    ).toMatch(/plays "more", which needs "core", and does not play it/u);
  });

  it('refuse two modes of one name', () => {
    expect(
      corrupt((_p, m) => {
        m.MODES.push({ ...(m.MODES[0] as Mode) });
      }),
    ).toMatch(/two modes are named "standard"/u);
  });

  it('refuse a set of modes with none to choose', () => {
    expect(
      corrupt((_p, m) => {
        m.MODES.forEach((x) => {
          x.choose = false;
        });
      }),
    ).toMatch(/no mode is offered to choose/u);
  });
});

describe('a pack of its own is accepted (the rules permit, as well as refuse)', () => {
  it('accepts a locked pack that brings a new organ, a new disease and a mode that plays it', () => {
    const tables: PackTables = {
      diseases: [
        ...copy<Packs>(packsJson).PACKS.flatMap((pk) => pk.brings.diseases),
        'Appendicitis',
      ],
      cells: core(copy<Packs>(packsJson)).brings.cells,
      organs: [
        ...core(copy<Packs>(packsJson)).brings.organs,
        'skin',
        'gut',
        'tract',
        'eyes',
        'bones',
        'mouth',
        'ears',
        'muscles',
        'throat',
        'appendix',
      ],
      routes: core(copy<Packs>(packsJson)).brings.routes,
      classes: core(copy<Packs>(packsJson)).brings.classes,
      events: core(copy<Packs>(packsJson)).brings.events,
      rareEvents: core(copy<Packs>(packsJson)).brings.rareEvents,
    };
    const p = copy<Packs>(packsJson);
    const m = copy<Modes>(modesJson);
    const extra = emptyPack('appendix');
    extra.brings.diseases = ['Appendicitis'];
    extra.brings.organs = ['appendix'];
    p.PACKS.push(extra);
    m.MODES.push({
      id: 'appendixCampaign',
      kind: 'scenario',
      packs: ['core', 'appendix'],
      players: ['alone'],
      choose: true,
    });
    const board = [...core(copy<Packs>(packsJson)).brings.organs, 'appendix'];
    expect(() => packsSchema(tables, undefined, board).parse({ packs: p, modes: m })).not.toThrow();
  });

  it('accepts an organ the board does not draw yet, in a mode not offered', () => {
    expect(() =>
      PacksAndModesS.parse({ packs: copy(packsJson), modes: copy(modesJson) }),
    ).not.toThrow();
  });
});

describe('an organ the board does not draw (queue Q21)', () => {
  it('is refused in a mode offered to choose', () => {
    expect(
      corrupt((_p, m) => {
        const full = m.MODES.find((x) => x.id === 'fullBody');
        if (!full) throw new Error('there is no full body mode: this test is aimed at nothing');
        full.choose = true;
      }),
    ).toMatch(
      /mode "fullBody" is offered and plays the organ "skin", which the board does not draw yet/u,
    );
  });
});

describe('the words a mode is offered with', () => {
  it('are in the catalogue for every mode offered to choose', () => {
    MODES.filter((m) => m.choose).forEach((m) => {
      expect(Object.keys(uiEn), `MODE "${m.id}" HAS NO NAME TO BE OFFERED BY`).toContain(
        `mode.${m.id}.name`,
      );
      expect(Object.keys(uiEn)).toContain(`mode.${m.id}.line`);
    });
  });
});
