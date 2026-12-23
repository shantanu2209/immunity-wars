/**
 * The shapes of the content itself — organs, routes, cards, families, events, difficulty.
 *
 * TASK C1. These moved here from packages/engine/src/types.ts, because a set of organs is
 * content, not a rule. The engine re-exports them so its own public type surface is unchanged.
 *
 * The cut line: a type describing WHAT EXISTS IN THE WORLD lives here. A type describing WHAT
 * IS HAPPENING IN A GAME — GameState, Invader, Cell, Organ, Zone — stays in the engine. So
 * `FamilyKey` (the six antigen classes are content) is here, while `AbPoolKey`
 * (`FamilyKey | 'X'`, the pools a game tracks) stays in the engine: the novel-antigen pool is a
 * mechanic, not a class of pathogen.
 *
 * Kept boring on purpose (CLAUDE.md: "no clever generics"). Every union is closed against the
 * legacy tables, and tests/equivalence/src/data.test.ts proves the tables still cover exactly
 * these keys — so adding a disease or an organ without updating the types is a compile error
 * rather than a runtime surprise.
 */

export type OrganKey =
  | 'heart'
  | 'lungs'
  | 'liver'
  | 'marrow'
  | 'brain'
  | 'spleen'
  | 'kidneys'
  | 'skin'
  | 'gut'
  | 'tract'
  | 'eyes'
  | 'bones'
  | 'mouth'
  | 'ears'
  | 'muscles'
  | 'throat';

/**
 * "vital" = the body dies if it fails. "defence" = damaging it weakens the immune system. "sense"
 * (queue Q28, the Eyes) = damaging it costs what you can see; it is no barrier. "structure" (queue
 * Q29, bones and joints) = it holds the body up; damaging it costs the immune system nothing.
 */
export type OrganKind = 'vital' | 'defence' | 'sense' | 'structure';

export interface OrganDef {
  readonly name: string;
  readonly kind: OrganKind;
  readonly integrity: number;
  readonly branch: number;
  readonly effect: string;
  readonly bio: string;
  /** The ways in that feed it straight, with no passage through the blood (queue Q21). */
  readonly fedBy?: readonly RouteKey[];
  /** Clear turns to recover a point of integrity (queue Q29). Absent: the rule's own, 2. */
  readonly healAfter?: number;
  /** Losing it never ends the game (queue Q43, the Ears). */
  readonly nonFatal?: true;
  /** An uncoated bacterium settled in it moves on to `organ` after `after` spreads (queue Q43). */
  readonly spreadsTo?: { readonly organ: OrganKey; readonly after: number };
  /** Each point it loses may cost `organ` one too, on `on` or less (queue Q46, the Muscles). */
  readonly alsoHurts?: { readonly organ: OrganKey; readonly on: number };
}

export type RouteKey = 'nose' | 'gut' | 'contact' | 'wound' | 'bite' | 'blood';

export interface RouteDef {
  readonly name: string;
  readonly len: number;
}

export type Difficulty = 'training' | 'normal' | 'hard';

export interface DifficultyDef {
  readonly ap: number;
  readonly turns: number;
  readonly spawn: string;
}

export type CellKey =
  'macrophage' | 'neutrophil' | 'bcell' | 'tcell' | 'helper' | 'nk' | 'eosinophil';

/**
 * How an invader behaves mechanically. Distinct from its antigen class (FamilyKey), which is
 * what antibodies are specific to — a fungus and a worm are both EUK but play very differently.
 */
export type InvaderType =
  'virus' | 'hidden' | 'bacteria' | 'toxin' | 'venom' | 'fungus' | 'worm' | 'malaria' | 'parasite';

/** The six antigen classes antibodies are specific to. */
export type FamilyKey = 'ENV' | 'NAK' | 'EXB' | 'ICB' | 'TOX' | 'EUK';

export interface FamilyDef {
  readonly name: string;
  readonly short: string;
  readonly col: string;
  readonly bio: string;
}

/**
 * A card in the infection deck. Everything past `lane` is an optional special behaviour.
 *
 * EVERY OPTIONAL FLAG IS `?:`, AND MUST STAY THAT WAY. When these become Zod schemas in C2,
 * `.optional()` is required and `.default(false)` is banned. A default would MATERIALISE the
 * key — `novel: false` on every card that does not carry it — which is precisely the failure
 * mode of docs/FINDINGS.md #13: the novel pathogen quietly becomes an ordinary EXB bacterium
 * and the clonal-selection lesson stops being taught. The C0 probe measured that all 97 cards
 * survive a JSON round trip with exactly their own key set; a default is what would break it.
 */
