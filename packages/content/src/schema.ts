/**
 * Zod schemas for the rules pack.
 *
 * ZOD IS THE VALIDATOR HERE, NEVER THE CONSTRUCTOR.
 *
 * `load.ts` calls `.parse()` for its THROW and deliberately discards its RETURN VALUE. The
 * values the package exports are the objects that came out of `JSON.parse`, untouched. That is
 * not a stylistic choice; it is forced by measurement, and it buys two things at once.
 *
 * WHY — the measurement, taken before any of this was written:
 *
 *   z.object({c,a,b}).parse({a,b,c})          -> keys come back c,a,b   REORDERED to schema order
 *   z.record(z.string(), …).parse({z,a,m})    -> keys come back z,a,m   order preserved
 *   z.record(z.enum([…]), …).parse({l,h,g})   -> keys come back h,g,l   REORDERED to enum order
 *
 * Key order is load-bearing in this engine: `TROPISM`'s order feeds `rollOrgan`, `FAM_KEYS`'
 * order feeds the kidney antibody leak, and `tests/equivalence/src/data.test.ts` compares all 22
 * tables against legacy with `canonical()`, which is order-sensitive. A schema that rebuilds an
 * object is therefore a live hazard — and note that the MORE STRONGLY TYPED spelling
 * (`z.record` with a key enum) is the one that reorders. The safe-looking choice is the unsafe
 * one, which is exactly the sort of thing to measure rather than reason about.
 *
 * SO: because the parsed output is discarded, none of that reordering can reach anything. And
 * because it cannot, the schemas below are free to be as STRICT as possible — exact key sets,
 * key enums, `strictObject` — without any ordering risk at all. Discarding the output is what
 * lets the validation be maximally strict rather than minimally invasive.
 *
 * Two more measured facts, encoded as rules:
 *
 *   - `.optional()` leaves an absent key ABSENT. `.default(false)` MATERIALISES it. **`.default`
 *     is banned in this file.** A materialised `novel: false` is precisely the failure mode of
 *     docs/FINDINGS.md #13 — the novel pathogen silently becomes an ordinary EXB bacterium and
 *     the clonal-selection lesson stops being taught.
 *   - Unknown keys are SILENTLY STRIPPED by a plain `z.object`. Everything here is
 *     `z.strictObject`, so a mistyped table name is an error rather than a table that quietly
 *     vanishes.
 */

import { z } from 'zod';

/**
 * The rules tables the geometry parity check reads.
 *
 * Imported as raw JSON rather than from load.ts, so schema.ts stays free of module cycles and
 * the check compares the FILES rather than two views of the same loaded object.
 *
 * DECLARED HERE, AT THE TOP, AND THAT MATTERS. These are default parameter values for
 * boardPackSchema(), which is CALLED at module scope further down. Declared after that call they
 * sit in the temporal dead zone and every import of this package throws
 * `Cannot access 'ORGANS_FOR_PARITY' before initialization`. `tsc --noEmit` does NOT catch it —
 * it was green while the module was unloadable — so the guard is placement plus this note.
 */
import boardRulesJson from './rules/board.json';
import deckRulesJson from './rules/deck.json';
import eventsRulesJson from './rules/events.json';
import familiesRulesJson from './rules/families.json';
import tuningRulesJson from './rules/tuning.json';

const ORGANS_FOR_PARITY = boardRulesJson.ORGANS as Record<string, { branch: number }>;
/** The organs the board draws (queue Q21): the rules' organs that are in `ALL_ORGANS`. */
const BOARD_ORGANS_FOR_PARITY = Object.fromEntries(
  Object.entries(ORGANS_FOR_PARITY).filter(([o]) =>
    (boardRulesJson.ALL_ORGANS as readonly string[]).includes(o),
  ),
);
const ROUTES_FOR_PARITY = boardRulesJson.ROUTES as Record<string, { len: number }>;
const CELL_KEYS_FOR_PARITY = tuningRulesJson.CELL_KEYS as readonly string[];
/** What the guided game's lesson is checked against: the cards, their classes, the crises. */
const CARDS_FOR_LESSON = (deckRulesJson.DECK_MASTER as readonly { dz: string }[]).map((c) => c.dz);
const FAMILY_FOR_LESSON = familiesRulesJson.FAMILY as Record<string, string>;
const EVENTS_FOR_LESSON = Object.keys(eventsRulesJson.EVENTS);

/* ------------------------------------------------------------------ *
 * Key vocabularies — closed sets, mirroring the unions in types.ts
 * ------------------------------------------------------------------ */

const OrganKeyS = z.enum([
  'heart',
  'lungs',
  'liver',
  'marrow',
  'brain',
  'spleen',
  'kidneys',
  'skin',
  'gut',
  'tract',
  'eyes',
  'bones',
  'mouth',
  'ears',
  'muscles',
  'throat',
]);
/**
 * The organs drawn on the board: today's body, the seven of `ALL_ORGANS` (queue Q21). An organ a
 * pack adds beyond them (Skin, 17 December 2026) is played by the engine before the board has a
 * place for it, so the board's tables, its geometry, the anatomy and the organ labels, name only
 * these, and a mode that is offered to players may not play an organ that is not one of them.
 */
const BoardOrganKeyS = z.enum(['heart', 'lungs', 'liver', 'marrow', 'brain', 'spleen', 'kidneys']);
const RouteKeyS = z.enum(['nose', 'gut', 'contact', 'wound', 'bite', 'blood']);
const DifficultyS = z.enum(['training', 'normal', 'hard']);
const FamilyKeyS = z.enum(['ENV', 'NAK', 'EXB', 'ICB', 'TOX', 'EUK']);
const CellKeyS = z.enum([
  'macrophage',
  'neutrophil',
  'bcell',
  'tcell',
  'helper',
  'nk',
  'eosinophil',
]);
const InvaderTypeS = z.enum([
  'virus',
  'hidden',
  'bacteria',
  'toxin',
  'venom',
  'fungus',
  'worm',
  'malaria',
  'parasite',
]);

/** Every organ key present, exactly once, nothing else. */
const byOrgan = <T extends z.ZodTypeAny>(v: T) => z.record(OrganKeyS, v);
/** Every organ ON THE BOARD present, exactly once, nothing else. */
const byBoardOrgan = <T extends z.ZodTypeAny>(v: T) => z.record(BoardOrganKeyS, v);
const byRoute = <T extends z.ZodTypeAny>(v: T) => z.record(RouteKeyS, v);
const byDifficulty = <T extends z.ZodTypeAny>(v: T) => z.record(DifficultyS, v);

/* ------------------------------------------------------------------ *
 * board
 * ------------------------------------------------------------------ */

const OrganDefS = z.strictObject({
  name: z.string(),
  /**
   * "vital": the body dies if it fails. "defence": a barrier, and damaging it weakens the immune
   * system. "sense" (queue Q28, the Eyes): damaging it costs what you can see, and it is no barrier.
   * "structure" (queue Q29, bones and joints): it holds the body up; damaging it costs nothing of
   * the immune system, and it is no barrier.
   */
  kind: z.enum(['vital', 'defence', 'sense', 'structure']),
  integrity: z.number().int().positive(),
  branch: z.number().int().positive(),
  effect: z.string(),
  bio: z.string(),
  /**
   * The ways in that feed this organ straight, with no passage through the blood (queue Q21):
   * Skin, from Contact and a Wound. Absent for an organ reached only from the bloodstream.
   */
  fedBy: z.array(RouteKeyS).min(1).optional(),
  /**
   * Clear turns it takes to recover a point of integrity, or on Hard to compensate (queue Q29):
   * bone heals slowly. Absent: the rule's own number, 2.
   */
  healAfter: z.number().int().positive().optional(),
  /**
   * Losing it never ends the game (queue Q43, the Ears): a deaf body lives. Absent: losing any
   * organ ends it.
   */
  nonFatal: z.literal(true).optional(),
  /**
   * A bacterium that reaches it uncoated settles there, and if it is still uncoated after `after`
   * spreads it moves on to `organ`, where that organ is in play (queue Q43: an ear infection left
   * alone reaches the brain).
   */
  spreadsTo: z.strictObject({ organ: OrganKeyS, after: z.number().int().positive() }).optional(),
  /**
   * Each point it loses, a die is rolled, and on `on` or less `organ` loses one too, where it is in
   * play (queue Q46: muscle that breaks down harms the kidneys).
   */
  alsoHurts: z.strictObject({ organ: OrganKeyS, on: z.number().int().min(1).max(6) }).optional(),
});

const RouteDefS = z.strictObject({
  name: z.string(),
  len: z.number().int().positive(),
});

export const BoardS = z.strictObject({
  ORGANS: byOrgan(OrganDefS),
  ALL_ORGANS: z.array(OrganKeyS),
  ORGAN_SETS: byDifficulty(z.array(OrganKeyS)),
  ROUTES: byRoute(RouteDefS),
  ROUTE_KEYS: z.array(RouteKeyS),
  /** null is meaningful: blood has NO lymphatic link, which is why a needle is so dangerous. */
  LYMPH_GROUP: byRoute(z.string().nullable()),
  /** Superseded by LYMPH_GROUP and unreferenced. Ported dead — docs/FINDINGS.md #11. */
  PAIR: z.record(z.string(), RouteKeyS),
  LYMPH_STEP: z.number().int().positive(),
  /**
   * THE LYMPH NODES AS PLACES (queue Q26; docs/LOOK_PLAN.md section 59). Played only in a game whose
   * pool brings the mechanic lymphNodes: one node at the lymph crossing of every way in that has one.
   * How much a node takes, how many germs it holds, how often a lodged germ wears it down, which
   * cards settle in a node, and the name of the node's own macrophage.
   */
  LYMPH_NODES: z.strictObject({
    integrity: z.number().int().positive(),
    holds: z.number().int().positive(),
    damageEvery: z.number().int().positive(),
    lodges: z.array(z.string()).min(1),
    resident: z.string(),
  }),
  RESIDENT_NAME: byOrgan(z.string()),
});

/* ------------------------------------------------------------------ *
 * deck
 * ------------------------------------------------------------------ */

