/**
 * Game state shapes.
 *
 * These describe the state legacy actually builds, field for field. Construction is B3's job;
 * B2 only needs to read it.
 *
 * Two deliberate looseness decisions, both forced by legacy behaviour rather than convenience:
 *
 *   1. Fields that legacy adds LATER (lodged, inMac, compensated, …) are optional. Legacy adds
 *      them by assignment partway through a game, so a state without them is a real state.
 *   2. Fields the existing legacy test suites omit are optional too. Three of those suites, and
 *      the server's capture tool, build invaders by hand as
 *      `{id, zone, organ, step, type, disease}` with no tagged/hp/age. The engine tolerates
 *      that today, so the port must as well. See docs/TASK_B_PLAN.md §2.
 *
 * Types are erased at runtime, so neither choice changes behaviour — but getting them wrong
 * would make the port's own call sites lie about what can be absent, which is exactly what
 * B7 has to reason about honestly.
 */

import type {
  AbPoolKey,
  CellKey,
  Difficulty,
  Flags,
  InvaderType,
  OrganKey,
  RouteKey,
} from './types.js';

export type Zone = 'route' | 'hub' | 'branch';

/** Malaria is the one pathogen with a staged lifecycle. */
export type MalariaStage = 'sporozoite' | 'liver' | 'blood';

export type Phase = 'infection' | 'allocation' | 'command' | 'spread';

/**
 * Anything on the board that is not yours.
 *
 * `step` counts DOWN toward the hub on a route, and DOWN toward the organ on a branch, so
 * step 0 on a branch means "at the organ itself".
 */
export interface Invader {
  id: string;
  type: InvaderType;
  lane?: RouteKey | null;
  organ?: OrganKey | null;
  tagged?: boolean;
  disease: string;
  hp?: number;
  maxhp?: number;
  stage?: MalariaStage | null;
  age?: number;
  embed?: number;
  killsHelper?: boolean;
  hidesInMac?: boolean;
  blocksLymph?: boolean;
  amnesia?: boolean;
  drain?: number;
  variant?: boolean;
  forced?: OrganKey | null;
  novel?: boolean;
  zone: Zone;
  step: number;

  /** A worm that has settled into tissue. It stops marching and does chronic damage instead. */
  lodged?: boolean;
  /** Settled in the lymph node of its way in (queue Q26), where it stays until it is killed or the node is wrecked. */
  inNode?: boolean;
  /** Settled in an organ that spreads on (queue Q43): turns left, uncoated, before it moves on. */
  settled?: number;
  /** A louse or flea settled on the Skin (queue Q44): turns left before it passes on a germ. */
  vectorClock?: number;
  /** The body's own flora (queue Q27): where it lived harmlessly before it got out of place. */
  flora?: OrganKey | 'mouth';
  /** Passed on by a louse or flea (queue Q44): the carrier's card, so a screen can say so (§84). */
  carrier?: string;
  /**
   * From the mother (queue Q30): how a newborn caught it, across the placenta before birth or
   * during birth. Where it goes is where it goes in a newborn.
   */
  mother?: 'placenta' | 'birth';
  /**
   * Arrived while the Eyes were damaged (queue Q28): what it is cannot be seen until one of your
   * cells stands where it is. The screens hide its name while this is set.
   */
  unseen?: true;
  /**
   * Arrived in an outbreak before anyone had named it (queue Q48): unseen for the same reason as
   * any, but because nobody yet knows what it is, not because the Eyes are damaged. Goes with
   * `unseen`.
   */
  unknown?: true;
  wormClock?: number;
  /** Kala-azar living inside a resident macrophage. */
  inMac?: boolean;
  /** Dengue antibody-dependent enhancement: your own antibodies are helping it in. */
  ade?: boolean;
  /** Set at draw time when this disease is already in memory. */
  remembered?: boolean;
  /** A toxin-making bacterium has already released its toxin. */
  emitted?: boolean;
  /** Entering the bloodstream ends movement for the turn; it rolls for an organ later. */
  justEnteredHub?: boolean;
}

