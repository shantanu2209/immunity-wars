/**
 * The bundled rules pack: load, validate, export.
 *
 * TASK C2. The tables are JSON now, generated at C2 from the C1 TypeScript values rather than
 * retyped — the same equal-by-construction method B1 used — and then verified against legacy
 * anyway by tests/equivalence/src/data.test.ts, key order included.
 *
 * THE ONE RULE THIS FILE EXISTS TO ENFORCE:
 *
 *     Zod's job is to THROW. Its return value is discarded, and every exported value is the
 *     object that came out of JSON.parse, untouched.
 *
 * `parseRules()` below calls `.parse()` for its side effect and does not use the result. That
 * looks wrong at a glance, so: `z.object` REBUILDS the object it validates, in SCHEMA key order,
 * and `z.record` with a key enum does the same in ENUM order — both measured before this file
 * was written, both recorded in schema.ts. Key order is load-bearing here (TROPISM feeds
 * rollOrgan, FAM_KEYS feeds the kidney leak), so a rebuilt table is a live bug.
 *
 * Discarding the output is also what lets the schemas be MAXIMALLY strict — exact key sets, key
 * enums, strictObject throughout — since no amount of reordering in a discarded value can reach
 * anything. Strict validation and untouched key order, rather than a trade between them.
 *
 * The casts below are therefore doing real work and are not decoration: they re-attach the
 * precise types to values Zod has just proved conform to them.
 */

import type {
  Card,
  CellCard,
  CellKey,
  CellLabel,
  Difficulty,
  DifficultyDef,
  DerivedEntry,
  DiseaseInfo,
  DiseaseStats,
  WhyEntry,
  EventDef,
  FamilyDef,
  FamilyKey,
  Flags,
  AnatomyFull,
  FrameDef,
  Lesson,
  ModeDef,
  ScenarioDef,
  PackDef,
  InvaderLabel,
  InvaderType,
  OrganDef,
  OrganKey,
  Point,
  RareDef,
  Region,
  RegionBox,
  RegionKey,
  RouteDef,
  RouteKey,
} from './types.js';

import { BoardPackS, GuidePackS, PacksAndModesS, RulesPackS, scenariosSchema } from './schema.js';

import engineI18nEnJson from './i18n/en/engine.json';
import uiI18nEnJson from './i18n/en/ui.json';
import glossaryI18nEnJson from './i18n/en/glossary.json';
import engineI18nHiJson from './i18n/hi/engine.json';
import glossaryI18nHiJson from './i18n/hi/glossary.json';
import libraryI18nHiJson from './i18n/hi/library.json';
import namesI18nHiJson from './i18n/hi/names.json';
import uiI18nHiJson from './i18n/hi/ui.json';
import boardJson from './rules/board.json';
import deckJson from './rules/deck.json';
import eventsJson from './rules/events.json';
import familiesJson from './rules/families.json';
import invadersJson from './rules/invaders.json';
import packJson from './rules/pack.json';
import tropismJson from './rules/tropism.json';
import tuningJson from './rules/tuning.json';

import anatomyJson from './board/anatomy.json';
import geometryJson from './board/geometry.json';
import regionsJson from './board/regions.json';
import diseasesJson from './diseases/diseases.json';
import whyJson from './diseases/why.json';
import derivedJson from './rules/derived.json';
import cellsJson from './labels/cells.json';
import labelsJson from './labels/labels.json';
import lessonJson from './guide/lesson.json';
import modesJson from './packs/modes.json';
import packsJson from './packs/packs.json';
import scenariosJson from './scenarios/scenarios.json';

/**
 * Assembled, validated, and returned UNCHANGED.
 *
 * The spread builds a fresh top-level object, which is fine: nothing iterates the pack itself.
 * What must not be rebuilt is each TABLE, and no table is — every value below is the identical
 * object reference that came from its JSON module.
 */