/**
 * NOT ONE `.default()` BELOW, and that is load-bearing rather than tidy. See the file header
 * and docs/FINDINGS.md #13.
 */
const CardS = z.strictObject({
  dz: z.string().min(1),
  type: InvaderTypeS,
  lane: RouteKeyS,
  amnesia: z.boolean().optional(),
  hidesInMac: z.boolean().optional(),
  variant: z.boolean().optional(),
  blocksLymph: z.boolean().optional(),
  forced: OrganKeyS.optional(),
  drain: z.number().int().positive().optional(),
  killsHelper: z.boolean().optional(),
  needsHepB: z.boolean().optional(),
  novel: z.boolean().optional(),
  // Queue Q18 (docs/DEVIATIONS.md #18): a malaria card that arrives already in the blood stage.
  bloodStage: z.boolean().optional(),
});

export const DeckS = z.strictObject({
  DECK_MASTER: z.array(CardS).min(1),
  /**
   * Queue Q23: the cards a pack brings beyond today's deck. The engine deals them only in a game
   * whose pool names them, so a game of today's deck, which no pool or the core's names, is what
   * it was. A card is in one table or the other, never both.
   */
  DECK_MORE: z.array(CardS),
});

/* ------------------------------------------------------------------ *
 * events
 * ------------------------------------------------------------------ */

const EventDefS = z.strictObject({
  bad: z.boolean().optional(),
  name: z.string(),
  why: z.string(),
  tell: z.string().optional(),
});

const RareDefS = z.strictObject({
  name: z.string(),
  why: z.string(),
});

export const EventsS = z.strictObject({
  EVENTS: z.record(z.string(), EventDefS),
  BAD_POOL: z.array(z.string()),
  GOOD_POOL: z.array(z.string()),
  RARE: z.record(z.string(), RareDefS),
  /**
   * QUEUE Q31 (Shantanu, 18 December 2026; docs/DEVIATIONS.md #31): THE WEAKENED BODY. Long-term
   * conditions a body may start with, one to `most` drawn at random, each weakening a real part of
   * the immune system for the whole game, and each dealing its own opportunists a second time.
   * Read only in a game whose pool brings the mechanic weakened.
   */
  CONDITIONS: z.strictObject({
    most: z.number().int().positive(),
    list: z.record(
      z.string(),
      z.strictObject({
        name: z.string(),
        tell: z.string(),
        /** Action Points fewer every turn. */
        apLess: z.number().int().positive().optional(),
        /** Antibodies fewer in every store. */
        capLess: z.number().int().positive().optional(),
        /** Antibodies fewer from each Produce, never below one. */
        produceLess: z.number().int().positive().optional(),
        /** No memory forms: a vaccine will not take, and a beaten disease is not remembered. */
        noMemory: z.literal(true).optional(),
        /** The Helper T-Cell helps no one, as when HIV has destroyed it. */
        noHelper: z.literal(true).optional(),
        /** Steps fewer the Killer T-Cell reaches. */
        killerRangeLess: z.number().int().positive().optional(),
        /** How many times as long a spent Neutrophil takes to come back. */
        neutrophilWait: z.number().int().min(2).optional(),
        /** How many times as many clear turns an organ needs to recover. */
        healSlower: z.number().int().min(2).optional(),
        /** Ways in whose germs start one step further in, as through broken skin. */
        furtherIn: z.array(RouteKeyS).min(1).optional(),
        /** An organ damaged from the start that never recovers. */
        chronic: OrganKeyS.optional(),
        /** Cards dealt a second time, the germs that take advantage of it. */
        opportunists: z.array(z.string()),
      }),
    ),
  }),
  /**
   * QUEUE Q39, ACQUIRED CONDITIONS (Shantanu, 19 December 2026): a condition the body picks up during
   * a game, from what is in play. Uncontrolled HIV, out of its way in for `hivAfter` spreads in a
   * row, becomes the condition `hiv`; measles that reaches an organ also wipes out `measlesForgets`
   * of the diseases the body remembered, rounded up; a Spleen that fails does not end the game and
   * becomes the condition `spleen`. Read only in a game whose pool brings the mechanic acquired.
   */
  ACQUIRED: z.strictObject({
    hivAfter: z.number().int().positive(),
    hiv: z.string(),
    measlesForgets: z.number().gt(0).max(1),
    spleen: z.string(),
  }),
});

/* ------------------------------------------------------------------ *
 * families
 * ------------------------------------------------------------------ */