/** One of your seven cells. B-Cell is stationary; the rest move. */
export interface Cell {
  zone: Zone;
  lane: RouteKey | null;
  organ: OrganKey | null;
  step: number;
  /** Monocyte: the first engulf each turn is free. */
  freeEngulf?: boolean;
  /** Neutrophil and Eosinophil are spent after their big move and regenerate. */
  alive?: boolean;
  regenAt?: number | null;
  spentAt?: number | null;
  usedThisTurn?: boolean;
}

/** A tissue-resident macrophage. It never leaves its own organ branch. */
export interface Resident {
  organ: OrganKey;
  step: number;
  ate: boolean;
  /** Kala-azar has moved in. The resident cannot eat until the parasite is killed. */
  infectedBy?: string | null;
}

export interface Organ {
  key: OrganKey;
  hp: number;
  max: number;
  clear: number;
  failed: boolean;
  /** Hard only: integrity never regrows, but the functional penalty can lift. */
  compensated?: boolean;
  /**
   * A long-term condition (queue Q31) has damaged it for the whole game: it never recovers and
   * never compensates.
   */
  chronic?: true;
}

export interface Fx {
  capTurns: number;
  noProduce: boolean;
  apMod: number;
  skipMarch: boolean;
}

export interface Suppress {
  neutrophil: number;
  tcell: number;
}

export interface RareState {
  armed: boolean;
  fired: string | null;
  seen: Record<string, boolean>;
  malariaLiver: boolean;
  killedThisTurn: number;
}

/**
 * Counters. Deliberately Record<string, number> rather than a closed shape.
 *
 * `arrivals` and `gotThrough` are initialised with four keys but indexed by raw invader type,
 * so `arrivals.worm` and friends are created as NaN on first use. That is docs/FINDINGS.md #3,
 * it is reproduced on purpose, and a closed type here would have quietly hidden it.
 */
export interface Stats {
  killedTrunk: number;
  killedBranch: number;
  organHits: number;
  failures: OrganKey[];
  arrivals: Record<string, number>;
  residentAte: number;
  gotThrough: Record<string, number>;
}

export interface LossRecord {
  organ: OrganKey | null;
  turn: number;
  disease: string | null;
  reason?: string;
}

export interface LogEntry {
  t: number;
  msg: string;
  kind: string;
}

export interface Banner {
  key: string;
  name: string;
  bad?: boolean;
  why: string;
}

export interface Warning {
  key: string;
  name: string;
  text?: string;
}

export interface RareBanner {
  key: string;
  name: string;
  why: string;
  firedTurn: number;
}

/**
 * A lymph node as a place (queue Q26): its health, the turns it has held nothing, the turns until
 * what lives in it wears it down again, and whether its own macrophage has eaten this turn.
 */
export interface LymphNode {
  hp: number;
  max: number;
  clear: number;
  clock: number;
  ate: boolean;
}

/** A snapshot pushed before each undoable action. */
export interface UndoSnapshot {
  inv: Invader[];
  cells: Record<string, Cell>;
  residents: Record<string, Resident>;
  ap: number;
  antibodies: number;
  ab: Record<string, number>;
  made: Record<string, number>;
  memory: Record<string, boolean>;
  vaccine: Record<string, number>;
  clone: number;
  cloneFound: boolean;
  presentations: number;
  organs: Record<string, Organ>;
  log: LogEntry[];
  /**
   * Each player's Action Points, in a game played together only (DEVIATIONS #8, ruled 27 September
   * 2026). Legacy's snapshot has no such field, so an undo put a piece back and kept its point spent.
   */
  apBudget?: Record<string, number>;
}

/** An outbreak a scenario plays (queue Q48). */
export interface Outbreak {
  /** Each disease of the outbreak, and its chance of filling a slot on turn 1, turn 2, and so on. */
  arrivals: {
    dz: string;
    chance: number[];
    novel?: true;
    noVaccine?: true;
    /** Arrives on top of the turn's other infections (queue Q50), once a turn, by its own roll. */
    onTop?: true;
    /** Where it arrives (queue Q50): a step of an organ's branch, in place of its way in. */
    at?: { organ: OrganKey; step: number };
    /** Already inside the body's cells when it arrives (queue Q50): it arrives hidden. */
    insideCells?: true;
  }[];
  /** The chance that a slot no outbreak disease fills is an ordinary draw; otherwise it is quiet. */
  background: number;
  /** On its turn, as the draw begins: the disease is named (`reveal`), or arrives no more (`stop`). */
  events: { turn: number; kind: 'reveal' | 'stop'; dz: string }[];
  /** What the player may do about it (queue Q50), and what has been done. */
  response?: OutbreakResponse;
}