function parseRules(): Record<string, unknown> {
  const raw: Record<string, unknown> = {
    ...packJson,
    ...boardJson,
    ...deckJson,
    ...eventsJson,
    ...familiesJson,
    ...invadersJson,
    ...tropismJson,
    ...tuningJson,
  };
  // Throws a ZodError naming the exact path on any malformed pack. Return value INTENTIONALLY
  // discarded — see the header. Do not "fix" this to `return RulesPackS.parse(raw)`.
  RulesPackS.parse(raw);
  return raw;
}

/** Same contract as parseRules: validate, then return the ORIGINAL. See the header. */
function parseBoard(): Record<string, unknown> {
  const raw: Record<string, unknown> = {
    ...packJson,
    ...geometryJson,
    ...regionsJson,
    ...anatomyJson,
    ...diseasesJson,
    ...whyJson,
    ...derivedJson,
    ...labelsJson,
    ...cellsJson,
  };
  BoardPackS.parse(raw);
  return raw;
}

/** The guided game's lesson: validated against the cards and the board, returned as it is. */
function parseGuide(): Record<string, unknown> {
  const raw: Record<string, unknown> = { ...lessonJson };
  GuidePackS.parse(raw);
  return raw;
}

/** The packs and the modes (section 52): validated against the tables they share out. */
function parsePacks(): Record<string, unknown> {
  PacksAndModesS.parse({ packs: packsJson, modes: modesJson });
  return { PACKS: packsJson.PACKS, MODES: modesJson.MODES };
}

/** The scenarios (section 52, the second foundation): validated against the cards and the modes. */
function parseScenarios(): Record<string, unknown> {
  scenariosSchema().parse(scenariosJson);
  return { SCENARIOS: scenariosJson.SCENARIOS };
}

const pack = {
  ...parseRules(),
  ...parseBoard(),
  ...parseGuide(),
  ...parsePacks(),
  ...parseScenarios(),
};

/**
 * The pack stamp. **Every network message carries `RULES_VERSION`** (P3.2: stamped by the
 * protocol's `encode`, refused on mismatch). **Saved game state does not** — that is seam 7's
 * deferred pack check. This comment read "every state and network message carries rulesVersion"
 * from Phase 1, when neither did (docs/FINDINGS.md #26); it is now half true, and says which half.
 *
 * THE HISTORY, since `pack.json` cannot carry one. Rules 3.1.0 and content 1.0.0 from Task C2
 * until the engine change queue (30 September 2026, docs/ENGINE_CHANGE_QUEUE.md), which moved
 * them to 4.0.0 and 1.1.0. The rules play differently: a new action, a resident's Recall;
 * antivenom teaches no memory; antibodies may attempt a trypanosome; degranulate burns only the
 * organ the fight is in. The content gained Pathogen X's declared tropism, six of the actions'
 * numbers and new sentences. The relay refuses any other rules version exactly, so a phone still
 * on 3.1.0 is told to update. Then rules 4.1.0 and content 1.2.0 (queue Q11, 30 September 2026):
 * a venom is never remembered, and the help text states the queue's rules. Then rules 4.1.1 and
 * content 1.3.0 (2 October 2026, docs/DEVIATIONS.md #12): the gentlest difficulty is called Easy.
 * The rules play exactly as they did; the engine said Training in one message, and
 * that word changed, so the two ends of a game played together must be on the same wording. Then
 * rules 4.1.2 and content 1.4.0 (2 October 2026, docs/DEVIATIONS.md #14), for the same reason: the
 * engine said "tagged" in three sentences, and they say coated. The guided game's written turns
 * (queue Q13) did not move either version, by ruling. Then rules 4.2.0 and content 1.5.0 (queue
 * Q15, 2 October 2026, docs/DEVIATIONS.md #15): the deck plays differently. Diphtheria and Anthrax
 * are bacteria that release their toxins, where they were toxin cards. Then rules 4.3.0 and
 * content 1.6.0 (queues Q17 and Q18, 6 December 2026, docs/DEVIATIONS.md #17 and #18): a NET holds
 * only what is outside cells, and transfusion malaria arrives in the blood with no liver stage.
 */