const FamilyDefS = z.strictObject({
  name: z.string(),
  short: z.string(),
  col: z.string().regex(/^#[0-9a-f]{6}$/i, 'colour must be a 6-digit hex code'),
  bio: z.string(),
});

export const FamiliesS = z.strictObject({
  FAMILIES: z.record(FamilyKeyS, FamilyDefS),
  FAM_KEYS: z.array(FamilyKeyS),
  FAMILY: z.record(z.string(), FamilyKeyS),
  /**
   * Diseases DELIBERATELY absent from FAMILY because they have no antigen class.
   *
   * This is the declared exemption docs/TASK_C_HANDOFF.md §3 asks for, and it is the fix for
   * docs/FINDINGS.md #13. `FAMILY` stays byte-identical to legacy — the exemption is a separate
   * table rather than a `FAMILY` entry, because there is no honest value to put there: Pathogen
   * X is not `EXB`, and inventing a seventh class for it would make the six mean less.
   *
   * A novel antigen is one the body has never met, so by definition no existing antibody class
   * fits it. That is the lesson the card exists to teach.
   */
  NOVEL_ANTIGENS: z.array(z.string().min(1)),
});

/* ------------------------------------------------------------------ *
 * invaders
 * ------------------------------------------------------------------ */

export const InvadersS = z.strictObject({
  INV_HP: z.record(InvaderTypeS, z.number().int().positive()),
  INV_SPEED: z.record(InvaderTypeS, z.number().int().positive()),
  FAST_DISEASE: z.record(z.string(), z.number().int().positive()),
  /** A Set in the engine; JSON cannot hold one, so it ships as an array. load.ts rebuilds it. */
  NOT_ALIVE: z.array(InvaderTypeS),
  TOXIN_MAKERS: z.record(z.string(), z.string()),
});

/* ------------------------------------------------------------------ *
 * tropism
 * ------------------------------------------------------------------ */

export const TropismS = z.strictObject({
  /** "any" = generalist: it can take any organ in play. */
  TROPISM: z.record(z.string(), z.union([z.array(OrganKeyS).min(1), z.literal('any')])),
  /**
   * QUEUE Q22 (Shantanu, 17 December 2026; docs/DEVIATIONS.md #22): where a disease really goes,
   * for a card whose TROPISM row is a stand-in because its real organ is not on today's board.
   * The engine uses this row when every organ in it is in play, and TROPISM otherwise. Each row
   * names an organ only a pack brings, so no game of today's board ever reads it.
   */
  TROPISM_REAL: z.record(z.string(), z.array(OrganKeyS).min(1)),
  /**
   * QUEUE Q27 (Shantanu, 18 December 2026; docs/DEVIATIONS.md #27): THE BODY'S OWN FLORA. Where a
   * germ normally lives, harmlessly, on or in the body: an organ fed straight from a way in (the
   * Skin, the Gut, the tract), or the mouth, which no board has. In a game whose pool brings the
   * mechanic ownFlora, such a card comes through no door: it gets out of its home, where that home
   * is in play. Every other game never reads this table.
   */
  FLORA: z.record(z.string(), z.union([OrganKeyS, z.literal('mouth')])),
  /**
   * QUEUE Q30 (Shantanu, 18 December 2026; docs/DEVIATIONS.md #30): FROM MOTHER TO BABY. The cards
   * a newborn may catch from its mother, and how: across the placenta before birth, into the
   * blood, or during birth, by Contact or straight onto the Eyes or the Skin. `organs` is where the
   * germ goes in a newborn, where that differs from an adult; `only` marks a card that comes from
   * the mother and is never dealt. `turns`: her cards arrive on the game's first turns, one a
   * turn, and on no others. Read only in a game whose pool brings the mechanic newborn.
   */
  MOTHER: z.strictObject({
    turns: z.number().int().positive(),
    cards: z.record(
      z.string(),
      z.strictObject({
        route: z.enum(['placenta', 'birth']),
        organs: z.array(OrganKeyS).min(1).optional(),
        only: z.literal(true).optional(),
      }),
    ),
  }),
  /**
   * QUEUE Q44 (Shantanu, 19 December 2026; docs/DEVIATIONS.md #44): LICE AND FLEAS. The cards that
   * infest the skin, and the germs each carries. In a game whose pool brings the mechanic vectors,
   * such a card settles on the skin when it reaches it and stays; while it is uncoated, every
   * `every` spreads it lets in one of the germs it carries that are in play, by a bite. Every other
   * game never reads this table.
   */
  VECTORS: z.strictObject({
    every: z.number().int().positive(),
    carries: z.record(z.string(), z.array(z.string())),
  }),
});

/* ------------------------------------------------------------------ *
 * tuning
 * ------------------------------------------------------------------ */

const DifficultyDefS = z.strictObject({
  ap: z.number().int().positive(),
  turns: z.number().int().positive(),
  spawn: z.string(),
});

const FlagsS = z.strictObject({
  organs: z.boolean(),
  residents: z.boolean(),
  residentMove: z.boolean(),
  primeResident: z.boolean(),
  lymph: z.boolean(),
  crisisEvents: z.boolean(),
  heartOrgan: z.boolean(),
  dendritic: z.boolean(),
  helperT: z.boolean(),
  nkCell: z.boolean(),
  complement: z.boolean(),
  toxins: z.boolean(),
  fungus: z.boolean(),
  worms: z.boolean(),
  malaria: z.boolean(),
  eosinophil: z.boolean(),
  rareEvents: z.boolean(),
  specials: z.boolean(),
  tierB: z.boolean(),
});

const posInt = z.number().int().positive();
const nonNegInt = z.number().int().nonnegative();

export const TuningS = z.strictObject({
  CELL_KEYS: z.array(CellKeyS),
  SPEED: z.record(CellKeyS, posInt),
  CNAME: z.record(z.string(), z.string()),
  DIFF: byDifficulty(DifficultyDefS),
  SPAWN_TABLE: byDifficulty(z.array(posInt).length(6)),
  FLAGS: FlagsS,
  NK_RANGE: nonNegInt,
  NK_HITS: posInt,
  // THE ACTIONS' OWN NUMBERS (queue Q7): literals in the engine until 30 September 2026, mirrored
  // in the UI with a spanning test (FINDINGS #52). One source now, read by both.
  NEUTRALISE_TOXIN_AP: posInt,
  ANTIVENOM_AP: posInt,
  DEGRANULATE_AP: posInt,
  DEGRANULATE_DAMAGE: posInt,
  STRIKE_DAMAGE: z.strictObject({ eosinophil: posInt, macrophage: posInt }),
  MEMORY_RESPONSE_AP_HARD: posInt,
  ANTIBODY_RATE: posInt,
  ANTIBODY_CAP: posInt,
  AB_CAP_FAM_BY_DIFF: byDifficulty(posInt),
  AB_CAP_FAM: posInt,
  AFFINITY_AT: posInt,
  PRESENT_TIER_BY_DIFF: byDifficulty(z.array(nonNegInt).length(3)),
  PRESENT_TIER: z.array(nonNegInt).length(3),
  RATE_CAP_BY_DIFF: byDifficulty(posInt),
  INFECT_ON: posInt,
  BURST_ON: posInt,
  SNIPE_RANGE: posInt,
  SNIPE_RANGE_BY_DIFF: byDifficulty(posInt),
  NEUTROPHIL_REGEN: posInt,
  NEUTROPHIL_REGEN_HELPED: posInt,
  EOSINOPHIL_REGEN: posInt,
  TOXIN_AFTER: posInt,
  MALARIA_LIVER_TURNS: posInt,
  ANTIVENOM_CHARGES: posInt,
  ANTIVENOM_ORDER: posInt,
  WORM_MAX_PER_GAME: posInt,
  WORM_MAX_PER_TURN: posInt,
  WORM_DAMAGE_EVERY: posInt,
  HEAL_AFTER: posInt,
  GRACE_CLEAR: posInt,
  SPACE_CAP: posInt,
  REINFECT_PC: z.number().min(0).max(1),
  VACCINE_COST: posInt,
  CLONE_COST: posInt,
  MEMORY_BOOST: posInt,
});

/* ------------------------------------------------------------------ *
 * the pack stamp — docs/PHASE1_BRIEF.md §3
 * ------------------------------------------------------------------ */

/**
 * The stamp is VALIDATED FOR SHAPE and deliberately NOT checked against an expected value.
 *
 * The bundled pack ships in the same commit as the engine that reads it, so a version check
 * here would compare a constant against a constant — a guard against a state this repository
 * cannot produce, which is exactly the pattern docs/FINDINGS.md #22 names. Adding one would be
 * a new instance of the defect the schema work exists to find.
 *
 * The check belongs where a pack can genuinely disagree with the engine: the DOWNLOADABLE-pack
 * loader, seam 7 in docs/PHASE1_BRIEF.md §6, which is Phase 2 work.
 */
export const PackStampS = z.strictObject({
  packId: z.string().min(1),
  packVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  rulesVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
});

/**
 * The whole pack, assembled. `strictObject` so an unknown table is an error, not a shrug.
 *
 * THE COMPLETENESS CHECK IS A BEHAVIOUR CHANGE, not schema tidying — docs/DEVIATIONS.md #5.
 *
 * Every card must have a `FAMILY` entry or an explicit `NOVEL_ANTIGENS` exemption. Before this,
 * Pathogen X had neither: it reached the `X` antibody pool only because `famOf` short-circuits
 * on `iv.novel` before consulting `FAMILY` at all. Lose that flag anywhere — a loader, a JSON
 * round trip dropping a falsy field, a future refactor — and the novel pathogen silently became
 * an ordinary `EXB` bacterium, killable by an antibody held for something else, and the
 * clonal-selection lesson stopped being taught with nothing failing.
 *
 * docs/FINDINGS.md #13 records that at length. This is the boundary enforcing it instead of a
 * fallback guessing.
 */
export const RulesPackS = z
  .strictObject({
    ...PackStampS.shape,
    ...BoardS.shape,
    ...DeckS.shape,
    ...EventsS.shape,
    ...FamiliesS.shape,
    ...InvadersS.shape,
    ...TropismS.shape,
    ...TuningS.shape,
  })
  .superRefine((p, ctx) => {
    const exempt = new Set(p.NOVEL_ANTIGENS);
    const master = new Set(p.DECK_MASTER.map((c) => c.dz));
    for (const card of p.DECK_MORE) {
      if (master.has(card.dz)) {
        ctx.addIssue({
          code: 'custom',
          path: ['DECK_MORE', card.dz],
          message: `"${card.dz}" is a card in today's deck and in DECK_MORE: one table or the other`,
        });
      }
      if (card.novel || !(card.dz in p.TROPISM)) {
        ctx.addIssue({
          code: 'custom',
          path: ['DECK_MORE', card.dz],
          message: `"${card.dz}" in DECK_MORE needs a TROPISM row, and may not be a novel pathogen`,
        });
      }
    }
    for (const card of [...p.DECK_MASTER, ...p.DECK_MORE]) {
      if (card.dz in p.FAMILY || exempt.has(card.dz)) continue;
      ctx.addIssue({
        code: 'custom',
        path: ['FAMILY', card.dz],
        message:
          `card "${card.dz}" has no FAMILY entry and is not listed in NOVEL_ANTIGENS. ` +
          `Every card needs an antigen class, or an explicit exemption saying why it has none.`,
      });
    }
    /*
     * Queue Q22: a disease's real organs are a row for a disease that has a TROPISM row, and name
     * an organ beyond today's board. A row of board organs alone would change today's game.
     */
    const board: readonly string[] = BoardOrganKeyS.options;
    for (const [dz, organs] of Object.entries(p.TROPISM_REAL)) {
      if (!(dz in p.TROPISM)) {
        ctx.addIssue({
          code: 'custom',
          path: ['TROPISM_REAL', dz],
          message: `"${dz}" has real organs but no TROPISM row to stand in for them`,
        });
      }
      if (organs.every((o) => board.includes(o))) {
        ctx.addIssue({
          code: 'custom',
          path: ['TROPISM_REAL', dz],
          message:
            `"${dz}"'s real organs are all on today's board, so they would change today's game. ` +
            `Change its TROPISM row instead, the queue's way.`,
        });
      }
    }
    /*
     * Queue Q27: a card's flora home is a card's, and is the mouth or an organ a germ lives on,
     * one fed straight from a way in. Anywhere else, a germ that lives there harmlessly is not
     * what the table says.
     */
    const cards = new Set([...p.DECK_MASTER, ...p.DECK_MORE].map((c) => c.dz));
    for (const [dz, home] of Object.entries(p.FLORA)) {
      if (!cards.has(dz)) {
        ctx.addIssue({
          code: 'custom',
          path: ['FLORA', dz],
          message: `"${dz}" has a flora home but no card`,
        });
      }
      if (home !== 'mouth' && !(p.ORGANS[home]?.fedBy ?? []).length) {
        ctx.addIssue({
          code: 'custom',
          path: ['FLORA', dz],
          message: `"${dz}"'s flora home, ${home}, is not an organ a germ lives on`,
        });
      }
    }
    /*
     * Queue Q44: a card that infests is a card, and settles on the skin; a germ it carries is a
     * card that comes in by a bite.
     */
    for (const [dz, carried] of Object.entries(p.VECTORS.carries)) {
      if (!cards.has(dz)) {
        ctx.addIssue({
          code: 'custom',
          path: ['VECTORS', dz],
          message: `"${dz}" infests the skin but is no card`,
        });
      }
      const t = p.TROPISM[dz];
      if (!Array.isArray(t) || !t.includes('skin')) {
        ctx.addIssue({
          code: 'custom',
          path: ['VECTORS', dz],
          message: `"${dz}" infests the skin but does not head for it`,
        });
      }
      for (const germ of carried) {
        const c = [...p.DECK_MASTER, ...p.DECK_MORE].find((x) => x.dz === germ);
        if (!c || c.lane !== 'bite') {
          ctx.addIssue({
            code: 'custom',
            path: ['VECTORS', dz],
            message: `"${dz}" carries "${germ}", which is no card that comes in by a bite`,
          });
        }
      }
    }
    /* Queue Q31: an opportunist a condition deals a second time is a card. */
    for (const [id, c] of Object.entries(p.CONDITIONS.list)) {
      for (const dz of c.opportunists) {
        if (!cards.has(dz)) {
          ctx.addIssue({
            code: 'custom',
            path: ['CONDITIONS', 'list', id],
            message: `the condition "${id}" deals "${dz}", which is no card`,
          });
        }
      }
    }
    /* Queue Q39: a condition picked up during a game is one of the conditions. */
    for (const k of ['hiv', 'spleen'] as const) {
      if (!p.CONDITIONS.list[p.ACQUIRED[k]]) {
        ctx.addIssue({
          code: 'custom',
          path: ['ACQUIRED', k],
          message: `the acquired condition "${p.ACQUIRED[k]}" is no condition`,
        });
      }
    }
    /*
     * Queue Q30: a card a newborn catches from its mother is a card. One that comes only from the
     * mother is a card a pack brings, never one of today's deck, which a game with no newborn
     * would then never deal.
     */
    for (const [dz, m] of Object.entries(p.MOTHER.cards)) {
      if (!cards.has(dz)) {
        ctx.addIssue({
          code: 'custom',
          path: ['MOTHER', dz],
          message: `"${dz}" comes from the mother but is no card`,
        });
      }
      if (m.only && p.DECK_MASTER.some((c) => c.dz === dz)) {
        ctx.addIssue({
          code: 'custom',
          path: ['MOTHER', dz],
          message: `"${dz}" comes only from the mother but is in today's deck`,
        });
      }
    }
    /* An exemption for a card that does not exist is a licence nobody is using. */
    const deck = new Set(p.DECK_MASTER.map((c) => c.dz));
    for (const dz of p.NOVEL_ANTIGENS) {
      if (!deck.has(dz)) {
        ctx.addIssue({
          code: 'custom',
          path: ['NOVEL_ANTIGENS'],
          message: `"${dz}" is exempted from FAMILY but is not a card in the deck`,
        });
      }
      if (dz in p.FAMILY) {
        ctx.addIssue({
          code: 'custom',
          path: ['NOVEL_ANTIGENS'],
          message: `"${dz}" is exempted from FAMILY but ALSO has a FAMILY entry — pick one`,
        });
      }
    }
  });

/* ================================================================== *
 * TASK C3 — board geometry, regions, disease text, labels
 *
 * Extracted from tools/legacy/v2_ui.html. Same rules as above: validator
 * never constructor, strictObject everywhere, no `.default()`.
 * ================================================================== */

const Point = z.strictObject({ x: z.number(), y: z.number() });

/** Step keys are the strings "1", "2", … — the one place in the content with numeric keys. */
const stepKey = z.string().regex(/^[1-9]\d*$/, 'step keys must be positive integers as strings');

/**
 * THE FULL-BODY BOARD (docs/LOOK_PLAN.md §83, layout ruled 22 December 2026): every organ the
 * rules have, on the same canvas and round the same bloodstream as today's board. Written by
 * `pnpm geometry:full` from the ruling and held to the rules by the same parity checks. It is
 * drawn only in a game whose organs are not all on today's board; today's board and the print
 * are untouched by it.
 */
const FullLayoutS = z.strictObject({
  ORGAN_POS: byOrgan(Point),
  CHIP_POS: byOrgan(Point),
  BRANCH: byOrgan(z.record(stepKey, Point)),
  ROUTE: byRoute(z.record(stepKey, Point)),
  ENTRY: byRoute(z.strictObject({ x: z.number(), y: z.number(), t: z.string() })),
});

export const GeometryS = z.strictObject({
  VW: z.number().positive(),
  VH: z.number().positive(),
  HUB: Point,
  ORGAN_POS: byBoardOrgan(Point),
  CHIP_POS: byBoardOrgan(Point),
  BRANCH: byBoardOrgan(z.record(stepKey, Point)),
  ROUTE: byRoute(z.record(stepKey, Point)),
  ENTRY: byRoute(z.strictObject({ x: z.number(), y: z.number(), t: z.string() })),
  /**
   * S25 item 11 (4 September 2026): where each organ's and entry's label sits — below the icon
   * at the board's left and right, to the right of it at top and bottom — and the viewBox that
   * crops the canvas to the annotations plus a safe margin. Both derived by the generator from
   * the angles; the print follows the same data. Keys are the organ and route keys.
   */
  LABEL_SIDE: z.record(z.string(), z.enum(['below', 'right'])),
  VIEWBOX: z.strictObject({
    x: z.number(),
    y: z.number(),
    w: z.number().positive(),
    h: z.number().positive(),
  }),
  FULL: FullLayoutS,
});

const RegionKeyS = z.enum(['nose', 'gut', 'contact', 'wound', 'bite', 'blood', 'core']);

export const RegionsS = z.strictObject({
  REGIONS: z.record(
    RegionKeyS,
    z.strictObject({ cx: z.number(), cy: z.number(), scale: z.number().positive() }),
  ),
  REGION_BOX: z.record(
    RegionKeyS,
    z.strictObject({
      x: z.number(),
      y: z.number(),
      w: z.number().positive(),
      h: z.number().positive(),
    }),
  ),
  REGION_LABEL: z.record(RegionKeyS, z.string().min(1)),
});

/**
 * THE ANATOMICAL LAYOUT (P2.5 item 12, 5 September 2026) — the planning screen's second layout
 * of the same seven organs, beside the board geometry for the same reason `geometry.json`
 * exists: positions that live in a component drift; positions in content are checked.
 *
 * `FRAME` is the size of the space `ANATOMY_POS` is authored in. It was measured off the body
 * outline's picture when the positions were placed (5 September 2026). That picture left with the
 * rest of the art before Clay (2 October 2026); the outline is drawn in code now, in this same
 * space, and `packages/ui`'s AnatomyView test holds every placed organ and way in inside it. So
 * `FRAME` names no picture: a name for a file that does not exist is a claim nothing can check.
 * The positions are anatomical (brain in the head, liver under the patient's RIGHT ribs — the
 * viewer's left on a front-facing figure — spleen on the patient's left, kidneys lower and
 * posterior, marrow in the pelvis); Kartik checks them on the planning screen.
 */
export const AnatomyS = z.strictObject({
  FRAME: z.strictObject({
    w: z.number().int().positive(),
    h: z.number().int().positive(),
  }),
  ANATOMY_POS: byBoardOrgan(Point),
  /**
   * The six entry lanes and the bloodstream have no anatomy of their own (step 4, ruled
   * 5 September 2026 — option A): each entry is a chip ON the outline at its point of entry,
   * and the bloodstream a chip at the great vessels, top of the chest. Same pixel space.
   */
  ANATOMY_ENTRY: byRoute(Point),
  ANATOMY_HUB: Point,
  /**
   * THE WHOLE BODY'S FIGURE (docs/LOOK_PLAN.md §84, ruled 22 December 2026): the organs a pack adds
   * beyond the board's seven, on the same figure. `POS` places those that sit in one place, inside
   * the frame, at a coin of `SIZE`; `ALL_OVER` places those that are everywhere in the body (the
   * skin, the bones and joints, the muscles) in a column beside the figure, under a label at
   * `LABEL`, in the wider `VIEW` the figure is drawn in when any of them is in play. Between them,
   * every organ the rules know and the board does not draw, exactly once.
   */
  ANATOMY_FULL: z.strictObject({
    SIZE: z.number().positive(),
    POS: z.partialRecord(OrganKeyS, Point),
    ALL_OVER: z.partialRecord(OrganKeyS, Point),
    LABEL: Point,
    VIEW: z.strictObject({ x0: z.number().int(), w: z.number().int().positive() }),
  }),
});

/**
 * THE CELL CARDS (P2.5 item 12, block c) — the pathogen card's shape for the player's own
 * pieces: one entry per cell key, every field optional, a missing field rendering nothing.
 * Kartik's science; the file ships as a skeleton he fills. An entry may be empty; a field
 * that is present may not be an empty string — that is a placeholder pretending to be prose.
 */
const CellCardS = z.strictObject({
  role: z.string().min(1).optional(),
  home: z.string().min(1).optional(),
  bestAgainst: z.string().min(1).optional(),
  deficiency: z.string().min(1).optional(),
  fact: z.string().min(1).optional(),
});

export const CellCardsS = z.strictObject({
  CELL_CARDS: z.record(CellKeyS, CellCardS),
});

export const DiseasesS = z.strictObject({
  /** One-line hook shown on the card. Only a subset of diseases carry one. */
  FACT: z.record(z.string(), z.string().min(1)),
  /** d=discovered c=causes w=found p=prevent r=treat */
  DZINFO: z.record(
    z.string(),
    z.strictObject({
      d: z.string(),
      c: z.string(),
      w: z.string(),
      p: z.string(),
      r: z.string(),
    }),
  ),
  /** [contagious, severity, spread, persistence, rarity-label] — the card's stat block. */
  DZSTATS: z.record(
    z.string(),
    z.tuple([
      z.number().int().min(1).max(5),
      z.number().int().min(1).max(5),
      z.number().int().min(1).max(5),
      z.number().int().min(1).max(5),
      z.enum(['Common', 'Rare', 'Legendary']),
    ]),
  ),
  /**
   * The rulebook's fifteen "why it works this way" boxes (P2.6, the library; Kartik's ruling
   * that they belong there). His text, dashes repunctuated and nothing else; pinned word for
   * word to the rulebook document by the equivalence suite's `why-boxes.test.ts` (this
   * package's tests carry no Node types, and reading a .docx needs the file system). `help`
   * is the How to play section each
   * belongs to; the title is a UI catalogue label.
   */
  WHY: z
    .array(
      z.strictObject({
        key: z.string().regex(/^[a-zA-Z]+$/),
        help: z.enum(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10']),
        text: z.string().min(1),
      }),
    )
    .min(1),
  /**
   * The disease records that are not deck cards, and where each arises from (P2.6, the
   * library). `type` is the invader type the engine gives it; pinned to the deck, the disease
   * records, the toxin makers and the engine's rare events by `derived.test.ts` and the
   * equivalence suite. Every record has a parent. Until queue Q15 one had none, Diphtheria toxin,
   * which nothing released (docs/FINDINGS.md #23).
   */
  DERIVED: z.record(
    z.string(),
    z.strictObject({
      from: z.string(),
      type: InvaderTypeS,
      via: z.enum(['toxin', 'stage', 'rare']),
      rare: z.string().optional(),
    }),
  ),
});

export const LabelsS = z.strictObject({
  UM: z.record(CellKeyS, z.strictObject({ n: z.string(), r: z.string(), g: z.string().min(1) })),
  UI_: z.record(
    InvaderTypeS,
    z.strictObject({ n: z.string(), c: z.string(), g: z.string().min(1) }),
  ),
  /**
   * "Beat it" — how each pathogen TYPE is actually beaten, one sentence per type. A UI constant
   * in legacy (`v2_ui.html`, BEAT_BY_TYPE) that the string inventory and the C3 parity tables
   * never reached; moved into content for the pathogen card (P2.5, 4 Sep 2026) and pinned
   * against legacy like every other extracted table. Kartik's science; the diseases namespace.
   */
  BEAT_BY_TYPE: z.record(InvaderTypeS, z.string().min(1)),
  RNAME: byBoardOrgan(z.string().min(1)),
  RGLYPH: byBoardOrgan(z.string().min(1)),
  ORGAN_ART: byBoardOrgan(z.string().min(1)),
});

/**
 * THE BOARD PACK, with the cross-checks that are the entire point of C3.
 *
 * `superRefine` rather than a plain `refine`, so every violation is reported with its own path
 * instead of the first one aborting the rest. It runs AFTER shape validation and returns
 * nothing, so — like everything else here — it cannot rebuild a table.
 *
 * These checks are what make `geometry.json` a SINGLE SOURCE rather than merely a moved file.
 * Geometry and rules can now only disagree loudly. Before C3 they could disagree silently, and
 * the printed A2 board and the app were two independent copies of the same numbers.
 */
export function boardPackSchema(
  organs: Record<string, { branch: number }> = BOARD_ORGANS_FOR_PARITY,
  routes: Record<string, { len: number }> = ROUTES_FOR_PARITY,
  cells: readonly string[] = CELL_KEYS_FOR_PARITY,
  /** Every organ the rules have: the full-body board's (docs/LOOK_PLAN.md §83). */
  allOrgans: Record<string, { branch: number }> = ORGANS_FOR_PARITY,
) {
  return z
    .strictObject({
      ...PackStampS.shape,
      ...GeometryS.shape,
      ...RegionsS.shape,
      ...AnatomyS.shape,
      ...DiseasesS.shape,
      ...LabelsS.shape,
      ...CellCardsS.shape,
    })
    .superRefine((p, ctx) => {
      /** Every cell the rules know has a card entry (possibly empty), and nothing else does. */
      const carded = Object.keys(p.CELL_CARDS);
      for (const c of cells) {
        if (!carded.includes(c)) {
          ctx.addIssue({
            code: 'custom',
            path: ['CELL_CARDS', c],
            message: `rules list the cell "${c}" but labels/cells.json has no card entry for it`,
          });
        }
      }
      for (const c of carded) {
        if (!cells.includes(c)) {
          ctx.addIssue({
            code: 'custom',
            path: ['CELL_CARDS', c],
            message: `labels/cells.json carries a card for "${c}", which the rules do not list as a cell`,
          });
        }
      }
      /**
       * The anatomical layout: every organ the RULES know has a position, nothing else does,
       * and every position is inside the frame. The key enum already rejects a stranger; the
       * explicit set comparison is what names a rules organ that has no anatomy yet.
       */
      const ruleOrgans = Object.keys(organs).sort();
      const placed = Object.keys(p.ANATOMY_POS).sort();
      for (const o of ruleOrgans) {
        if (!placed.includes(o)) {
          ctx.addIssue({
            code: 'custom',
            path: ['ANATOMY_POS', o],
            message: `rules/board.json lists the organ "${o}" but anatomy.json gives it no position`,
          });
        }
      }
      for (const o of placed) {
        if (!ruleOrgans.includes(o)) {
          ctx.addIssue({
            code: 'custom',
            path: ['ANATOMY_POS', o],
            message: `anatomy.json places "${o}", which rules/board.json does not list as an organ`,
          });
        }
      }
      const inFrame = (pt: { x: number; y: number }, where: string[]): void => {
        if (pt.x < 0 || pt.x > p.FRAME.w || pt.y < 0 || pt.y > p.FRAME.h) {
          ctx.addIssue({
            code: 'custom',
            path: where,
            message: `point (${pt.x}, ${pt.y}) is outside the ${p.FRAME.w}x${p.FRAME.h} frame`,
          });
        }
      };
      for (const [o, pt] of Object.entries(p.ANATOMY_POS)) inFrame(pt, ['ANATOMY_POS', o]);
      for (const [r, pt] of Object.entries(p.ANATOMY_ENTRY)) inFrame(pt, ['ANATOMY_ENTRY', r]);
      inFrame(p.ANATOMY_HUB, ['ANATOMY_HUB']);
      /** The whole body's figure: every organ beyond the board's, once, inside its own space. */
      const full = p.ANATOMY_FULL;
      const fullPlaced = [...Object.keys(full.POS), ...Object.keys(full.ALL_OVER)];
      const beyondBoard = Object.keys(allOrgans).filter((o) => !(o in organs));
      for (const o of beyondBoard) {
        if (fullPlaced.filter((x) => x === o).length !== 1) {
          ctx.addIssue({
            code: 'custom',
            path: ['ANATOMY_FULL', o],
            message: `the organ "${o}" must be placed exactly once on the whole body's figure`,
          });
        }
      }
      for (const o of fullPlaced) {
        if (!beyondBoard.includes(o)) {
          ctx.addIssue({
            code: 'custom',
            path: ['ANATOMY_FULL', o],
            message: `the whole body's figure places "${o}", which is not an organ beyond the board's`,
          });
        }
      }
      for (const [o, pt] of Object.entries(full.POS))
        if (pt) inFrame(pt, ['ANATOMY_FULL', 'POS', o]);
      const inView = (pt: { x: number; y: number }, where: string[]): void => {
        if (
          pt.x < full.VIEW.x0 ||
          pt.x > full.VIEW.x0 + full.VIEW.w ||
          pt.y < 0 ||
          pt.y > p.FRAME.h
        ) {
          ctx.addIssue({
            code: 'custom',
            path: where,
            message: `point (${pt.x}, ${pt.y}) is outside the whole body's view`,
          });
        }
      };
      for (const [o, pt] of Object.entries(full.ALL_OVER))
        if (pt) inView(pt, ['ANATOMY_FULL', 'ALL_OVER', o]);
      inView(full.LABEL, ['ANATOMY_FULL', 'LABEL']);
      const ruleRoutes = Object.keys(routes).sort();
      const placedRoutes = Object.keys(p.ANATOMY_ENTRY).sort();
      for (const r of ruleRoutes) {
        if (!placedRoutes.includes(r)) {
          ctx.addIssue({
            code: 'custom',
            path: ['ANATOMY_ENTRY', r],
            message: `rules/board.json lists the route "${r}" but anatomy.json gives its entry no position`,
          });
        }
      }
      /* Every drawn point must be inside the viewBox. Catches a transposed or mistyped coordinate. */
      const inBox = (pt: { x: number; y: number }, where: string): void => {
        if (pt.x < 0 || pt.x > p.VW || pt.y < 0 || pt.y > p.VH) {
          ctx.addIssue({
            code: 'custom',
            path: where.split('.'),
            message: `point (${pt.x}, ${pt.y}) is outside the ${p.VW}x${p.VH} viewBox`,
          });
        }
      };
      inBox(p.HUB, 'HUB');
      type Layout = Pick<typeof p, 'ORGAN_POS' | 'CHIP_POS' | 'BRANCH' | 'ROUTE' | 'ENTRY'>;
      const checkLayout = (
        L: Layout,
        pre: string[],
        organs: Record<string, { branch: number }>,
      ): void => {
        const at = pre.length > 0 ? `${pre.join('.')}.` : '';
        for (const [o, pt] of Object.entries(L.ORGAN_POS)) inBox(pt, `${at}ORGAN_POS.${o}`);
        for (const [o, pt] of Object.entries(L.CHIP_POS)) inBox(pt, `${at}CHIP_POS.${o}`);
        for (const [o, steps] of Object.entries(L.BRANCH)) {
          for (const [s, pt] of Object.entries(steps)) inBox(pt, `${at}BRANCH.${o}.${s}`);
        }
        for (const [r, steps] of Object.entries(L.ROUTE)) {
          for (const [s, pt] of Object.entries(steps)) inBox(pt, `${at}ROUTE.${r}.${s}`);
        }
        for (const [r, e] of Object.entries(L.ENTRY)) inBox(e, `${at}ENTRY.${r}`);

        /**
         * PHYSICAL/DIGITAL PARITY, enforced rather than remembered (CLAUDE.md hard rule).
         *
         * The number of drawn steps on a branch must equal the branch length the RULES give that
         * organ, and likewise for routes. The Heart's 2-step branch (docs/FINDINGS.md #15) is the
         * case that makes this real: it is the only organ that differs, so it is exactly the one a
         * future edit would get wrong in one file and not the other.
         */
        for (const [o, steps] of Object.entries(L.BRANCH)) {
          const def = organs[o];
          if (!def) {
            // NOT a defensive arm: this fires when geometry.json and rules/board.json disagree
            // about which ORGANS EXIST, which is a different drift from a wrong step count and is
            // exactly what one source is supposed to make impossible.
            ctx.addIssue({
              code: 'custom',
              path: [...pre, 'BRANCH', o],
              message: `geometry draws a branch for "${o}", which rules/board.json does not list as an organ`,
            });
            continue;
          }
          const drawn = Object.keys(steps).length;
          if (drawn !== def.branch) {
            ctx.addIssue({
              code: 'custom',
              path: [...pre, 'BRANCH', o],
              message: `geometry draws ${drawn} branch steps but the rules give ${o} branch ${def.branch}`,
            });
          }
        }
        for (const [r, steps] of Object.entries(L.ROUTE)) {
          const def = routes[r];
          if (!def) {
            ctx.addIssue({
              code: 'custom',
              path: [...pre, 'ROUTE', r],
              message: `geometry draws a route "${r}", which rules/board.json does not list as a route`,
            });
            continue;
          }
          const drawn = Object.keys(steps).length;
          if (drawn !== def.len) {
            ctx.addIssue({
              code: 'custom',
              path: [...pre, 'ROUTE', r],
              message: `geometry draws ${drawn} route steps but the rules give ${r} length ${def.len}`,
            });
          }
        }
      };
      checkLayout(p, [], organs);
      checkLayout(p.FULL as Layout, ['FULL'], allOrgans);
      /* The full board places every organ the rules have. */
      for (const o of Object.keys(allOrgans)) {
        if (!(o in p.FULL.ORGAN_POS)) {
          ctx.addIssue({
            code: 'custom',
            path: ['FULL', 'ORGAN_POS', o],
            message: `the full-body board does not place "${o}", an organ the rules have`,
          });
        }
      }
    });
}

/**
 * The board pack, bound to the real rules tables.
 *
 * `boardPackSchema` takes them as parameters rather than closing over the import, for one
 * reason: it makes the "rules and geometry disagree about which organs exist" arm REACHABLE
 * FROM A TEST. The first draft indexed the rules table with `?? {}`, which the coverage gate
 * correctly excluded as a dead defensive arm — two more entries on a list that is explicitly a
 * liability, guarding a state the schema had already made impossible. That is the pattern of
 * docs/FINDINGS.md #22, and writing a new instance of it during the schema work that exists to
 * FIND it would have been the wrong direction. Injecting the tables turns two dead arms into
 * two live, tested checks.
 */
export const BoardPackS = boardPackSchema();

/* ------------------------------------------------------------------ *
 * the guided game's lesson
 * ------------------------------------------------------------------ */

/**
 * THE LESSON (ruled by Shantanu on 2 October 2026, `docs/LOOK_PLAN.md` §18 and §19): the guided
 * game's turns, written. What arrives on each, and the taps the player is led through, each as
 * the one action the engine is to be asked for. It is data: the engine is handed the arrivals
 * (`written`, queue Q13), the session plays the steps, and the screens light each in turn.
 *
 * `seed` is the dice. The lesson fixes the engine's random numbers for as long as the rails last,
 * and this is the seed that makes them fall the lesson's way: the crisis it names on the turn it
 * names, the NK Cell's roll a hit. It is found by search (`pnpm guide:seed`), and a test replays
 * the whole lesson with it against the real engine, so a seed that stops working fails a build.
 */
/**
 * WHAT A CARD TALKS ABOUT (ruled 16 October 2026, `docs/LOOK_PLAN.md` §29): shown undimmed while it
 * is up, and not pressable. Each is a disease by its name, on the board, or one of your cells by its
 * key. A step that acts on a disease shows it without being told; `show` names what else, or what
 * instead.
 */
const ShowS = z.array(z.string().min(1)).min(1).optional();

const LessonStepS = z.discriminatedUnion('do', [
  z.strictObject({
    id: z.string().min(1),
    show: ShowS,
    do: z.literal('produce'),
    family: FamilyKeyS,
    for: z.string().min(1),
  }),
  z.strictObject({
    id: z.string().min(1),
    show: ShowS,
    do: z.enum(['coat', 'neutralise', 'engulf', 'snipe', 'nk', 'antivenom', 'memory']),
    disease: z.string().min(1),
  }),
  z.strictObject({
    id: z.string().min(1),
    show: ShowS,
    do: z.literal('move'),
    cell: CellKeyS,
    route: RouteKeyS.optional(),
    organ: OrganKeyS.optional(),
    step: z.number().int().nonnegative(),
  }),
  z.strictObject({ id: z.string().min(1), show: ShowS, do: z.literal('recall'), cell: CellKeyS }),
  z.strictObject({ id: z.string().min(1), show: ShowS, do: z.literal('net') }),
  // Something the lesson SAYS and the player does not do: what the Helper T-Cell is, what was not
  // shown. It asks the engine for nothing. `cell` is what it points at, when it points at one.
  z.strictObject({
    id: z.string().min(1),
    show: ShowS,
    do: z.literal('tell'),
    cell: CellKeyS.optional(),
    points: z.literal('ap').optional(),
  }),
  z.strictObject({
    id: z.string().min(1),
    show: ShowS,
    do: z.literal('strike'),
    cell: z.enum(['macrophage', 'eosinophil']),
    disease: z.string().min(1),
  }),
  z.strictObject({
    id: z.string().min(1),
    show: ShowS,
    do: z.literal('resMove'),
    organ: OrganKeyS,
    step: z.number().int().nonnegative(),
  }),
  z.strictObject({
    id: z.string().min(1),
    show: ShowS,
    do: z.literal('resEngulf'),
    organ: OrganKeyS,
    disease: z.string().min(1),
  }),
  z.strictObject({
    id: z.string().min(1),
    show: ShowS,
    do: z.literal('resRecall'),
    organ: OrganKeyS,
  }),
]);

export const LessonS = z.strictObject({
  LESSON: z.strictObject({
    seed: z.number().int().nonnegative(),
    difficulty: DifficultyS,
    crisis: z.strictObject({ turn: z.number().int().positive(), event: z.string().min(1) }),
    turns: z
      .array(
        z.strictObject({
          arrive: z.array(z.string().min(1)),
          steps: z.array(LessonStepS),
          /** What the turn's End turn card talks about. */
          endShow: ShowS,
        }),
      )
      .min(1),
    chapters: z
      .array(
        z.strictObject({
          id: z.string().min(1),
          from: z.string().min(1).optional(),
          /** What the card that says what the chapter is about talks about. */
          show: ShowS,
        }),
      )
      .min(1),
  }),
});

/**
 * The lesson, bound to the rules it must agree with. They are parameters for the reason
 * `boardPackSchema`'s are: so that each disagreement is reachable from a test.
 */
export function guidePackSchema(
  cards: readonly string[] = CARDS_FOR_LESSON,
  family: Record<string, string> = FAMILY_FOR_LESSON,
  events: readonly string[] = EVENTS_FOR_LESSON,
  organs: Record<string, { branch: number }> = ORGANS_FOR_PARITY,
  routes: Record<string, { len: number }> = ROUTES_FOR_PARITY,
  cells: readonly string[] = CELL_KEYS_FOR_PARITY,
) {
  return LessonS.superRefine((p, ctx) => {
    const L = p.LESSON;
    const at = (...path: (string | number)[]): (string | number)[] => ['LESSON', ...path];
    if (!events.includes(L.crisis.event)) {
      ctx.addIssue({
        code: 'custom',
        path: at('crisis', 'event'),
        message: `the rules know no crisis named "${L.crisis.event}"`,
      });
    }
    if (L.crisis.turn > L.turns.length) {
      ctx.addIssue({
        code: 'custom',
        path: at('crisis', 'turn'),
        message: `the lesson's crisis is on turn ${String(L.crisis.turn)}, and the lesson has ${String(L.turns.length)} turns`,
      });
    }
    const ids = new Set<string>();
    const arrived = new Set<string>();
    /** What a card shows must be in the game when it is up: a cell, or a disease that has come. */
    const shows = (
      show: readonly string[] | undefined,
      path: (string | number)[],
      when: string,
    ): void => {
      (show ?? []).forEach((x, k) => {
        if (!cells.includes(x) && !arrived.has(x)) {
          ctx.addIssue({
            code: 'custom',
            path: [...path, k],
            message: `the card shows "${x}", which is no cell and has not arrived ${when}`,
          });
        }
      });
    };
    /** Each chapter's card about it, at the place it begins: shown before the arrivals there. */
    const chapterAt = new Map<string, number>();
    L.chapters.forEach((ch, c) => {
      if (ch.from !== undefined) chapterAt.set(ch.from, c);
    });
    L.turns.forEach((turn, t) => {
      // A chapter that begins a turn is said before that turn's cards are drawn.
      const opens = chapterAt.get(turn.steps[0]?.id ?? '');
      if (opens !== undefined)
        shows(
          L.chapters[opens]?.show,
          at('chapters', opens, 'show'),
          `before turn ${String(t + 1)}`,
        );
      turn.arrive.forEach((dz, k) => {
        if (!cards.includes(dz)) {
          ctx.addIssue({
            code: 'custom',
            path: at('turns', t, 'arrive', k),
            message: `no card is named "${dz}"`,
          });
        }
        arrived.add(dz);
      });
      turn.steps.forEach((step, i) => {
        const here = at('turns', t, 'steps', i);
        const mid = i > 0 ? chapterAt.get(step.id) : undefined;
        if (mid !== undefined)
          shows(L.chapters[mid]?.show, at('chapters', mid, 'show'), `by turn ${String(t + 1)}`);
        shows(step.show, [...here, 'show'], `by turn ${String(t + 1)}`);
        if (ids.has(step.id)) {
          ctx.addIssue({
            code: 'custom',
            path: [...here, 'id'],
            message: `two steps are named "${step.id}"`,
          });
        }
        ids.add(step.id);
        const disease = 'disease' in step ? step.disease : step.do === 'produce' ? step.for : null;
        if (disease !== null && !arrived.has(disease)) {
          ctx.addIssue({
            code: 'custom',
            path: here,
            message: `the step acts on "${disease}", which has not arrived by turn ${String(t + 1)}`,
          });
        }
        if (step.do === 'produce' && family[step.for] !== step.family) {
          ctx.addIssue({
            code: 'custom',
            path: [...here, 'family'],
            message: `${step.family} antibodies do not fit "${step.for}": its class is ${String(family[step.for])}`,
          });
        }
        if (step.do === 'move') {
          if ((step.route === undefined) === (step.organ === undefined)) {
            ctx.addIssue({
              code: 'custom',
              path: here,
              message: 'a move goes to a route or to an organ branch: name exactly one',
            });
          }
          if (step.cell === 'bcell') {
            ctx.addIssue({
              code: 'custom',
              path: [...here, 'cell'],
              message: 'the B-Cell never moves',
            });
          }
          const len = step.route !== undefined ? routes[step.route]?.len : undefined;
          if (len !== undefined && (step.step < 1 || step.step > len)) {
            ctx.addIssue({
              code: 'custom',
              path: [...here, 'step'],
              message: `the ${String(step.route)} route has steps 1 to ${String(len)}`,
            });
          }
        }
        if (step.do === 'move' || step.do === 'resMove') {
          const branch = step.organ !== undefined ? organs[step.organ]?.branch : undefined;
          if (branch !== undefined && step.step > branch) {
            ctx.addIssue({
              code: 'custom',
              path: [...here, 'step'],
              message: `the ${String(step.organ)} branch has steps 0 to ${String(branch)}`,
            });
          }
        }
      });
      shows(turn.endShow, at('turns', t, 'endShow'), `by turn ${String(t + 1)}`);
    });
    // THE CHAPTERS (step 3): the first begins at the beginning; each later one at a step the
    // lesson has, after the one before it; and no two share a name.
    const order = L.turns.flatMap((turn) => turn.steps.map((step) => step.id));
    let after = -1;
    const named = new Set<string>();
    L.chapters.forEach((ch, c) => {
      const here = at('chapters', c);
      if (named.has(ch.id)) {
        ctx.addIssue({
          code: 'custom',
          path: [...here, 'id'],
          message: `two chapters are named "${ch.id}"`,
        });
      }
      named.add(ch.id);
      if (c === 0) {
        if (ch.from !== undefined) {
          ctx.addIssue({
            code: 'custom',
            path: [...here, 'from'],
            message: 'the first chapter begins at the beginning, and names no step',
          });
        }
        return;
      }
      const i = ch.from === undefined ? -1 : order.indexOf(ch.from);
      if (i < 0) {
        ctx.addIssue({
          code: 'custom',
          path: [...here, 'from'],
          message: `chapter "${ch.id}" begins at "${String(ch.from)}", which is no step of the lesson`,
        });
      } else if (i <= after) {
        ctx.addIssue({
          code: 'custom',
          path: [...here, 'from'],
          message: `chapter "${ch.id}" begins before the chapter it follows`,
        });
      }
      after = Math.max(after, i);
    });
  });
}

export const GuidePackS = guidePackSchema();

/* ------------------------------------------------------------------ *
 * packs and modes (docs/LOOK_PLAN.md section 52)
 * ------------------------------------------------------------------ */

import diseasesBoardJson from './diseases/diseases.json';
import packStampJson from './rules/pack.json';

/** The tables whose rows the packs share out. Each key is a list in a pack's `brings`. */
export interface PackTables {
  readonly diseases: readonly string[];
  readonly cells: readonly string[];
  readonly organs: readonly string[];
  readonly routes: readonly string[];
  readonly classes: readonly string[];
  readonly events: readonly string[];
  readonly rareEvents: readonly string[];
}

/**
 * What the packs must share out between them (section 52): every row of these tables belongs to
 * exactly one pack. A disease is a card in the deck or an entry in the library, which also holds
 * what a card releases or turns into (a toxin, a reactivation).
 */
const TABLES_FOR_PACKS: PackTables = {
  diseases: [...new Set([...CARDS_FOR_LESSON, ...Object.keys(diseasesBoardJson.DZINFO)])],
  cells: CELL_KEYS_FOR_PARITY,
  organs: Object.keys(boardRulesJson.ORGANS),
  routes: boardRulesJson.ROUTE_KEYS as readonly string[],
  classes: familiesRulesJson.FAM_KEYS as readonly string[],
  events: EVENTS_FOR_LESSON,
  rareEvents: Object.keys(eventsRulesJson.RARE),
};

const SemverS = z.string().regex(/^\d+\.\d+\.\d+$/u, 'a version is three numbers, as 4.3.0');
const IdS = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]*$/u, 'an id is letters and digits, starting lower case');
const NamesS = z.array(z.string().min(1));

