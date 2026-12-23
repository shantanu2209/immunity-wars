/**
 * B3 — building and mutating game state.
 *
 * The hard requirement here is not just "the same values" but **the same property insertion
 * order and the same Math.random draw order**. Level 1 of the equivalence contract hashes the
 * whole state including key order, and level 2 compares draw counts action by action.
 *
 * newGame is where that bites hardest. Its state object literal evaluates
 *
 *     rare: { armed: Math.random() < 0.5, ... }     <- draws FIRST
 *     ...
 *     deck: shuffle(DECK_MASTER.filter(...))        <- draws SECOND
 *
 * so simply declaring `deck` before `rare` — which reads more naturally — would shift every
 * subsequent die roll in the game. The field order below is legacy's, deliberately, and it is
 * not to be tidied.
 */

import {
  BAD_POOL,
  DECK_MASTER,
  DECK_MORE,
  DIFF,
  EVENTS,
  FAM_KEYS,
  FLAGS,
  GOOD_POOL,
  GRACE_CLEAR,
  INV_HP,
  LYMPH_GROUP,
  LYMPH_NODES,
  LYMPH_STEP,
  MALARIA_LIVER_TURNS,
  MOTHER,
  ACQUIRED,
  CONDITIONS,
  ORGANS,
  RESIDENT_NAME,
  ROUTES,
  ROUTE_KEYS,
  TROPISM,
  TROPISM_REAL,
  WORM_DAMAGE_EVERY,
} from '@immunity-wars/content';
import { knobs } from './knobs.js';
import { branchLen, d6, organsFor, shuffle, uid } from './primitives.js';
import {
  barrierBroken,
  capFam,
  floraHome,
  lodgesInNode,
  surfaceOrgans,
  wormAllowed,
  conditionFurtherIn,
} from './queries.js';
import type {
  Fx,
  GameState,
  Invader,
  LogEntry,
  LymphNode,
  Outbreak,
  RareState,
  Stats,
  Suppress,
} from './state.js';
import type { Card, Difficulty, InvaderType, OrganKey, RouteKey } from './types.js';

export interface NewGameConfig {
  difficulty?: string;
  flags?: Partial<GameState['flags']>;
  multiplayer?: boolean;
  players?: string[];
  captain?: string | null;
  owner?: Record<string, string>;
  /**
   * THE GAME'S FIRST TURNS, WRITTEN (queue Q13, ruled by Shantanu on 2 October 2026 for the guided
   * game; docs/DEVIATIONS.md #13): the diseases that arrive on turn 1, on turn 2, and so on, by
   * name. On a written turn the draw places exactly these and rolls nothing. Absent, a game is
   * dealt as it always was.
   */
  written?: readonly (readonly string[])[];
  /**
   * WHAT IS ALREADY IN THE BODY (queue Q19, for scenarios; docs/DEVIATIONS.md #19): invaders placed
   * before turn 1, each by its card's name, made as the draw makes it, on its own route. `step`, for
   * anything but a worm, is how far along its route it stands, from 1 (by the bloodstream) to the
   * route's length (where it came in). A worm is placed as a draw places it and takes no step.
   * Absent, a game begins with an empty body, as it always did.
   */
  placed?: readonly { readonly dz: string; readonly step?: number }[];
  /**
   * AN OUTBREAK (queue Q48, for scenarios; docs/DEVIATIONS.md #48): its diseases' chances of
   * arriving turn by turn, the chance of an ordinary draw, the turns on which a disease is named or
   * stops arriving, and the last turn infections arrive (in place of the difficulty's). An outbreak
   * has no crisis events and no Pathogen X, and its diseases are dealt by nothing else. Absent, a
   * game is dealt as it always was.
   */
  outbreak?: {
    readonly arrivals: readonly {
      readonly dz: string;
      readonly chance: readonly number[];
      /** New to this body (queue Q49): its antibodies need the matching clone found first. */
      readonly novel?: boolean;
      /** No vaccine against it exists (queue Q49): vaccinating against it is refused. */
      readonly noVaccine?: boolean;
      /** On top of the turn's other infections (queue Q50), once a turn, by its own roll. */
      readonly onTop?: boolean;
      /** Where it arrives (queue Q50): a step of an organ's branch, in place of its way in. */
      readonly at?: { readonly organ: string; readonly step: number };
      /** Already inside the body's cells when it arrives (queue Q50): it arrives hidden. */
      readonly insideCells?: boolean;
    }[];
    readonly background: number;
    readonly events: readonly {
      readonly turn: number;
      readonly kind: 'reveal' | 'stop';
      readonly dz: string;
    }[];
    readonly lastTurn?: number;
    /**
     * WHAT THE PLAYER MAY DO ABOUT IT (queue Q50; docs/DEVIATIONS.md #50): name the germ from its
     * suspects, send samples to the lab, protect the hospital, trace contacts. Absent, an outbreak
     * plays as queue Q48 has it.
     */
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
  };
  /**
   * WHAT THE GAME IS MADE OF (queue Q20; docs/DEVIATIONS.md #20): the diseases that may be dealt
   * and the organs in play, by name, as the packs a mode plays give them. A disease or an organ not
   * named is left out; the order of what is left is the tables' own, so a pool that names
   * everything deals exactly the game no pool deals. Absent, a game holds everything, as it always
   * did. A pool that leaves no organ or nothing to deal is refused.
   */
  pool?: {
    readonly diseases: readonly string[];
    readonly organs: readonly string[];
    /** The mechanics a pack adds beyond today's game (queue Q26: lymphNodes). */
    readonly mechanics?: readonly string[];
  };
}