export interface Card {
  readonly dz: string;
  readonly type: InvaderType;
  readonly lane: RouteKey;
  readonly amnesia?: boolean;
  readonly hidesInMac?: boolean;
  readonly variant?: boolean;
  readonly blocksLymph?: boolean;
  readonly forced?: OrganKey;
  readonly drain?: number;
  readonly killsHelper?: boolean;
  readonly needsHepB?: boolean;
  readonly novel?: boolean;
  /** Queue Q18: a malaria card that arrives already inside red cells, with no liver stage. */
  readonly bloodStage?: boolean;
}

export interface EventDef {
  readonly bad?: boolean;
  readonly name: string;
  readonly why: string;
  /** What the player is warned about a turn ahead. Good events have no tell. */
  readonly tell?: string;
}

export interface RareDef {
  readonly name: string;
  readonly why: string;
}

/**
 * Feature toggles merged into every game.
 *
 * These are CONFIGURATION rather than content, and sit here because legacy publishes FLAGS as a
 * table and the port is contracted to reproduce it. Seven entries are never read by the engine
 * — see docs/FINDINGS.md #8 — and are kept because they are part of the state shape viewState()
 * exposes. Pruning them is Phase 2 work, once a UI exists that would read them.
 */
/* ================================================================== *
 * TASK C3 — board geometry, regions, disease text, labels
 *
 * Extracted from tools/legacy/v2_ui.html. These describe how the board is DRAWN and how
 * diseases and cells are LABELLED — presentation content, not rules. The engine does not
 * import any of it; Phase 2's SVG board and card sheets do.
 * ================================================================== */

export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * The planning screen's anatomical frame (P2.5 item 12): the size of the space `ANATOMY_POS` is
 * authored in. It names no picture; the outline is drawn in code, in this space.
 */
export interface FrameDef {
  readonly w: number;
  readonly h: number;
}

/** The whole body's figure (`docs/LOOK_PLAN.md` §84): the organs beyond the board's seven. */
export interface AnatomyFull {
  readonly SIZE: number;
  readonly POS: Partial<Record<OrganKey, Point>>;
  readonly ALL_OVER: Partial<Record<OrganKey, Point>>;
  readonly LABEL: Point;
  readonly VIEW: { readonly x0: number; readonly w: number };
}

/**
 * THE GUIDED GAME'S LESSON (`guide/lesson.json`; `docs/LOOK_PLAN.md` §19). One step is one action
 * the player is led to, named the way a person would say it: a disease by its name, a place by
 * its route or its organ. Whoever plays it turns a name into the game's own id for that invader.
 */
export type LessonStep = LessonStepDo & {
  /**
   * What the card talks about, shown undimmed while it is up (16 October 2026): a disease by its
   * name, or one of your cells by its key. A step that acts on a disease shows it without this.
   */
  readonly show?: readonly string[];
};

type LessonStepDo =
  | {
      readonly id: string;
      readonly do: 'produce';
      readonly family: FamilyKey;
      readonly for: string;
    }
  | {
      readonly id: string;
      readonly do: 'coat' | 'neutralise' | 'engulf' | 'snipe' | 'nk' | 'antivenom' | 'memory';
      readonly disease: string;
    }
  | {
      readonly id: string;
      readonly do: 'move';
      readonly cell: CellKey;
      readonly route?: RouteKey;
      readonly organ?: OrganKey;
      readonly step: number;
    }
  | { readonly id: string; readonly do: 'recall'; readonly cell: CellKey }
  | { readonly id: string; readonly do: 'net' }
  /**
   * Said, not done: it asks the engine for nothing. `cell` is what it points at, if anything; or
   * `points: 'ap'`, the Action Points at the top of the screen.
   */
  | { readonly id: string; readonly do: 'tell'; readonly cell?: CellKey; readonly points?: 'ap' }
  | {
      readonly id: string;
      readonly do: 'strike';
      readonly cell: 'macrophage' | 'eosinophil';
      readonly disease: string;
    }
  | { readonly id: string; readonly do: 'resMove'; readonly organ: OrganKey; readonly step: number }
  | {
      readonly id: string;
      readonly do: 'resEngulf';
      readonly organ: OrganKey;
      readonly disease: string;
    }
  | { readonly id: string; readonly do: 'resRecall'; readonly organ: OrganKey };