export const PACK_ID = pack['packId'] as string;
export const PACK_VERSION = pack['packVersion'] as string;
export const RULES_VERSION = pack['rulesVersion'] as string;

/* --- board --- */
export const ORGANS = pack['ORGANS'] as Record<OrganKey, OrganDef>;
export const ALL_ORGANS = pack['ALL_ORGANS'] as readonly OrganKey[];
export const ORGAN_SETS = pack['ORGAN_SETS'] as Record<Difficulty, readonly OrganKey[]>;
export const ROUTES = pack['ROUTES'] as Record<RouteKey, RouteDef>;
export const ROUTE_KEYS = pack['ROUTE_KEYS'] as readonly RouteKey[];
export const LYMPH_GROUP = pack['LYMPH_GROUP'] as Record<RouteKey, string | null>;
export const PAIR = pack['PAIR'] as Record<string, RouteKey>;
export const LYMPH_STEP = pack['LYMPH_STEP'] as number;
export const LYMPH_NODES = pack['LYMPH_NODES'] as {
  readonly integrity: number;
  readonly holds: number;
  readonly damageEvery: number;
  readonly lodges: readonly string[];
  readonly resident: string;
};
export const RESIDENT_NAME = pack['RESIDENT_NAME'] as Record<OrganKey, string>;

/* --- deck --- */
export const DECK_MASTER = pack['DECK_MASTER'] as readonly Card[];
/** Queue Q23: the cards a pack brings beyond today's deck, dealt only where a pool names them. */
export const DECK_MORE = pack['DECK_MORE'] as readonly Card[];

/* --- events --- */
export const EVENTS = pack['EVENTS'] as Record<string, EventDef>;
export const BAD_POOL = pack['BAD_POOL'] as readonly string[];
export const GOOD_POOL = pack['GOOD_POOL'] as readonly string[];
export const RARE = pack['RARE'] as Record<string, RareDef>;

/* --- families --- */
export const FAMILIES = pack['FAMILIES'] as Record<FamilyKey, FamilyDef>;
export const FAM_KEYS = pack['FAM_KEYS'] as readonly FamilyKey[];
export const FAMILY = pack['FAMILY'] as Record<string, FamilyKey>;
/**
 * Diseases with NO antigen class, by declaration rather than by omission.
 *
 * A Set for the same reason NOT_ALIVE is one: `famOf` consults it on every invader. The schema
 * guarantees every entry is a real card and that none also has a FAMILY entry.
 *
 * docs/DEVIATIONS.md #5 / docs/FINDINGS.md #13.
 */
export const NOVEL_ANTIGENS: ReadonlySet<string> = new Set(pack['NOVEL_ANTIGENS'] as string[]);

/* --- invaders --- */
export const INV_HP = pack['INV_HP'] as Record<InvaderType, number>;
export const INV_SPEED = pack['INV_SPEED'] as Record<InvaderType, number>;
export const FAST_DISEASE = pack['FAST_DISEASE'] as Record<string, number>;
/**
 * The one declared JSON exception: a Set cannot be serialised, so it ships as an array and the
 * Set is rebuilt here. Constructed in content rather than in the engine, because "which invader
 * types are not alive" is a fact about the content, not a rule about play.
 */
export const NOT_ALIVE: ReadonlySet<InvaderType> = new Set(pack['NOT_ALIVE'] as InvaderType[]);
export const TOXIN_MAKERS = pack['TOXIN_MAKERS'] as Record<string, string>;