function makeOutbreak(g: GameState, o: NonNullable<NewGameConfig['outbreak']>): Outbreak {
  const dzs = o.arrivals.map((a) => a.dz);
  const isChance = (n: number): boolean => Number.isFinite(n) && n >= 0 && n <= 1;
  for (const a of o.arrivals) {
    const c = cardNamed(a.dz);
    if (!c || c.novel) throw new Error(`newGame: no card can break out as "${a.dz}"`);
    if (!a.chance.every(isChance)) throw new Error(`newGame: "${a.dz}" has a chance that is none`);
  }
  if (new Set(dzs).size !== dzs.length)
    throw new Error('newGame: an outbreak names a disease twice');
  if (!isChance(o.background)) throw new Error('newGame: the background chance is none');
  const turns = Math.max(0, ...o.arrivals.map((a) => a.chance.length));
  for (let t = 0; t < turns; t += 1) {
    const sum = o.arrivals.reduce((n, a) => n + (a.chance[t] ?? 0), 0);
    if (sum > 1 + 1e-9)
      throw new Error(`newGame: the chances on turn ${String(t + 1)} add up past 1`);
  }
  for (const e of o.events) {
    if (!dzs.includes(e.dz)) throw new Error(`newGame: no outbreak disease is named "${e.dz}"`);
    if (!Number.isInteger(e.turn) || e.turn < 1)
      throw new Error(`newGame: an outbreak event falls on no turn`);
  }
  if (o.lastTurn !== undefined) {
    if (!Number.isInteger(o.lastTurn) || o.lastTurn < 1)
      throw new Error('newGame: an outbreak ends on no turn');
    g.maxTurn = o.lastTurn;
  }
  for (const a of o.arrivals) {
    if (a.at === undefined) continue;
    const organ = a.at.organ as OrganKey;
    if (!g.organList.includes(organ))
      throw new Error(`newGame: "${a.dz}" arrives at an organ not in play`);
    if (!Number.isInteger(a.at.step) || a.at.step < 1 || a.at.step > branchLen(organ))
      throw new Error(`newGame: "${a.dz}" cannot arrive at step ${String(a.at.step)}`);
  }
  const r = o.response;
  if (r) {
    if (!dzs.includes(r.dz)) throw new Error(`newGame: no outbreak disease is named "${r.dz}"`);
    if (!r.suspects.includes(r.answer) || new Set(r.suspects).size !== r.suspects.length)
      throw new Error('newGame: the suspects do not hold the answer once');
    if (!Number.isInteger(r.nameBy) || r.nameBy < 1)
      throw new Error('newGame: an outbreak is named on no turn');
    const costs = [r.cost.guess, r.cost.lab, r.cost.protect, r.cost.trace];
    if (!costs.every((n) => Number.isInteger(n) && n >= 0))
      throw new Error('newGame: a response costs what is not a number of Action Points');
    if (!isChance(r.protectTimes)) throw new Error('newGame: protecting multiplies by no chance');
    if (!Number.isInteger(r.traceAfter) || r.traceAfter < 0)
      throw new Error('newGame: tracing stops it after no number of turns');
  }
  g.deck = g.deck.filter((c) => !dzs.includes(c.dz));
  return {
    arrivals: o.arrivals.map((a) => ({
      dz: a.dz,
      chance: a.chance.slice(),
      ...(a.novel ? { novel: true as const } : {}),
      ...(a.noVaccine ? { noVaccine: true as const } : {}),
      ...(a.onTop ? { onTop: true as const } : {}),
      ...(a.at ? { at: { organ: a.at.organ as OrganKey, step: a.at.step } } : {}),
      ...(a.insideCells ? { insideCells: true as const } : {}),
    })),
    background: o.background,
    events: o.events.map((e) => ({ turn: e.turn, kind: e.kind, dz: e.dz })),
    ...(r
      ? {
          response: {
            dz: r.dz,
            answer: r.answer,
            suspects: r.suspects.slice(),
            nameBy: r.nameBy,
            cost: { ...r.cost },
            protectTimes: r.protectTimes,
            traceAfter: r.traceAfter,
            ruledOut: [],
            named: false,
          },
        }
      : {}),
  };
}

/** Most recent first, capped at 60. */
export function pushLog(g: GameState, msg: string, kind?: string): void {
  g.log.unshift({ t: g.turn, msg, kind: kind || '' } as LogEntry);
  if (g.log.length > 60) g.log.pop();
}