export const PacksS = z.strictObject({
  $meta: z.strictObject({ note: z.string() }),
  /** The mechanics this rules version can play. */
  MECHANICS: z.array(IdS).min(1),
  /** The medicines this rules version can play. */
  MEDICINES: z.array(IdS),
  PACKS: z
    .array(
      z.strictObject({
        id: IdS,
        /** Free, or locked until this device has it unlocked (the app's question). */
        access: z.enum(['free', 'locked']),
        /** The rules version the pack was written for: refused if newer than this one. */
        rules: SemverS,
        /** The packs it stands on: a mode that plays it must play them too. */
        needs: z.array(IdS),
        brings: z.strictObject({
          diseases: NamesS,
          cells: NamesS,
          organs: NamesS,
          routes: NamesS,
          classes: NamesS,
          events: NamesS,
          rareEvents: NamesS,
          medicines: NamesS,
          mechanics: NamesS,
        }),
      }),
    )
    .min(1),
});

export const ModesS = z.strictObject({
  $meta: z.strictObject({ note: z.string() }),
  MODES: z
    .array(
      z.strictObject({
        id: IdS,
        /** What kind of game it starts. The app knows how to start each kind. */
        kind: z.enum(['standard', 'lesson', 'scenario']),
        packs: z.array(IdS).min(1),
        players: z.array(z.enum(['alone', 'together'])).min(1),
        /** Offered on the screen that picks how to play. */
        choose: z.boolean(),
        /** The difficulty the mode is played on, where it is played on one only (queue Q31). */
        difficulty: z.enum(['training', 'normal', 'hard']).optional(),
      }),
    )
    .min(1),
});