export interface LessonTurn {
  /** The diseases that arrive this turn, by name: what the engine is handed as `written`. */
  readonly arrive: readonly string[];
  readonly steps: readonly LessonStep[];
  /** What the turn's End turn card talks about, shown as a step's `show` is. */
  readonly endShow?: readonly string[];
}

export interface Lesson {
  /** The dice: the seed that makes the engine's random numbers fall the lesson's way. */
  readonly seed: number;
  readonly difficulty: Difficulty;
  /** The crisis the lesson is written round, and its turn. */
  readonly crisis: { readonly turn: number; readonly event: string };
  readonly turns: readonly LessonTurn[];
  /**
   * THE CHAPTERS (5 October 2026, `docs/LOOK_PLAN.md` §28, step 3): the same lesson in short parts,
   * each ending with a choice to go on or stop, and each one a player can come back to. A chapter
   * begins at the step it names in `from`; the first begins at the beginning and names none.
   */
  readonly chapters: readonly LessonChapter[];
}

export interface LessonChapter {
  /** What its sentences are found by: `guide.chapter.<id>.*` in the catalogue. */
  readonly id: string;
  /** The id of the step it begins at; absent for the first. */
  readonly from?: string;
  /** What the card that says what the chapter is about talks about, shown as a step's is. */
  readonly show?: readonly string[];
}

/**
 * A cell card's fields (P2.5 item 12, block c) — every one optional; the card renders nothing
 * for a missing field. Kartik's science.
 */
export interface CellCard {
  readonly role?: string;
  readonly home?: string;
  readonly bestAgainst?: string;
  readonly deficiency?: string;
  readonly fact?: string;
}

/** The seven zoom targets: six entry lanes plus the core. Not the same set as OrganKey. */
export type RegionKey = 'nose' | 'gut' | 'contact' | 'wound' | 'bite' | 'blood' | 'core';

export interface Region {
  readonly cx: number;
  readonly cy: number;
  readonly scale: number;
}

export interface RegionBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** d=discovered · c=causes · w=found · p=prevent · r=treat */
export interface DiseaseInfo {
  readonly d: string;
  readonly c: string;
  readonly w: string;
  readonly p: string;
  readonly r: string;
}

/**
 * The card's stat block: four 1–5 ratings and a rarity label.
 *
 * A fixed-length tuple rather than an array, because the positions are meaningful and a
 * five-element array of mixed types is exactly the shape that rots into guesswork.
 */
export type DiseaseStats = readonly [
  contagious: number,
  severity: number,
  spread: number,
  persistence: number,
  rarity: 'Common' | 'Rare' | 'Legendary',
];

/** One of the rulebook's "why it works this way" boxes: Kartik's text, and the How to play
 *  section it belongs to. The title is a UI catalogue label keyed by `key`. */
export interface WhyEntry {
  readonly key: string;
  readonly help: 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7' | 's8' | 's9' | 's10';
  readonly text: string;
}

/** A disease record that is not a deck card: the parent it arises from, the invader type the
 *  engine gives it, and how it arises. Every one has a parent (queue Q15, 2 October 2026). */
export interface DerivedEntry {
  readonly from: string;
  readonly type: InvaderType;
  readonly via: 'toxin' | 'stage' | 'rare';
  readonly rare?: string;
}

/** n=name · r=role blurb · g=glyph */
export interface CellLabel {
  readonly n: string;
  readonly r: string;
  readonly g: string;
}

/** n=name · c=CSS colour variable · g=glyph */
export interface InvaderLabel {
  readonly n: string;
  readonly c: string;
  readonly g: string;
}

export interface Flags {
  readonly organs: boolean;
  readonly residents: boolean;
  readonly residentMove: boolean;
  readonly primeResident: boolean;
  readonly lymph: boolean;
  readonly crisisEvents: boolean;
  readonly heartOrgan: boolean;
  readonly dendritic: boolean;
  readonly helperT: boolean;
  readonly nkCell: boolean;
  readonly complement: boolean;
  readonly toxins: boolean;
  readonly fungus: boolean;
  readonly worms: boolean;
  readonly malaria: boolean;
  readonly eosinophil: boolean;
  readonly rareEvents: boolean;
  readonly specials: boolean;
  readonly tierB: boolean;
}

/**
 * A PACK (docs/LOOK_PLAN.md section 52): a share of everything the game holds. Every disease,
 * cell, organ, way in, antigen class, crisis, rare event, medicine and mechanic is in exactly one.
 */