/**
 * AN ORGAN WHOSE DAMAGE HURTS ANOTHER (queue Q46, Shantanu, 22 December 2026; docs/DEVIATIONS.md
 * #46). Muscle that breaks down releases myoglobin, which clogs and harms the kidneys. Each time the
 * Muscles lose a point, a die is rolled, and on `on` or less the organ they name loses one too, where
 * it is in play. No organ in today's game names one, so nothing here rolls in it.
 */
export function alsoHurts(g: GameState, o: OrganKey): void {
  const a = ORGANS[o].alsoHurts;
  if (!a || !g.organList.includes(a.organ)) return;
  if (d6() > a.on) return;
  const org = g.organs[a.organ];
  if (!org) return;
  org.hp = Math.max(0, org.hp - 1);
  org.clear = 0;
  g.stats.organHits += 1;
  pushLog(
    g,
    `The damaged ${ORGANS[o].name} also hurt the <b>${ORGANS[a.organ].name}</b>: integrity ${org.hp}/${org.max}.`,
    'bad',
  );
  if (org.hp === 0 && !org.failed) {
    org.failed = true;
    g.stats.failures.push(a.organ);
  }
}

/* ------------------------------------------------------------------ *
 * crisis events
 * ------------------------------------------------------------------ */

/**
 * Place three crisis events at roughly the quarter, half and three-quarter marks.
 *
 * Draw order matters: BAD_POOL is shuffled first (5 draws), then GOOD_POOL (2), then the
 * combined three-element pick (2). That is the order the array literal evaluates in.
 */
export function scheduleEvents(g: GameState): void {
  const T = g.maxTurn;
  const raw = [Math.round(T * 0.25), Math.round(T * 0.5), Math.round(T * 0.75)];
  const slots: number[] = [];
  raw.forEach((r) => {
    let t = Math.max(2, Math.min(T - 1, r));
    while (slots.includes(t)) t += 1;
    slots.push(t);
  });
  const picks = shuffle([
    ...shuffle(BAD_POOL.slice()).slice(0, 2),
    ...shuffle(GOOD_POOL.slice()).slice(0, 1),
  ]);
  slots.forEach((t, i) => {
    const pick = picks[i];
    if (pick !== undefined) g.events[t] = pick;
  });
}

/** Fire this turn's event, and warn about next turn's if it is a bad one. */
export function fireTurnStart(g: GameState): void {
  g.banner = null;
  g.warning = null;
  if (!g.flags.crisisEvents) return;
  const here = g.events[g.turn];
  if (here) applyEvent(g, here);
  const nx = g.events[g.turn + 1];
  const def = nx ? EVENTS[nx] : undefined;
  if (nx && def && def.bad) g.warning = { key: nx, name: def.name, text: def.tell };
}

export function applyEvent(g: GameState, key: string): void {
  const e = EVENTS[key];
  if (!e) return;
  g.banner = { key, name: e.name, bad: e.bad, why: e.why };
  switch (key) {
    case 'immunosuppression':
      g.fx.noProduce = true;
      break;
    case 'neutropenia':
      g.suppress.neutrophil = 2;
      Object.assign(g.cells.neutrophil ?? {}, { zone: 'hub', lane: null, organ: null, step: 0 });
      break;
    case 'lymphopenia':
      g.suppress.tcell = 2;
      Object.assign(g.cells.tcell ?? {}, { zone: 'hub', lane: null, organ: null, step: 0 });
      break;
    case 'antibodyShortage':
      g.fx.capTurns = 3;
      [...FAM_KEYS, 'X'].forEach((f) => {
        if ((g.ab[f] ?? 0) > 2) g.ab[f] = 2;
      });
      break;
    case 'fatigue':
      g.fx.apMod = (g.fx.apMod || 0) - 1;
      break;
    case 'coInfection': {
      if (!g.deck.length) g.deck = shuffle(g.discard.splice(0));
      let c = g.deck.pop();
      if (c) g.discard.push(c);
      // The co-infection cannot smuggle in an extra worm.
      c = respectWormCap(g, c) as typeof c;
      if (!c) {
        pushLog(g, 'A co-infection threatened, but nothing new took hold.', '');
        break;
      }
      const iv = makeInvader(g, c as unknown as Card);
      g.invaders.push(iv);
      g.everInfected = true;
      g.seen[c.dz] = true;
      if (iv.type === 'worm') noteWorm(g);
      if ((c as unknown as Card).novel) {
        g.novelSeen = true;
        iv.novel = true;
      }
      pushLog(
        g,
        `Co-infection: an extra <b>${c.dz}</b> broke in${iv.zone === 'branch' && iv.organ ? ` and is burrowing into the ${ORGANS[iv.organ].name}` : ''}.`,
        'bad',
      );
      break;
    }
    case 'surge':
      g.fx.apMod = (g.fx.apMod || 0) + 2;
      break;
    case 'passiveAntibodies':
      // A booster tops up every class.
      FAM_KEYS.forEach((f) => {
        g.ab[f] = capFam(g, f);
      });
      break;
    case 'fever':
      g.fx.skipMarch = true;
      g.fx.apMod = (g.fx.apMod || 0) - 1;
      break;
    default:
      break;
  }
  pushLog(g, `<b>${e.bad ? '⚠ ' : '✚ '}${e.name}</b> — ${e.why}`, e.bad ? 'bad' : 'good');
}