/** A version as one number, so two compare: three parts of up to a thousand each. */
const versionNumber = (v: string): number =>
  v.split('.').reduce((n, part) => n * 1000 + Number(part), 0);
const newer = (a: string, b: string): boolean => versionNumber(a) > versionNumber(b);

/**
 * The packs and the modes, bound to the tables and the rules version they must agree with.
 * Parameters for the reason `guidePackSchema`'s are: so that each disagreement is reachable from
 * a test.
 */
export function packsSchema(
  tables: PackTables = TABLES_FOR_PACKS,
  rulesVersion: string = (packStampJson as { rulesVersion: string }).rulesVersion,
  boardOrgans: readonly string[] = boardRulesJson.ALL_ORGANS as readonly string[],
) {
  return z.strictObject({ packs: PacksS, modes: ModesS }).superRefine(({ packs, modes }, ctx) => {
    const ids = new Set<string>();
    packs.PACKS.forEach((p, i) => {
      const here = ['packs', 'PACKS', i];
      if (ids.has(p.id)) {
        ctx.addIssue({
          code: 'custom',
          path: [...here, 'id'],
          message: `two packs are named "${p.id}"`,
        });
      }
      ids.add(p.id);
      if (newer(p.rules, rulesVersion)) {
        ctx.addIssue({
          code: 'custom',
          path: [...here, 'rules'],
          message: `pack "${p.id}" was written for rules ${p.rules}, newer than this game's ${rulesVersion}`,
        });
      }
      p.brings.mechanics.forEach((m, k) => {
        if (!packs.MECHANICS.includes(m)) {
          ctx.addIssue({
            code: 'custom',
            path: [...here, 'brings', 'mechanics', k],
            message: `pack "${p.id}" brings the mechanic "${m}", which this rules version cannot play`,
          });
        }
      });
      p.brings.medicines.forEach((m, k) => {
        if (!packs.MEDICINES.includes(m)) {
          ctx.addIssue({
            code: 'custom',
            path: [...here, 'brings', 'medicines', k],
            message: `pack "${p.id}" brings the medicine "${m}", which this rules version cannot play`,
          });
        }
      });
    });
    packs.PACKS.forEach((p, i) => {
      p.needs.forEach((n, k) => {
        if (!ids.has(n) || n === p.id) {
          ctx.addIssue({
            code: 'custom',
            path: ['packs', 'PACKS', i, 'needs', k],
            message: `pack "${p.id}" needs "${n}", which is no other pack`,
          });
        }
      });
    });
    // Every row of every table belongs to exactly one pack, and a pack brings only rows there are.
    (Object.keys(tables) as (keyof PackTables)[]).forEach((table) => {
      const owner = new Map<string, string>();
      packs.PACKS.forEach((p, i) => {
        p.brings[table].forEach((row, k) => {
          const path = ['packs', 'PACKS', i, 'brings', table, k];
          if (!tables[table].includes(row)) {
            ctx.addIssue({
              code: 'custom',
              path,
              message: `pack "${p.id}" brings ${table} "${row}", which the game does not have`,
            });
          }
          const before = owner.get(row);
          if (before !== undefined) {
            ctx.addIssue({
              code: 'custom',
              path,
              message: `${table} "${row}" is brought by "${before}" and by "${p.id}"`,
            });
          }
          owner.set(row, p.id);
        });
      });
      tables[table].forEach((row) => {
        if (!owner.has(row)) {
          ctx.addIssue({
            code: 'custom',
            path: ['packs', 'PACKS'],
            message: `${table} "${row}" belongs to no pack`,
          });
        }
      });
    });
    // Every mechanic and medicine the rules version plays is in a pack, once.
    (['mechanics', 'medicines'] as const).forEach((kind) => {
      const all = kind === 'mechanics' ? packs.MECHANICS : packs.MEDICINES;
      all.forEach((m) => {
        const n = packs.PACKS.filter((p) => p.brings[kind].includes(m)).length;
        if (n !== 1) {
          ctx.addIssue({
            code: 'custom',
            path: ['packs', 'PACKS'],
            message: `the ${kind === 'mechanics' ? 'mechanic' : 'medicine'} "${m}" is in ${String(n)} packs, where it must be in one`,
          });
        }
      });
    });
    const modeIds = new Set<string>();
    modes.MODES.forEach((m, i) => {
      const here = ['modes', 'MODES', i];
      if (modeIds.has(m.id)) {
        ctx.addIssue({
          code: 'custom',
          path: [...here, 'id'],
          message: `two modes are named "${m.id}"`,
        });
      }
      modeIds.add(m.id);
      m.packs.forEach((id, k) => {
        const p = packs.PACKS.find((x) => x.id === id);
        if (p === undefined) {
          ctx.addIssue({
            code: 'custom',
            path: [...here, 'packs', k],
            message: `mode "${m.id}" plays "${id}", which is no pack`,
          });
          return;
        }
        // An organ the board does not draw yet is played by the engine only (queue Q21): a mode
        // that offers it to players would show them a board without it.
        if (m.choose) {
          p.brings.organs
            .filter((o) => !boardOrgans.includes(o))
            .forEach((o) => {
              ctx.addIssue({
                code: 'custom',
                path: [...here, 'choose'],
                message: `mode "${m.id}" is offered and plays the organ "${o}", which the board does not draw yet`,
              });
            });
        }
        p.needs.forEach((n) => {
          if (!m.packs.includes(n)) {
            ctx.addIssue({
              code: 'custom',
              path: [...here, 'packs'],
              message: `mode "${m.id}" plays "${id}", which needs "${n}", and does not play it`,
            });
          }
        });
      });
    });
    if (!modes.MODES.some((m) => m.choose)) {
      ctx.addIssue({
        code: 'custom',
        path: ['modes', 'MODES'],
        message: 'no mode is offered to choose',
      });
    }
  });
}