/* --- tropism --- */
export const TROPISM = pack['TROPISM'] as Record<string, readonly OrganKey[] | 'any'>;
/** Queue Q22: where a disease really goes, used when every organ named is in play. */
export const TROPISM_REAL = pack['TROPISM_REAL'] as Record<string, readonly OrganKey[]>;
/** Queue Q27: where a germ of the body's own flora lives, harmlessly: an organ, or the mouth. */
export const FLORA = pack['FLORA'] as Record<string, OrganKey | 'mouth'>;
/** Queue Q31: the long-term conditions a weakened body may start with. */
export const CONDITIONS = pack['CONDITIONS'] as {
  readonly most: number;
  readonly list: Record<
    string,
    {
      readonly name: string;
      readonly tell: string;
      readonly apLess?: number;
      readonly capLess?: number;
      readonly produceLess?: number;
      readonly noMemory?: true;
      readonly noHelper?: true;
      readonly killerRangeLess?: number;
      readonly neutrophilWait?: number;
      readonly healSlower?: number;
      readonly furtherIn?: readonly RouteKey[];
      readonly chronic?: OrganKey;
      readonly opportunists: readonly string[];
    }
  >;
};
/** The conditions a body picks up during a game (queue Q39). */
export const ACQUIRED = pack['ACQUIRED'] as {
  readonly hivAfter: number;
  readonly hiv: string;
  readonly measlesForgets: number;
  readonly spleen: string;
};
/** Queue Q30: the cards a newborn catches from its mother, and how. */
export const MOTHER = pack['MOTHER'] as {
  readonly turns: number;
  readonly cards: Record<
    string,
    {
      readonly route: 'placenta' | 'birth';
      readonly organs?: readonly OrganKey[];
      readonly only?: true;
    }
  >;
};

/** Queue Q44: the cards that infest the skin, and the germs each passes on by a bite. */
export const VECTORS = pack['VECTORS'] as {
  readonly every: number;
  readonly carries: Record<string, readonly string[]>;
};

/* --- tuning --- */
export const CELL_KEYS = pack['CELL_KEYS'] as readonly CellKey[];
export const SPEED = pack['SPEED'] as Record<CellKey, number>;
export const CNAME = pack['CNAME'] as Record<string, string>;
export const DIFF = pack['DIFF'] as Record<Difficulty, DifficultyDef>;
export const SPAWN_TABLE = pack['SPAWN_TABLE'] as Record<Difficulty, readonly number[]>;
export const FLAGS = pack['FLAGS'] as Flags;
export const NK_RANGE = pack['NK_RANGE'] as number;
export const NK_HITS = pack['NK_HITS'] as number;
export const NEUTRALISE_TOXIN_AP = pack['NEUTRALISE_TOXIN_AP'] as number;
export const ANTIVENOM_AP = pack['ANTIVENOM_AP'] as number;
export const DEGRANULATE_AP = pack['DEGRANULATE_AP'] as number;
export const DEGRANULATE_DAMAGE = pack['DEGRANULATE_DAMAGE'] as number;
export const STRIKE_DAMAGE = pack['STRIKE_DAMAGE'] as { eosinophil: number; macrophage: number };
export const MEMORY_RESPONSE_AP_HARD = pack['MEMORY_RESPONSE_AP_HARD'] as number;
export const ANTIBODY_RATE = pack['ANTIBODY_RATE'] as number;
export const ANTIBODY_CAP = pack['ANTIBODY_CAP'] as number;
export const AB_CAP_FAM_BY_DIFF = pack['AB_CAP_FAM_BY_DIFF'] as Record<Difficulty, number>;
export const AB_CAP_FAM = pack['AB_CAP_FAM'] as number;
export const AFFINITY_AT = pack['AFFINITY_AT'] as number;
export const PRESENT_TIER_BY_DIFF = pack['PRESENT_TIER_BY_DIFF'] as Record<
  Difficulty,
  readonly number[]