/**
 * THE PLAYER'S RESPONSE TO AN OUTBREAK (queue Q50): naming the germ from its suspects, sending
 * samples to the lab, protecting the hospital and tracing contacts. `dz` is the disease it is about
 * and `answer` the suspect that is it; the rest is what has been done.
 */
export interface OutbreakResponse {
  dz: string;
  answer: string;
  suspects: string[];
  /** The turn it is named on by itself, at that turn's draw, if nothing named it first. */
  nameBy: number;
  cost: { guess: number; lab: number; protect: number; trace: number };
  /** What protecting the hospital multiplies its chance of arriving by. */
  protectTimes: number;
  /** How many turns after tracing begins it stops arriving. */
  traceAfter: number;
  ruledOut: string[];
  named: boolean;
  /** The turn it was named on, and how: a right guess, the lab's answer, or in time by itself. */
  namedTurn?: number;
  namedHow?: 'guess' | 'lab' | 'time';
  guessedTurn?: number;
  labTurn?: number;
  protected?: true;
  traceStop?: number;
  /** The arrivals the measures took away, as an expected count (the chances they removed). */
  prevented?: number;
}

export interface GameState {
  phase: Phase;
  turn: number;
  difficulty: Difficulty;
  apMax: number;
  ap: number;
  maxTurn: number;
  flags: Flags;
  organList: readonly OrganKey[];
  organs: Record<string, Organ>;
  cells: Record<string, Cell>;
  events: Record<number, string>;
  banner: Banner | null;
  warning: Warning | null;
  fx: Fx;
  wormsSpawned: number;
  wormsThisTurn: number;
  suppress: Suppress;
  undo: UndoSnapshot[];
  residents: Record<string, Resident>;
  /**
   * THE LYMPH NODES AS PLACES (queue Q26): one per way in with a lymph crossing, keyed by the way
   * in. Only in a game whose pool brings the mechanic lymphNodes; absent in every other game.
   */
  nodes?: Record<string, LymphNode>;
  /**
   * THE BODY'S OWN FLORA (queue Q27): true only in a game whose pool brings the mechanic ownFlora;
   * absent in every other game.
   */
  flora?: true;
  /**
   * CARRIERS (queue Q44): true only in a game whose pool brings the mechanic vectors; absent in
   * every other game.
   */
  vectors?: true;
  /**
   * FROM MOTHER TO BABY (queue Q30): true only in a game whose pool brings the mechanic newborn;
   * absent in every other game. The body is a newborn's.
   */
  newborn?: true;
  /** Queue Q30: how many of the game's first turns are written with the mother's cards. */
  mother?: number;
  /**
   * AN OUTBREAK (queue Q48, for scenarios; docs/DEVIATIONS.md #48): only in a game handed one. How
   * likely each of its diseases is to arrive on each turn, how likely a slot is an ordinary draw,
   * and what happens on set turns: the disease is identified, or it no longer arrives.
   */
  outbreak?: Outbreak;
  /** Queue Q49: the turn the clone search last went a step, in an outbreak of a germ new to the body. */
  cloneTurn?: number;
  /**
   * THE WEAKENED BODY (queue Q31): the long-term conditions the body started with, by their keys in
   * the content's CONDITIONS. Only in a game whose pool brings the mechanic weakened.
   */
  conditions?: string[];
  /**
   * ACQUIRED CONDITIONS (queue Q39): only in a game whose pool brings the mechanic acquired. How
   * many spreads in a row uncontrolled HIV has been out of its way in, and the opportunists each
   * condition the body may pick up would deal, already narrowed to the game's pool.
   */
  acquired?: { hivTurns: number; deals: Record<string, string[]> };
  presentations: number;
  complement: number;
  antivenom: number;
  avOrder: number;
  ab: Record<string, number>;
  made: Record<string, number>;
  memory: Record<string, boolean>;
  vaccine: Record<string, number>;
  /**
   * Every disease the body has met, the pool a reinfection is drawn from. `true` once it was seen;
   * `false` while it has come only unseen, with the Eyes damaged (queue Q28), so it cannot yet be
   * vaccinated against.
   */
  seen: Record<string, boolean>;
  clone: number;
  cloneFound: boolean;
  novelSeen: boolean;
  rare: RareState;
  antibodies: number;
  invaders: Invader[];
  deck: { dz: string; type: InvaderType; lane: RouteKey }[];
  discard: { dz: string; type: InvaderType; lane: RouteKey }[];
  drawn: unknown;
  log: LogEntry[];
  won: boolean;
  lost: LossRecord | null;
  /** The last invader id handed out (queue Q5): the game's own, so a save carries it. */
  idCounter: number;
  stats: Stats;
  multiplayer: boolean;
  players: string[];
  captain: string | null;
  owner: Record<string, string>;
  apBudget: Record<string, number>;
  apPool: number;