export const PacksAndModesS = packsSchema();

/* ------------------------------------------------------------------ *
 * Scenarios (docs/LOOK_PLAN.md section 52, the second foundation)
 * ------------------------------------------------------------------ */

import modesJsonForScenarios from './packs/modes.json';

/** One star of a scenario: what the player must have done when the game ends. */
/**
 * Whose star it is (queue Q50): the patient's, the body the player is, or the town's, the people the
 * outbreak reaches, or the one star for both in one game. A star with none is the patient's.
 */
const StarGroupS = { group: z.enum(['patient', 'town', 'both']).optional() };
const StarS = z.discriminatedUnion('kind', [
  /** The body is cleared and the game won. */
  z.strictObject({ kind: z.literal('won'), ...StarGroupS }),
  /** Won, by the end of this turn at the latest. */
  z.strictObject({
    kind: z.literal('wonBy'),
    turn: z.number().int().min(1).max(60),
    ...StarGroupS,
  }),
  /** Won, with at least this many organs at full integrity. */
  z.strictObject({
    kind: z.literal('organsWhole'),
    atLeast: z.number().int().min(1).max(20),
    ...StarGroupS,
  }),
  /** This organ never lost any integrity, all game. */
  z.strictObject({ kind: z.literal('organNeverHurt'), organ: IdS, ...StarGroupS }),
  /**
   * The outbreak's chain was cut by the end of this turn (queue Q50): its contacts traced, so
   * that it arrives no more from the turn after. Won or lost: it is the town's star, not the body's.
   */
  z.strictObject({
    kind: z.literal('stoppedBy'),
    turn: z.number().int().min(1).max(60),
    ...StarGroupS,
  }),
  /** The outbreak's germ named by the end of this turn, by any means (queue Q50). Won or lost. */
  z.strictObject({
    kind: z.literal('namedBy'),
    turn: z.number().int().min(1).max(60),
    ...StarGroupS,
  }),
  /** The hospital protected (queue Q50). Won or lost. */
  z.strictObject({ kind: z.literal('protected'), ...StarGroupS }),
  /** The patient saved and the chain cut by the end of this turn, in one game (queue Q50). */
  z.strictObject({
    kind: z.literal('savedBoth'),
    turn: z.number().int().min(1).max(60),
    ...StarGroupS,
  }),
]);