>;
export const PRESENT_TIER = pack['PRESENT_TIER'] as readonly number[];
export const RATE_CAP_BY_DIFF = pack['RATE_CAP_BY_DIFF'] as Record<Difficulty, number>;
export const INFECT_ON = pack['INFECT_ON'] as number;
export const BURST_ON = pack['BURST_ON'] as number;
export const SNIPE_RANGE = pack['SNIPE_RANGE'] as number;
export const SNIPE_RANGE_BY_DIFF = pack['SNIPE_RANGE_BY_DIFF'] as Record<Difficulty, number>;
export const NEUTROPHIL_REGEN = pack['NEUTROPHIL_REGEN'] as number;
export const NEUTROPHIL_REGEN_HELPED = pack['NEUTROPHIL_REGEN_HELPED'] as number;
export const EOSINOPHIL_REGEN = pack['EOSINOPHIL_REGEN'] as number;
export const TOXIN_AFTER = pack['TOXIN_AFTER'] as number;
export const MALARIA_LIVER_TURNS = pack['MALARIA_LIVER_TURNS'] as number;
export const ANTIVENOM_CHARGES = pack['ANTIVENOM_CHARGES'] as number;
export const ANTIVENOM_ORDER = pack['ANTIVENOM_ORDER'] as number;
export const WORM_MAX_PER_GAME = pack['WORM_MAX_PER_GAME'] as number;
export const WORM_MAX_PER_TURN = pack['WORM_MAX_PER_TURN'] as number;
export const WORM_DAMAGE_EVERY = pack['WORM_DAMAGE_EVERY'] as number;
export const HEAL_AFTER = pack['HEAL_AFTER'] as number;
export const GRACE_CLEAR = pack['GRACE_CLEAR'] as number;
export const SPACE_CAP = pack['SPACE_CAP'] as number;
export const REINFECT_PC = pack['REINFECT_PC'] as number;
export const VACCINE_COST = pack['VACCINE_COST'] as number;
export const CLONE_COST = pack['CLONE_COST'] as number;
export const MEMORY_BOOST = pack['MEMORY_BOOST'] as number;

/* ================================================================== *
 * TASK C3 — the board pack: geometry, regions, disease text, labels
 * ================================================================== */

/**
 * `geometry.json` IS THE SINGLE SOURCE FOR BOARD COORDINATES. Read this before editing one.
 *
 * docs/PHASE1_BRIEF.md §3: it is the source for the on-screen SVG board **and** for the printed
 * A2 artwork. CLAUDE.md states it as a hard rule — "Board geometry has one source:
 * packages/content/board/geometry.json. Never hardcode coordinates elsewhere."
 *
 * WHAT CONSUMES IT
 *   today    nothing — the legacy UI still carries its own copy, and Task C is extraction only
 *   Phase 2  the React/SVG board renders from it (BRIEF §5, "SVG board generated from
 *            content/board/geometry.json"), and the legacy copy is deleted at that point
 *   Phase 2  THE PRINTED A2 BOARD MUST BE GENERATED FROM IT TOO. This is the half that is easy
 *            to skip, and skipping it re-opens exactly the drift the file exists to close: a
 *            coordinate corrected on screen and not on the paper the game is actually played on.
 *
 * The drift is not hypothetical for this project. The brain-branch change (docs/FINDINGS.md #2,
 * #17) had to be applied by hand in two places, and there is no record of the balance simulation
 * being re-run afterwards. One source is the structural fix for that class of problem; a second
 * copy anywhere brings it straight back.
 *
 * The schema's parity check enforces the part a comment cannot: the number of drawn branch and
 * route steps must equal the lengths in `rules/board.json`. Geometry and rules can disagree
 * loudly now, and only loudly.
 */

/* --- geometry --- */
export const VW = pack['VW'] as number;
export const VH = pack['VH'] as number;
/** S25 item 11: the crop of the canvas to the annotations plus a margin, and each label's side. */
export const VIEWBOX = pack['VIEWBOX'] as { x: number; y: number; w: number; h: number };
export const LABEL_SIDE = pack['LABEL_SIDE'] as Record<string, 'below' | 'right'>;
export const HUB = pack['HUB'] as Point;
export const ORGAN_POS = pack['ORGAN_POS'] as Record<OrganKey, Point>;
export const CHIP_POS = pack['CHIP_POS'] as Record<OrganKey, Point>;
export const BRANCH = pack['BRANCH'] as Record<OrganKey, Record<string, Point>>;
export const ROUTE = pack['ROUTE'] as Record<RouteKey, Record<string, Point>>;
export const ENTRY = pack['ENTRY'] as Record<RouteKey, Point & { t: string }>;
/**
 * The full-body board (docs/LOOK_PLAN.md §83): every organ, drawn only in a game whose organs are
 * not all on today's board. Same canvas, same bloodstream, same radii; written by
 * `pnpm geometry:full` from the layout ruled on 22 December 2026.
 */