export interface PackDef {
  readonly id: string;
  readonly access: 'free' | 'locked';
  readonly rules: string;
  readonly needs: readonly string[];
  readonly brings: {
    readonly diseases: readonly string[];
    readonly cells: readonly string[];
    readonly organs: readonly string[];
    readonly routes: readonly string[];
    readonly classes: readonly string[];
    readonly events: readonly string[];
    readonly rareEvents: readonly string[];
    readonly medicines: readonly string[];
    readonly mechanics: readonly string[];
  };
}

/** A MODE: a way to play, and the packs it plays. */
export interface ModeDef {
  readonly id: string;
  readonly kind: 'standard' | 'lesson' | 'scenario';
  readonly packs: readonly string[];
  readonly players: readonly ('alone' | 'together')[];
  readonly choose: boolean;
  /** The difficulty the mode is played on, where it is played on one only (queue Q31). */
  readonly difficulty?: 'training' | 'normal' | 'hard';
}

/** One star of a scenario: what the player must have done when the game ends. */
export type ScenarioStar = (
  | { readonly kind: 'won' }
  | { readonly kind: 'wonBy'; readonly turn: number }
  | { readonly kind: 'organsWhole'; readonly atLeast: number }
  | { readonly kind: 'organNeverHurt'; readonly organ: string }
  /** The outbreak's chain cut by the end of this turn (queue Q50), won or lost. */
  | { readonly kind: 'stoppedBy'; readonly turn: number }
  /** The outbreak's germ named by the end of this turn (queue Q50), won or lost. */
  | { readonly kind: 'namedBy'; readonly turn: number }
  /** The hospital protected (queue Q50), won or lost. */
  | { readonly kind: 'protected' }
  /** The patient saved and the chain cut by the end of this turn, in one game (queue Q50). */
  | { readonly kind: 'savedBoth'; readonly turn: number }
) & {
  /** The patient's star, the town's, or the one for both (queue Q50). None is the patient's. */
  readonly group?: 'patient' | 'town' | 'both';
};

/** A badge (queue Q50): earned once on the device and kept there, for something done for the town. */
export type ScenarioBadge =
  | { readonly kind: 'namedFromClues'; readonly id: string }
  | { readonly kind: 'stoppedBy'; readonly id: string; readonly turn: number }
  | { readonly kind: 'savedBoth'; readonly id: string; readonly turn: number };

/** AN OUTBREAK a scenario plays (queue Q48): see `NewGameConfig.outbreak` in the engine. */
export interface ScenarioOutbreak {
  readonly arrivals: readonly {
    readonly dz: string;
    readonly chance: readonly number[];
    /** New to this body (queue Q49): its antibodies need the matching clone found first. */
    readonly novel?: boolean;
    /** No vaccine against it exists (queue Q49): vaccinating against it is refused. */
    readonly noVaccine?: boolean;
    /** On top of the turn's ordinary infections (queue Q50). */
    readonly onTop?: true;
    /** Where it arrives: this organ's branch, at this step (queue Q50). */
    readonly at?: { readonly organ: string; readonly step: number };
    /** Already inside the body's cells when it arrives (queue Q50). */
    readonly insideCells?: true;
  }[];
  readonly background: number;
  readonly events: readonly {
    readonly turn: number;
    readonly kind: 'reveal' | 'stop';
    readonly dz: string;
  }[];
  readonly lastTurn?: number;
  /** What the player may do about the outbreak itself (queue Q50). */
  readonly response?: {
    readonly dz: string;
    readonly answer: string;
    readonly suspects: readonly string[];
    readonly nameBy: number;
    readonly cost: {
      readonly guess: number;
      readonly lab: number;
      readonly protect: number;
      readonly trace: number;
    };
    readonly protectTimes: number;
    readonly traceAfter: number;
  };
}

/** A SCENARIO: a set start (queue Q19), set arrivals (queue Q13), its dice, and its stars. */
export interface ScenarioDef {
  readonly id: string;
  readonly mode: string;
  readonly difficulty: 'training' | 'normal' | 'hard';
  readonly seed: number;
  readonly placed: readonly { readonly dz: string; readonly step?: number }[];
  readonly written: readonly (readonly string[])[];
  readonly stars: readonly ScenarioStar[];
  /** Badges it may earn (queue Q50), kept on the device. */
  readonly badges?: readonly ScenarioBadge[];
  /** The outbreak it plays (queue Q48), where it is one. */
  readonly outbreak?: ScenarioOutbreak;
  /** Offered to choose, on the builds that offer scenarios. Absent, it is not. */
  readonly offered?: boolean;
  /** Where its real figures come from: each a citation as published, and where to read it. */
  readonly sources?: readonly { readonly cite: string; readonly url: string }[];
}