/**
 * A BADGE (queue Q50): earned once on this device and kept, for something done for the town. It is
 * kept on the device alone, and nothing about it is sent anywhere.
 */
const BadgeS = z.discriminatedUnion('kind', [
  /** The germ named by a right guess, with no samples sent to the lab. */
  z.strictObject({ kind: z.literal('namedFromClues'), id: IdS }),
  /** The chain cut by the end of this turn. */
  z.strictObject({ kind: z.literal('stoppedBy'), id: IdS, turn: z.number().int().min(1).max(60) }),
  /** The game won and the chain cut by the end of this turn, in one game. */
  z.strictObject({ kind: z.literal('savedBoth'), id: IdS, turn: z.number().int().min(1).max(60) }),
]);

const ChanceS = z.number().min(0).max(1);

/** An outbreak (queue Q48): its diseases' chances turn by turn, the background, its events. */
const OutbreakS = z.strictObject({
  arrivals: z
    .array(
      z.strictObject({
        dz: z.string().min(1),
        chance: z.array(ChanceS).min(1),
        novel: z.boolean().optional(),
        noVaccine: z.boolean().optional(),
        /** On top of the turn's ordinary infections, not in place of one (queue Q50). */
        onTop: z.literal(true).optional(),
        /** Where it arrives: an organ's branch, at this step from the organ (queue Q50). */
        at: z.strictObject({ organ: IdS, step: z.number().int().min(1) }).optional(),
        /** It arrives already inside the body's cells (queue Q50). */
        insideCells: z.literal(true).optional(),
      }),
    )
    .min(1),
  background: ChanceS,
  events: z.array(
    z.strictObject({
      turn: z.number().int().min(1),
      kind: z.enum(['reveal', 'stop']),
      dz: z.string().min(1),
    }),
  ),
  lastTurn: z.number().int().min(1).max(60).optional(),
  /** What the player may do about the outbreak itself (queue Q50). */
  response: z
    .strictObject({
      dz: z.string().min(1),
      answer: IdS,
      suspects: z.array(IdS).min(2),
      nameBy: z.number().int().min(1),
      cost: z.strictObject({
        guess: z.number().int().min(0),
        lab: z.number().int().min(0),
        protect: z.number().int().min(0),
        trace: z.number().int().min(0),
      }),
      protectTimes: ChanceS,
      traceAfter: z.number().int().min(0),
    })
    .optional(),
});