export const FULL_GEOMETRY = pack['FULL'] as {
  ORGAN_POS: Record<string, Point>;
  CHIP_POS: Record<string, Point>;
  BRANCH: Record<string, Record<string, Point>>;
  ROUTE: Record<RouteKey, Record<string, Point>>;
  ENTRY: Record<RouteKey, Point & { t: string }>;
};

/* --- the anatomical layout (P2.5 item 12): the frame asset and organ positions in its pixel space --- */
export const FRAME = pack['FRAME'] as FrameDef;
export const ANATOMY_POS = pack['ANATOMY_POS'] as Record<OrganKey, Point>;
/** Entry chips on the outline at the point of entry, and the bloodstream at the great vessels. */
export const ANATOMY_ENTRY = pack['ANATOMY_ENTRY'] as Record<RouteKey, Point>;
export const ANATOMY_HUB = pack['ANATOMY_HUB'] as Point;
/** The whole body's figure: the organs a pack adds, placed on it or beside it (§84). */
export const ANATOMY_FULL = pack['ANATOMY_FULL'] as AnatomyFull;

/* --- the guided game --- */
/** The lesson's turns, written (`docs/LOOK_PLAN.md` §19): what arrives, and what the player is led to. */
export const LESSON = pack['LESSON'] as Lesson;

/* --- packs and modes (docs/LOOK_PLAN.md section 52) --- */
/** Every pack: what it brings, and whether it is free or locked. The core pack is today's game. */
export const PACKS = pack['PACKS'] as readonly PackDef[];
/** The ways to play, each a set of packs. */
export const MODES = pack['MODES'] as readonly ModeDef[];
/** The scenarios: a set start, set arrivals, its dice, and its stars. */
export const SCENARIOS = pack['SCENARIOS'] as readonly ScenarioDef[];

/* --- regions (the phone-size zoom targets) --- */
export const REGIONS = pack['REGIONS'] as Record<RegionKey, Region>;
export const REGION_BOX = pack['REGION_BOX'] as Record<RegionKey, RegionBox>;
export const REGION_LABEL = pack['REGION_LABEL'] as Record<RegionKey, string>;

/* --- disease text and stat blocks --- */
export const FACT = pack['FACT'] as Record<string, string>;
export const DZINFO = pack['DZINFO'] as Record<string, DiseaseInfo>;
/** Legacy calls this `S`; docs/PHASE1_BRIEF.md §3 renames it DZSTATS on extraction. */
export const DZSTATS = pack['DZSTATS'] as Record<string, DiseaseStats>;
/** The rulebook's "why it works this way" boxes, in its order; Kartik's words, pinned to the
 *  document by the equivalence suite's `why-boxes.test.ts`. The library's own section (P2.6). */
export const WHY = pack['WHY'] as readonly WhyEntry[];
/** The disease records that are not deck cards, and where each arises from (P2.6, the
 *  library; `derived.test.ts` and the equivalence suite hold it to the deck and the engine). */
export const DERIVED = pack['DERIVED'] as Record<string, DerivedEntry>;

/* --- labels and glyphs --- */
export const UM = pack['UM'] as Record<CellKey, CellLabel>;
export const UI_ = pack['UI_'] as Record<InvaderType, InvaderLabel>;
/** How each pathogen type is beaten — the card's "Beat it" line. Legacy's BEAT_BY_TYPE. */
export const BEAT_BY_TYPE = pack['BEAT_BY_TYPE'] as Record<InvaderType, string>;
/**
 * Byte-identical to RESIDENT_NAME in the rules pack, and that is asserted rather than assumed —
 * see the parity test in load.test.ts. Two copies exist because legacy has two; Phase 2 collapses
 * them when the UI stops reading its own.
 */