/* ------------------------------------------------------------------ *
 * invaders
 * ------------------------------------------------------------------ */

/**
 * Where a disease goes in this game. QUEUE Q22 (Shantanu, 17 December 2026; docs/DEVIATIONS.md
 * #22): a card on a stand-in organ goes to its real organs when every one of them is in play, and
 * to its stand-in otherwise. Every real row names an organ only a pack brings, so a game of today's
 * board always reads TROPISM, as before.
 */
export function tropismOf(g: GameState, dz: string): readonly OrganKey[] | 'any' | undefined {
  return realOrgans(g, dz) ?? TROPISM[dz];
}

/** A disease's real organs, when every one of them is in play (queue Q22); otherwise none. */
export function realOrgans(g: GameState, dz: string): readonly OrganKey[] | undefined {
  const real = TROPISM_REAL[dz];
  if (real && real.every((o) => g.organList.includes(o))) return real;
  return undefined;
}

/** Pick an organ at the hub, honouring tropism and which organs are in play. */
export function rollOrgan(g: GameState, iv: Invader): OrganKey {
  if (iv.forced && g.organs[iv.forced]) return iv.forced;
  // From the mother (queue Q30): a newborn's germ goes where it goes in a newborn.
  const declared = (iv.mother && MOTHER.cards[iv.disease]?.organs) || tropismOf(g, iv.disease);
  let list: OrganKey[];
  if (declared === 'any' || !declared) {
    // Pathogen X is declared 'any', a generalist ON PURPOSE (queue Q3, ruled by Kartik; FINDINGS
    // #13): a novel pathogen, and nobody should know where it will go. A disease with no entry falls
    // through here the same way, as in the original.
    list = g.organList.slice();
  } else {
    list = declared.filter((o) => g.organList.includes(o));
  }
  if (!list.length) list = g.organList.slice(); // its true target is not in play at this difficulty
  // Hepatic portal vein: anything from the gut drains through the liver first.
  if (iv.lane === 'gut' && list.includes('liver')) return 'liver';
  return list[Math.floor(Math.random() * list.length)] as OrganKey;
}

export function noteWorm(g: GameState): void {
  g.wormsSpawned = (g.wormsSpawned || 0) + 1;
  g.wormsThisTurn = (g.wormsThisTurn || 0) + 1;
}

/**
 * If this card is a worm we are not allowed to spawn, swap it for the next non-worm card.
 *
 * Returns the card actually used, or null when no non-worm card exists anywhere — in which case
 * NOTHING spawns. The cap is never broken, and infection pressure is preserved by substitution
 * rather than by dropping the slot.
 */
export function respectWormCap(g: GameState, c: Card | undefined): Card | null {
  if (!c || c.type !== 'worm' || wormAllowed(g)) return c ?? null;
  let i = g.deck.findIndex((x) => x.type !== 'worm');
  if (i >= 0) {
    const alt = g.deck.splice(i, 1)[0];
    if (alt) g.discard.push(alt);
    return (alt ?? null) as Card | null;
  }
  // Deck exhausted of non-worms: reshuffle the discard and look once more.
  if (g.discard.length) {
    g.deck = shuffle(g.discard.splice(0));
    i = g.deck.findIndex((x) => x.type !== 'worm');
    if (i >= 0) {
      const alt = g.deck.splice(i, 1)[0];
      if (alt) g.discard.push(alt);
      return (alt ?? null) as Card | null;
    }
  }
  return null;
}

/**
 * Build an invader from a card and place it.
 *
 * Worms burrow toward their organ by difficulty — on Hard they arrive already lodged AT the
 * organ. Everything else enters at its route. Shared by the infection draw and the Force tool
 * so a forced worm behaves exactly like a real one.
 *
 * FIELD ORDER IS LEGACY'S. `zone` and `step` are assigned afterwards and so land at the end;
 * `organ` is already present from the literal and keeps its position.
 */