  /* Added during play rather than at construction. */
  /** Set the first time anything infects the body. The win check requires it. */
  everInfected?: boolean;
  novelTurn?: number;
  /**
   * The arrivals written for the game's first turns (queue Q13): present only in a game that was
   * handed them, and removed by the draw that places the last of them.
   */
  written?: string[][];
  drawnList?: unknown[];
  rareBanner?: RareBanner | null;
  lastRoll?: { cell: string; face: number; hit: boolean };
  /** Whose AP budget the current action draws from (multiplayer). */
  _actingPid?: string | null;
}

/**
 * An action as handed to applyAction.
 *
 * The index signature is honest rather than lazy: legacy reads a different set of fields per
 * action kind and validates none of them up front, so a typed union here would describe a
 * stricter engine than the one being ported.
 */
export interface Action {
  action: string;
  [key: string]: unknown;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
  frames?: unknown[];
}

/** A destination returned by moveDestinations. */
export interface MoveDestination {
  zone: Zone;
  lane?: RouteKey;
  organ?: OrganKey;
  step?: number;
  /** Marks a destination reached through the lymphatic crossing. */
  lymph?: boolean;
}

/** Anything with a board position: a cell, an invader, a bare coordinate. */
export interface Placed {
  zone: Zone;
  lane?: RouteKey | null;
  organ?: OrganKey | null;
  step?: number;
}

/** One line of the production-rate explanation the UI shows on demand. */
export interface ProductionEffect {
  label: string;
  delta: number;
  kind: 'boost' | 'penalty';
}

export interface ProductionBreakdown {
  net: number;
  base: number;
  effects: ProductionEffect[];
  capRate: number;
  capped: boolean;
  blocked: string | null;
  storage: { have: number; cap: number; baseCap: number; capReasons: string[] };
  boosted: boolean;
  reduced: boolean;
}

/**
 * One term of the Action Point total (P2.5, 6 September 2026: "show the effect where the
 * number appears, and let the player drill into the number"). The terms sum to `total`, and
 * `total` is exactly `apFor(g)` — asserted over the state corpus, so the explanation cannot
 * drift from the number it explains. `base` is the difficulty's budget; `drain` one invader
 * sapping energy (Giardia); `organ` a damaged Lungs or Heart; `event` this turn's crisis
 * modifier; `floor` the lift back to 1 when the rest would go below it.
 */
export interface ApTerm {
  kind: 'base' | 'drain' | 'organ' | 'event' | 'floor';
  delta: number;
  organ?: OrganKey;
  disease?: string;
}

export interface ApBreakdown {
  total: number;
  terms: ApTerm[];
}

/**
 * Why a spent cell is back WHEN it is back. `readyTurn` is the turn it acts again, or null
 * when it will not (the Neutrophil while the marrow is damaged); `wait` the turns the wait
 * takes; `helped` when a primed Helper T-Cell in the blood shortens it (Th17, the Neutrophil
 * only); `marrowBroken` when the marrow is stopping it.
 */
export interface RegenBreakdown {
  readyTurn: number | null;
  wait: number;
  helped: boolean;
  marrowBroken: boolean;
}

export type { AbPoolKey, CellKey, OrganKey, RouteKey };