export const RNAME = pack['RNAME'] as Record<OrganKey, string>;
export const RGLYPH = pack['RGLYPH'] as Record<OrganKey, string>;
export const ORGAN_ART = pack['ORGAN_ART'] as Record<OrganKey, string>;
/** The cell cards (P2.5 item 12): one entry per cell key, fields optional, Kartik fills them. */
export const CELL_CARDS = pack['CELL_CARDS'] as Record<CellKey, CellCard>;

/**
 * The UI's i18n catalogue (en), hand-authored as P2.5 builds screens. Validated at the trust
 * boundary like every other content file: every non-$ key maps to a string. Consumers reach
 * it through packages/ui's t(); the eslint rule iw/no-hardcoded-jsx-text (negative-controlled)
 * is what forces that path.
 */
export function buildUiCatalogue(
  raw: Record<string, unknown>,
  file = 'i18n/en/ui.json',
): Record<string, string> {
  const entries = Object.entries(raw).filter(([k]) => !k.startsWith('$'));
  for (const [k, v] of entries) {
    // A validator that had never fired: extracted from the module-load IIFE so load.test.ts
    // can make it throw on purpose (and require the real catalogue to build) — the coverage
    // gate had listed this arm as unreachable (FINDINGS #51's PR run).
    if (typeof v !== 'string') throw new Error(`${file}: key ${k} is not a string`);
  }
  return Object.fromEntries(entries as [string, string][]);
}

export const UI_I18N_EN: Record<string, string> = buildUiCatalogue(
  uiI18nEnJson as Record<string, unknown>,
);

/**
 * The ENGINE catalogue (en) — the Phase 1 extraction of every player-visible engine string,
 * keyed by id. Consumed from P2.5 by packages/ui's engineText(), which maps the English the
 * frozen engine returns back to its entry; the Hindi edition translates this file.
 */
export const ENGINE_I18N_EN: Record<string, string> = buildUiCatalogue(
  engineI18nEnJson as Record<string, unknown>,
  'i18n/en/engine.json',
);

/**
 * THE HINDI EDITION (24 November 2026): the same two catalogues translated, keyed as the English
 * ones are, plus the names the content pack holds as data (cells, kinds, organs, routes, classes,
 * events, residents, tiers, the diseases) which the tables cannot carry twice, and a glossary of
 * the terms a player meets that are not everyday words. `i18n-hi.test.ts` holds each Hindi
 * file to its English: every key, every placeholder, no dash. The screens choose a locale
 * through packages/ui's setLocale(); the engine still writes English, and engineText() maps
 * each line back to its key and renders the Hindi for it.
 */
export const UI_I18N_HI: Record<string, string> = buildUiCatalogue(
  uiI18nHiJson as Record<string, unknown>,
  'i18n/hi/ui.json',
);
export const ENGINE_I18N_HI: Record<string, string> = buildUiCatalogue(
  engineI18nHiJson as Record<string, unknown>,
  'i18n/hi/engine.json',
);
export const NAMES_I18N_HI: Record<string, string> = buildUiCatalogue(
  namesI18nHiJson as Record<string, unknown>,
  'i18n/hi/names.json',
);
export const GLOSSARY_I18N_EN: Record<string, string> = buildUiCatalogue(
  glossaryI18nEnJson as Record<string, unknown>,
  'i18n/en/glossary.json',
);
export const GLOSSARY_I18N_HI: Record<string, string> = buildUiCatalogue(
  glossaryI18nHiJson as Record<string, unknown>,
  'i18n/hi/glossary.json',
);
/**
 * The library's text in Hindi: each disease card's five sentences and its fact, the cell cards,
 * the "why it works this way" essays, and the organ and class notes, keyed by table and row as
 * tools/i18n/review_sheet.py keys them. The English stays in the tables (DZINFO, FACT, CELL_CARDS,
 * WHY, ORGANS, FAMILIES); i18n-hi.test.ts requires a Hindi for every row of each.
 */
export const LIBRARY_I18N_HI: Record<string, string> = buildUiCatalogue(
  libraryI18nHiJson as Record<string, unknown>,
  'i18n/hi/library.json',
);