export const ScenariosS = z.strictObject({
  $meta: z.strictObject({ note: z.string() }),
  SCENARIOS: z.array(
    z.strictObject({
      id: IdS,
      /** The mode it is played in: a mode of kind scenario. */
      mode: IdS,
      difficulty: z.enum(['training', 'normal', 'hard']),
      /** Its dice: the same scenario is the same game every time it is played. */
      seed: z.number().int().min(1),
      /** What is already in the body when it begins (queue Q19). */
      placed: z.array(
        z.strictObject({ dz: z.string().min(1), step: z.number().int().min(1).optional() }),
      ),
      /** What arrives on its first turns, turn by turn (queue Q13). */
      written: z.array(z.array(z.string().min(1))),
      /**
       * One to seven stars, the first of them the one that counts as finishing it: at most three in
       * a group (the patient, the town, or none named) and one for both (queue Q50).
       */
      stars: z.array(StarS).min(1).max(7),
      badges: z.array(BadgeS).max(6).optional(),
      outbreak: OutbreakS.optional(),
      offered: z.boolean().optional(),
      sources: z
        .array(z.strictObject({ cite: z.string().min(1), url: z.string().url() }))
        .optional(),
    }),
  ),
});

/**
 * The scenarios, bound to the cards and the modes. Where a placed invader may stand is the
 * engine's to refuse, and a test makes every scenario in the real engine; this holds the names.
 */
export function scenariosSchema(
  cards: readonly string[] = CARDS_FOR_LESSON,
  modes: readonly { id: string; kind: string }[] = (
    modesJsonForScenarios as { MODES: { id: string; kind: string }[] }
  ).MODES,
  organs: readonly string[] = Object.keys(boardRulesJson.ORGANS),
) {
  return ScenariosS.superRefine((s, ctx) => {
    const ids = new Set<string>();
    s.SCENARIOS.forEach((sc, i) => {
      const here = ['SCENARIOS', i];
      const issue = (path: (string | number)[], message: string): void => {
        ctx.addIssue({ code: 'custom', path: [...here, ...path], message });
      };
      if (ids.has(sc.id)) issue(['id'], `two scenarios are named "${sc.id}"`);
      ids.add(sc.id);
      const mode = modes.find((m) => m.id === sc.mode);
      if (mode?.kind !== 'scenario')
        issue(['mode'], `scenario "${sc.id}" is played in "${sc.mode}", which is no scenario mode`);
      sc.placed.forEach((p, k) => {
        if (!cards.includes(p.dz)) issue(['placed', k, 'dz'], `no card is named "${p.dz}"`);
      });
      sc.written.forEach((turn, t) =>
        turn.forEach((dz, k) => {
          if (!cards.includes(dz)) issue(['written', t, k], `no card is named "${dz}"`);
        }),
      );
      if (sc.placed.length === 0 && sc.written.length === 0 && !sc.outbreak)
        issue([], `scenario "${sc.id}" sets nothing: it would be the standard game`);
      const o = sc.outbreak;
      if (o) {
        const dzs = o.arrivals.map((a) => a.dz);
        o.arrivals.forEach((a, k) => {
          if (!cards.includes(a.dz))
            issue(['outbreak', 'arrivals', k, 'dz'], `no card is named "${a.dz}"`);
        });
        if (new Set(dzs).size !== dzs.length)
          issue(['outbreak', 'arrivals'], `scenario "${sc.id}" names a disease twice`);
        const turns = Math.max(...o.arrivals.map((a) => a.chance.length));
        for (let t = 0; t < turns; t += 1) {
          const sum = o.arrivals.reduce((n, a) => n + (a.chance[t] ?? 0), 0);
          if (sum > 1 + 1e-9)
            issue(['outbreak', 'arrivals'], `the chances on turn ${String(t + 1)} add up past 1`);
        }
        o.events.forEach((e, k) => {
          if (!dzs.includes(e.dz))
            issue(['outbreak', 'events', k, 'dz'], `"${e.dz}" is not one of the outbreak's`);
        });
        o.arrivals.forEach((a, k) => {
          if (a.at && !organs.includes(a.at.organ))
            issue(['outbreak', 'arrivals', k, 'at', 'organ'], `no organ is named "${a.at.organ}"`);
        });
        const r = o.response;
        if (r) {
          if (!dzs.includes(r.dz))
            issue(['outbreak', 'response', 'dz'], `"${r.dz}" is not one of the outbreak's`);
          if (!r.suspects.includes(r.answer))
            issue(['outbreak', 'response', 'answer'], `the answer is not among the suspects`);
          if (new Set(r.suspects).size !== r.suspects.length)
            issue(['outbreak', 'response', 'suspects'], `a suspect is named twice`);
        }
      }
      const inGroup = (g: string | undefined): number =>
        sc.stars.filter((st) => st.group === g).length;
      for (const g of [undefined, 'patient', 'town'] as const)
        if (inGroup(g) > 3)
          issue(['stars'], `scenario "${sc.id}" has more than three stars in a group`);
      if (inGroup('both') > 1)
        issue(['stars'], `scenario "${sc.id}" has more than one star for both`);
      sc.stars.forEach((st, k) => {
        if (st.kind === 'organNeverHurt' && !organs.includes(st.organ))
          issue(['stars', k, 'organ'], `no organ is named "${st.organ}"`);
        if (
          (st.kind === 'stoppedBy' ||
            st.kind === 'namedBy' ||
            st.kind === 'protected' ||
            st.kind === 'savedBoth') &&
          !o?.response
        )
          issue(['stars', k], `scenario "${sc.id}" has no response for this star to read`);
      });
      if (sc.badges?.length && !o?.response)
        issue(['badges'], `scenario "${sc.id}" has badges but no response to earn them`);
      const badgeIds = (sc.badges ?? []).map((b) => b.id);
      if (new Set(badgeIds).size !== badgeIds.length) issue(['badges'], `a badge is named twice`);
      if (sc.offered && !(sc.sources && sc.sources.length))
        issue(['sources'], `scenario "${sc.id}" is offered with no source for its figures`);
    });
  });
}