export function makeInvader(g: GameState, c: Card, mother?: 'placenta' | 'birth'): Invader {
  const iv = {
    id: uid(g),
    type: c.type,
    lane: c.lane,
    organ: null as OrganKey | null,
    tagged: false,
    disease: c.dz,
    hp: INV_HP[c.type] || 1,
    maxhp: INV_HP[c.type] || 1,
    // QUEUE Q18 (docs/DEVIATIONS.md #18): a card marked bloodStage, transfusion malaria, arrives
    // already inside red cells. It never has a liver stage, so it never hides there or relapses.
    stage: c.type === 'malaria' ? (c.bloodStage ? 'blood' : 'sporozoite') : null,
    age: 0,
    embed: 0,
    killsHelper: !!c.killsHelper,
    hidesInMac: !!c.hidesInMac,
    blocksLymph: !!c.blocksLymph,
    amnesia: !!c.amnesia,
    drain: c.drain || 0,
    variant: !!c.variant,
    // A card's real organs, where they are in play, overrule the organ it is forced to (queue Q24):
    // Amoebiasis is sent to the liver on today's board, and to the gut and the liver with the Gut.
    forced: realOrgans(g, c.dz) ? null : c.forced || null,
    novel: !!c.novel,
  } as unknown as Invader;

  // FROM MOTHER TO BABY (queue Q30, Shantanu, 18 December 2026; docs/DEVIATIONS.md #30): a newborn
  // catches it from its mother, by no way in of its own. Across the placenta it is in the blood
  // before birth. During birth it comes by Contact: onto the Eyes or the Skin where it goes there
  // and they are in play, into the lymph node of Contact where it settles in one, and otherwise onto
  // the Contact route. Where it goes is where it goes in a newborn, so no forced organ holds it.
  if (mother) {
    iv.mother = mother;
    iv.forced = null;
    if (mother === 'placenta') {
      iv.lane = 'blood';
      iv.zone = 'hub';
      iv.step = 0;
      return iv;
    }
    iv.lane = 'contact';
    const declared = MOTHER.cards[c.dz]?.organs ?? tropismOf(g, c.dz);
    const surface = Array.isArray(declared)
      ? surfaceOrgans(g, 'contact').find((o) => declared.includes(o))
      : undefined;
    if (surface) {
      iv.zone = 'branch';
      iv.organ = surface;
      iv.step = branchLen(surface);
    } else if (lodgesInNode(g, c.dz, 'contact')) {
      iv.zone = 'route';
      iv.step = LYMPH_STEP;
      iv.inNode = true;
      pushLog(
        g,
        `<b>${c.dz}</b> settled in the lymph node of the ${ROUTES.contact.name} route, which swells.`,
        'bad',
      );
    } else {
      iv.zone = 'route';
      iv.step = ROUTES.contact.len;
    }
    return iv;
  }

  // A CARD THAT SETTLES IN A LYMPH NODE (queue Q26): where the nodes are places, the plague
  // bacterium, the glandular fever and HIV viruses and the filarial worm are carried to the node of
  // their way in and stay there, while it has room. A full or wrecked node turns them away, and they
  // go on as they always did.
  if (lodgesInNode(g, c.dz, c.lane)) {
    iv.zone = 'route';
    iv.step = LYMPH_STEP;
    iv.inNode = true;
    pushLog(
      g,
      `<b>${c.dz}</b> settled in the lymph node of the ${ROUTES[c.lane].name} route, which swells.`,
      'bad',
    );
    return iv;
  }

  if (c.type === 'worm') {
    const targ = rollOrgan(g, iv);
    const L = branchLen(targ);
    const step =
      g.difficulty === 'hard' ? 0 : g.difficulty === 'normal' ? Math.max(1, Math.floor(L / 2)) : L;
    iv.zone = 'branch';
    iv.organ = targ;
    iv.step = step;
    if (step === 0) {
      iv.lodged = true;
      iv.wormClock = WORM_DAMAGE_EVERY;
    }
  } else if (floraHome(g, c.dz)) {
    // THE BODY'S OWN FLORA (queue Q27, Shantanu, 18 December 2026): a germ that lives harmlessly
    // on the body comes through no door. It gets out of its home, where it was never an invader:
    // to an organ a germ lives on that it heads for, onto that organ's branch, as the Skin's germs
    // land; anywhere else, into the blood. No broken barrier moves it, since it crossed none.
    iv.flora = floraHome(g, c.dz) as OrganKey | 'mouth';
    const declared: readonly OrganKey[] | 'any' | undefined = iv.forced
      ? [iv.forced as OrganKey]
      : tropismOf(g, c.dz);
    const surface = Array.isArray(declared)
      ? declared.find(
          (o: OrganKey) => g.organList.includes(o) && (ORGANS[o].fedBy ?? []).length > 0,
        )
      : undefined;
    if (surface) {
      iv.zone = 'branch';
      iv.organ = surface;
      iv.step = branchLen(surface);
    } else {
      iv.zone = 'hub';
      iv.step = 0;
    }
  } else {
    // AN ORGAN FED STRAIGHT FROM ITS WAY IN (queue Q21, Shantanu, 17 December 2026): a germ that
    // comes in by Contact or a Wound for the Skin lands on the Skin's branch and never passes
    // through the blood. Decided here, with no die, from what the card declares.
    const declared = iv.forced ? [iv.forced] : tropismOf(g, c.dz);
    const surface = Array.isArray(declared)
      ? surfaceOrgans(g, c.lane).find((o) => declared.includes(o))
      : undefined;
    if (surface) {
      iv.zone = 'branch';
      iv.organ = surface;
      iv.step = branchLen(surface);
    } else {
      iv.zone = 'route';
      iv.step = ROUTES[c.lane].len;
    }
    // A BROKEN BARRIER (queue Q21): while the organ that guards this way in is damaged, the germ
    // starts one step further in. Never closer than one step from where it is going.
    // Diabetes (queue Q31) breaks the skin's defence in the same way, all game.
    if (barrierBroken(g, c.lane) || conditionFurtherIn(g, c.lane))
      iv.step = Math.max(1, iv.step - 1);
  }
  return iv;
}

/* ------------------------------------------------------------------ *
 * the Force tool (testing)
 * ------------------------------------------------------------------ */

/**
 * NOTE: neither forceInject function calls noteWorm(), so a forced worm never increments
 * wormsSpawned and stays invisible to the cap accounting for the rest of the game. That is
 * legacy behaviour, reproduced deliberately — docs/FINDINGS.md #16.
 */
export function forceInjectType(g: GameState, type: string): Invader {
  const card =
    g.deck
      .slice()
      .reverse()
      .find((c) => c.type === type) ??
    DECK_MASTER.find((c) => c.type === type) ??
    ({ dz: type, type: type as InvaderType, lane: 'bite' as RouteKey } as Card);
  const iv = makeInvader(g, card as Card);
  g.invaders.push(iv);
  g.everInfected = true;
  g.seen[(card as Card).dz] = true;
  if ((card as Card).novel) {
    g.novelSeen = true;
    iv.novel = true;
  }
  pushLog(g, `🧪 Forced <b>${(card as Card).dz}</b> into play (testing).`, 'big');
  return iv;
}

export function forceInjectCard(g: GameState, dz: string): Invader | null {
  const card = (g.deck || []).find((c) => c.dz === dz) ?? cardNamed(dz);
  if (!card) return null;
  const iv = makeInvader(g, card as Card);
  g.invaders.push(iv);
  g.everInfected = true;
  g.seen[(card as Card).dz] = true;
  if ((card as Card).novel) {
    g.novelSeen = true;
    iv.novel = true;
  }
  pushLog(g, `🧪 Forced <b>${dz}</b> into play (testing).`, 'big');
  return iv;
}

/**
 * THE CARD OF A NAME (queue Q23): today's deck first, then the cards a pack brings beyond it. A name
 * in today's deck is found exactly where it always was, so a game that never holds a card from
 * beyond it finds every card it ever did.
 */
export function cardNamed(dz: string): Card | undefined {
  return DECK_MASTER.find((c) => c.dz === dz) ?? DECK_MORE.find((c) => c.dz === dz);
}

/* ------------------------------------------------------------------ *
 * newGame
 * ------------------------------------------------------------------ */

export function newGame(cfg: NewGameConfig): GameState {
  const diff: Difficulty = (
    DIFF[cfg.difficulty as Difficulty] ? cfg.difficulty : 'normal'
  ) as Difficulty;
  // THE POOL (queue Q20): only the organs and diseases the game is made of. Filtered, never
  // reordered, so a pool that names everything shuffles exactly as a game with no pool.
  const pool = cfg.pool;
  // An organ beyond the difficulty's set (queue Q21: Skin, which no board draws yet) is in a game
  // only when its pool names it, after the set, in the table's order.
  const base = organsFor(diff, knobs.organOverride);
  const organList = pool
    ? [...base, ...(Object.keys(ORGANS) as OrganKey[]).filter((o) => !base.includes(o))].filter(
        (o) => pool.organs.includes(o),
      )
    : base;
  // THE CARDS (queue Q23): a pool may name cards a pack brings beyond today's deck, after it, in the
  // table's order. A game handed no pool deals today's deck, as it always did.
  const cards = pool ? [...DECK_MASTER, ...DECK_MORE] : DECK_MASTER;
  if (pool && (!organList.length || !cards.some((c) => !c.novel && pool.diseases.includes(c.dz)))) {
    throw new Error('newGame: the pool leaves no organ or nothing to deal');
  }
  const organs: GameState['organs'] = {};
  organList.forEach((o) => {
    organs[o] = {
      key: o,
      hp: ORGANS[o].integrity,
      max: ORGANS[o].integrity,
      clear: 0,
      failed: false,
    };
  });

  // FIELD ORDER IS LOAD-BEARING — see the file header. Do not reorder to read better.
  const g = {
    phase: 'infection',
    turn: 1,
    difficulty: diff,
    apMax: knobs.apOverride || DIFF[diff].ap,
    ap: knobs.apOverride || DIFF[diff].ap,
    maxTurn: DIFF[diff].turns,
    flags: Object.assign({}, FLAGS, cfg.flags || {}),
    organList,
    organs,
    cells: {
      macrophage: { zone: 'hub', lane: null, organ: null, step: 0, freeEngulf: true },
      neutrophil: { zone: 'hub', lane: null, organ: null, step: 0, alive: true, regenAt: null },
      bcell: { zone: 'hub', lane: null, organ: null, step: 0 },
      tcell: { zone: 'hub', lane: null, organ: null, step: 0 },
      helper: { zone: 'hub', lane: null, organ: null, step: 0, usedThisTurn: false },
      nk: { zone: 'hub', lane: null, organ: null, step: 0 },
      // the anti-parasite specialist
      eosinophil: { zone: 'hub', lane: null, organ: null, step: 0, alive: true, regenAt: null },
    },
    events: {},
    banner: null,
    warning: null,
    fx: { capTurns: 0, noProduce: false, apMod: 0, skipMarch: false } as Fx,
    wormsSpawned: 0,
    wormsThisTurn: 0,
    suppress: { neutrophil: 0, tcell: 0 } as Suppress,
    undo: [],
    residents: {}, // one per organ: patrols ITS OWN branch, never leaves
    presentations: 0, // antigens shown to the adaptive system
    complement: 0, // blood proteins: auto-opsonise a bacterium in the bloodstream each turn
    antivenom: diff === 'training' ? 2 : diff === 'normal' ? 1 : 0,
    avOrder: 0,
    // TIER B — antibodies are SPECIFIC. One pool per antigen class.
    ab: { ENV: 0, NAK: 0, EXB: 0, ICB: 0, TOX: 0, EUK: 0, X: 0 },
    made: { ENV: 0, NAK: 0, EXB: 0, ICB: 0, TOX: 0, EUK: 0, X: 0 },
    memory: {},
    vaccine: {},
    seen: {},
    clone: 0,
    cloneFound: false,
    novelSeen: false,
    // FIRST Math.random draw of the game. Moving this field moves every later roll.
    rare: {
      armed: Math.random() < 0.5,
      fired: null,
      seen: {},
      malariaLiver: false,
      killedThisTurn: 0,
    } as RareState,

    antibodies: 0,
    invaders: [],
    // SECOND draw, and the next 95: the novel pathogen is injected, never drawn.
    deck: shuffle(
      cards
        // A card that comes only from the mother (queue Q30) is never dealt.
        .filter(
          (c) => !c.novel && !MOTHER.cards[c.dz]?.only && (!pool || pool.diseases.includes(c.dz)),
        )
        .map((c) => ({
          ...c,
        })),
    ),
    discard: [],
    drawn: null,
    log: [],
    won: false,
    lost: null,
    idCounter: 0,
    stats: {
      killedTrunk: 0,
      killedBranch: 0,
      organHits: 0,
      failures: [],
      arrivals: { virus: 0, hidden: 0, bacteriaTagged: 0, bacteriaUntagged: 0 },
      residentAte: 0,
      gotThrough: { virus: 0, hidden: 0, bacteriaTagged: 0, bacteriaUntagged: 0 },
    } as Stats,
    // MULTIPLAYER (server) fields — inert in single-device play.
    multiplayer: !!cfg.multiplayer,
    players: cfg.players || [],
    captain: cfg.captain || null,
    owner: cfg.owner || {},
    apBudget: {},
    apPool: 0,
  } as unknown as GameState;

  organList.forEach((o) => {
    g.residents[o] = { organ: o, step: 0, ate: false }; // step 0 = at the organ itself
  });

  // THE LYMPH NODES AS PLACES (queue Q26, Shantanu, 17 December 2026; docs/DEVIATIONS.md #26): in a
  // game whose pool brings them, the lymph crossing of every way in that has one is a node, with its
  // own health and its own macrophage. A game handed no such pool has none, as it always had.
  if (pool && pool.mechanics && pool.mechanics.includes('lymphNodes')) {
    const nodes: Record<string, LymphNode> = {};
    ROUTE_KEYS.forEach((l) => {
      if (LYMPH_GROUP[l] && ROUTES[l].len >= LYMPH_STEP) {
        nodes[l] = {
          hp: LYMPH_NODES.integrity,
          max: LYMPH_NODES.integrity,
          clear: 0,
          clock: LYMPH_NODES.damageEvery,
          ate: false,
        };
      }
    });
    g.nodes = nodes;
  }

  // THE BODY'S OWN FLORA (queue Q27, Shantanu, 18 December 2026; docs/DEVIATIONS.md #27): only in a
  // game whose pool brings it. A game handed no such pool has no such field, as it always had.
  if (pool && pool.mechanics && pool.mechanics.includes('ownFlora')) g.flora = true;

  // CARRIERS (queue Q44, Shantanu, 19 December 2026; docs/DEVIATIONS.md #44): the same.
  if (pool && pool.mechanics && pool.mechanics.includes('vectors')) g.vectors = true;

  // AN OUTBREAK (queue Q48). Refused here, loudly, as Q13 and Q19 refuse: a name no card carries,
  // a chance that is not one, a turn whose chances add up past 1, an event for a disease the
  // outbreak does not bring. Its diseases leave the deck, so they arrive by the outbreak alone.
  if (cfg.outbreak) g.outbreak = makeOutbreak(g, cfg.outbreak);

  if (g.flags.crisisEvents && !g.outbreak) {
    scheduleEvents(g);
    fireTurnStart(g);
  }

  // THE NOVEL PATHOGEN — guaranteed on Hard, likely on Normal, uncommon in Training.
  if (g.flags.tierB && !g.outbreak) {
    const chance = diff === 'hard' ? 1.0 : diff === 'normal' ? 0.6 : 0.2;
    if (Math.random() < chance) {
      g.novelTurn = 2 + Math.floor(Math.random() * Math.max(1, Math.floor(g.maxTurn * 0.5)));
    }
  }

  // THE FIRST TURNS, WRITTEN (queue Q13). The field exists only in a game that was handed them, so
  // every other game's state is what it always was, key for key. A name no card carries is refused
  // here, loudly: a lesson that silently dropped an arrival would point a newcomer at nothing.
  if (cfg.written) {
    g.written = cfg.written.map((turn) =>
      turn.map((dz) => {
        if (!cardNamed(dz)) {
          throw new Error(`newGame: no card is named "${dz}"`);
        }
        return dz;
      }),
    );
  }

  // WHAT IS ALREADY IN THE BODY (queue Q19). Placed as the draw places a card, with the same marks
  // the draw leaves (met, and the body infected), and no line in the log: a scenario says what it
  // begins with in its own words. The deck is not touched. Refused here, loudly, as Q13 refuses: a
  // name no card carries, Pathogen X, a step off the route, and a step given to a worm.
  if (cfg.placed) {
    for (const p of cfg.placed) {
      const c = cardNamed(p.dz);
      if (!c || c.novel) throw new Error(`newGame: no card can be placed as "${p.dz}"`);
      const iv = makeInvader(g, c);
      if (p.step !== undefined) {
        if (
          c.type === 'worm' ||
          !Number.isInteger(p.step) ||
          p.step < 1 ||
          p.step > ROUTES[c.lane].len
        )
          throw new Error(`newGame: "${p.dz}" cannot stand at step ${String(p.step)}`);
        iv.step = p.step;
      }
      g.invaders.push(iv);
      g.everInfected = true;
      g.seen[c.dz] = true;
    }
  }

  pushLog(
    g,
    `Game start · ${DIFF[diff].ap} AP · ${organList.length} organs. New infections arrive until turn ${g.maxTurn}; then clear the body of every pathogen to win (by turn ${g.maxTurn + GRACE_CLEAR} or the body is lost).`,
    'big',
  );

  // FROM MOTHER TO BABY (queue Q30, Shantanu, 18 December 2026; docs/DEVIATIONS.md #30): only in
  // a game whose pool brings the mechanic newborn. The baby carries its mother's antibodies, so
  // every store starts full, as the Passive antibodies crisis fills it. And her cards arrive on the
  // first turns, one a turn, written as the lesson's arrivals are, so the deck is not touched; a
  // game handed turns of its own keeps them. Every other game draws nothing more here.
  // THE WEAKENED BODY (queue Q31, Shantanu, 18 December 2026; docs/DEVIATIONS.md #31): only in a
  // game whose pool brings the mechanic weakened. The body starts with one long-term condition, or
  // up to CONDITIONS.most, drawn at random and kept all game. Each weakens a real part of the
  // immune system, read where that part is (`conditionHas` and its kin), and deals its own
  // opportunists a second time: the deck is shuffled again with them in it. A condition that
  // damages an organ damages it now, for good.
  // ACQUIRED CONDITIONS (queue Q39; docs/DEVIATIONS.md #39): only in a game whose pool brings the
  // mechanic acquired. What is in play can weaken the body for good: uncontrolled HIV, measles, a
  // Spleen that fails. Each condition it may pick up keeps the opportunists it would deal, narrowed
  // to the game's pool, so they can be dealt when it does.
  if (pool && pool.mechanics && pool.mechanics.includes('acquired')) {
    const deals: Record<string, string[]> = {};
    for (const k of [ACQUIRED.hiv, ACQUIRED.spleen]) {
      deals[k] = (CONDITIONS.list[k]?.opportunists ?? []).filter((dz) =>
        pool.diseases.includes(dz),
      );
    }
    g.acquired = { hivTurns: 0, deals };
  }
  if (pool && pool.mechanics && pool.mechanics.includes('weakened')) {
    const ids = Object.keys(CONDITIONS.list);
    const n = 1 + Math.floor(Math.random() * Math.min(CONDITIONS.most, ids.length));
    g.conditions = shuffle(ids).slice(0, n);
    const extra: Card[] = [];
    for (const k of g.conditions) {
      const c = CONDITIONS.list[k];
      if (!c) continue;
      g.apMax = Math.max(1, g.apMax - (c.apLess ?? 0));
      g.ap = Math.max(1, g.ap - (c.apLess ?? 0));
      const o = c.chronic ? g.organs[c.chronic] : undefined;
      if (o) {
        o.hp = Math.max(1, o.max - 1);
        o.chronic = true;
      }
      for (const dz of c.opportunists) {
        const card = cards.find((x) => x.dz === dz);
        if (card && pool.diseases.includes(dz)) extra.push({ ...card });
      }
      pushLog(g, `A weakened body: <b>${c.name}</b>. ${c.tell}`, 'bad');
    }
    if (extra.length) g.deck = shuffle(g.deck.concat(extra));
  }
  if (pool && pool.mechanics && pool.mechanics.includes('newborn')) {
    g.newborn = true;
    FAM_KEYS.forEach((f) => {
      g.ab[f] = capFam(g, f);
    });
    pushLog(
      g,
      `A newborn: the baby carries its mother's antibodies, so every store is full.`,
      'good',
    );
    if (!cfg.written) {
      const hers = Object.keys(MOTHER.cards).filter((dz) => pool.diseases.includes(dz));
      const picked = shuffle(hers).slice(0, MOTHER.turns);
      if (picked.length) {
        g.written = picked.map((dz) => [dz]);
        g.mother = picked.length;
      }
    }
  }
  return g;
}

export { LYMPH_STEP, MALARIA_LIVER_TURNS, RESIDENT_NAME };
