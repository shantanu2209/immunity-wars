/**
 * B2 — the pure query layer.
 *
 * Every function here is `(state) => value` with no mutation. That is what makes this stage
 * cheap to prove: the checkpoint harvests thousands of real states from legacy games and calls
 * every query on both engines, with no action sequencing needed and no turn engine in
 * existence yet.
 *
 * Transcribed from tools/legacy/v2_engine.js. Where legacy is surprising, the comment says so
 * rather than the code quietly improving it.
 */

import {
  AB_CAP_FAM,
  AB_CAP_FAM_BY_DIFF,
  AFFINITY_AT,
  ACQUIRED,
  CONDITIONS,
  ANTIBODY_CAP,
  ANTIBODY_RATE,
  EOSINOPHIL_REGEN,
  FAM_KEYS,
  FAST_DISEASE,
  FLORA,
  INV_SPEED,
  LYMPH_NODES,
  LYMPH_STEP,
  NEUTROPHIL_REGEN,
  NEUTROPHIL_REGEN_HELPED,
  NK_RANGE,
  NOT_ALIVE,
  ORGANS,
  PRESENT_TIER_BY_DIFF,
  RATE_CAP_BY_DIFF,
  ROUTE_KEYS,
  ROUTES,
  SNIPE_RANGE,
  SNIPE_RANGE_BY_DIFF,
  SPAWN_TABLE,
  SPEED,
  WORM_MAX_PER_GAME,
  WORM_MAX_PER_TURN,
} from '@immunity-wars/content';
import { knobs } from './knobs.js';
import { branchLen, d6, famOf, lymphPartners } from './primitives.js';
import type {
  AbPoolKey,
  ApBreakdown,
  ApTerm,
  GameState,
  Invader,
  MoveDestination,
  Placed,
  ProductionBreakdown,
  ProductionEffect,
  RegenBreakdown,
} from './state.js';
import type { CellKey, OrganKey, RouteKey } from './types.js';

/* ------------------------------------------------------------------ *
 * position
 * ------------------------------------------------------------------ */

export function samePlace(a: Placed, b: Placed): boolean {
  if (a.zone !== b.zone) return false;
  if (a.zone === 'hub') return true;
  if (a.zone === 'route') return a.lane === b.lane && a.step === b.step;
  return a.organ === b.organ && a.step === b.step;
}

export function invadersWith(g: GameState, pos: Placed): Invader[] {
  return g.invaders.filter((iv) => samePlace(iv, pos));
}

/** With HUB_SAFE on, the bloodstream is a sanctuary and only tissue can be fought in. */
export function attackable(iv: Invader): boolean {
  return !(knobs.hubSafe && iv.zone === 'hub');
}

/** How many marches until this invader reaches an organ. Used for AI and threat sorting. */
export function distToOrgan(g: GameState, iv: Invader): number {
  if (iv.zone === 'branch') return iv.step;
  const worst = Math.min(...g.organList.map(branchLen));
  if (iv.zone === 'hub') return 1 + worst;
  return iv.step + 1 + worst;
}

/** Crude distance between two places, for bot pathing. Everything routes via the hub. */
export function placeDist(a: Placed, b: Placed): number {
  const toHub = (p: Placed): number => (p.zone === 'hub' ? 0 : (p.step ?? 0));
  if (a.zone === b.zone) {
    if (a.zone === 'hub') return 0;
    if (a.zone === 'route' && a.lane === b.lane) return Math.abs((a.step ?? 0) - (b.step ?? 0));
    if (a.zone === 'branch' && a.organ === b.organ) return Math.abs((a.step ?? 0) - (b.step ?? 0));
  }
  return toHub(a) + toHub(b);
}

/* ------------------------------------------------------------------ *
 * organ damage and its knock-on effects
 * ------------------------------------------------------------------ */

/**
 * Is this organ's functional penalty currently in force?
 *
 * On Hard, lost integrity is permanent but the PENALTY lifts once the tissue compensates — so
 * a compensated organ reads as undamaged here while still showing reduced hp.
 */
export function damaged(g: GameState, o: OrganKey): boolean {
  const x = g.organs[o];
  if (!(x && x.hp < x.max)) return false;
  if (g.difficulty === 'hard' && x.compensated) return false;
  return true;
}

export function marrowBroken(g: GameState): boolean {
  return !!(g.organs.marrow && damaged(g, 'marrow'));
}

export function kidneyLeak(g: GameState): boolean {
  return !!(g.organs.kidneys && damaged(g, 'kidneys'));
}

/**
 * THE ORGANS FED STRAIGHT FROM A WAY IN (queue Q21; Shantanu, 17 December 2026): Skin, from Contact
 * and a Wound. A germ that comes in that way and targets one of them lands on it and never passes
 * through the blood. None is in a game that does not play one.
 */
export function surfaceOrgans(g: GameState, lane: RouteKey): OrganKey[] {
  return g.organList.filter((o) => (ORGANS[o].fedBy ?? []).includes(lane));
}

/**
 * A BARRIER IS BROKEN (queue Q21): an organ fed straight from this way in is damaged. Broken skin
 * lets germs in faster and deeper. With no way in named, any such organ.
 */
export function barrierBroken(g: GameState, lane?: RouteKey): boolean {
  // The Eyes (queue Q28) and bones and joints (queue Q29) are fed straight from their ways in, and
  // are no barrier: damaged, they cost what you can see or how fast they heal, not how far a germ
  // gets in. Only an organ of the kind "defence" is a barrier.
  return g.organList.some(
    (o) =>
      ORGANS[o].kind === 'defence' &&
      (lane ? (ORGANS[o].fedBy ?? []).includes(lane) : !!ORGANS[o].fedBy) &&
      damaged(g, o),
  );
}

/**
 * THE EYES ARE DAMAGED (queue Q28; Shantanu, 18 December 2026; docs/DEVIATIONS.md #28): in a game
 * that plays them, a new infection arrives unseen. False in every game without the Eyes.
 */
export function eyesDamaged(g: GameState): boolean {
  return !!g.organs.eyes && damaged(g, 'eyes');
}

/**
 * THE BODY'S OWN FLORA (queue Q27; Shantanu, 18 December 2026; docs/DEVIATIONS.md #27): where a
 * card's germ lives harmlessly, if it does, in a game whose pool brings the mechanic ownFlora and
 * where that home is in play. The mouth is a home no board has, and is always there. Null in every
 * other game, which never reads the table.
 */
export function floraHome(g: GameState, dz: string): OrganKey | 'mouth' | null {
  if (!g.flora) return null;
  const home = FLORA[dz];
  if (!home) return null;
  return home === 'mouth' || g.organList.includes(home) ? home : null;
}

/** Immune privilege: the blood-brain barrier clamps every cell to speed 1 inside the brain. */
export function brainSlow(_g: GameState, cell: Placed): boolean {
  return cell.zone === 'branch' && cell.organ === 'brain';
}

/* ------------------------------------------------------------------ *
 * special pathogens
 * ------------------------------------------------------------------ */

/**
 * HIV has destroyed your helper T-cells — but only once it is out of the entry route. In a weakened
 * body (queue Q31) advanced HIV has done so before the game began.
 */
export function hivActive(g: GameState): boolean {
  if (conditionHas(g, 'noHelper')) return true;
  return g.flags.specials && g.invaders.some((iv) => iv.killsHelper && iv.zone !== 'route');
}

/**
 * Whether this organ has fallen, and the body with it. A Spleen that fails in a game that brings
 * acquired conditions (queue Q39) does not end it: people live without a spleen.
 */
export function organFallen(g: GameState, o: OrganKey): boolean {
  if ((g.organs[o]?.hp ?? 1) > 0) return false;
  if (ORGANS[o].nonFatal) return false; // the Ears (queue Q43): losing them never ends the game
  return !(g.acquired && CONDITIONS.list[ACQUIRED.spleen]?.chronic === o);
}

/* ------------------------------------------------------------------ *
 * the weakened body (queue Q31; docs/DEVIATIONS.md #31)
 * ------------------------------------------------------------------ */

type ConditionDef = (typeof CONDITIONS.list)[string];

/** The long-term conditions this body started with. None in a game that is not a weakened body. */
function conditionsOf(g: GameState): ConditionDef[] {
  return (g.conditions ?? []).map((k) => CONDITIONS.list[k]).filter((c): c is ConditionDef => !!c);
}

/** Whether any condition of this body says so. */
export function conditionHas(g: GameState, k: 'noMemory' | 'noHelper'): boolean {
  return conditionsOf(g).some((c) => !!c[k]);
}

/** How much the body's conditions take away, together. */
export function conditionLess(
  g: GameState,
  k: 'apLess' | 'capLess' | 'produceLess' | 'killerRangeLess',
): number {
  return conditionsOf(g).reduce((n, c) => n + (c[k] ?? 0), 0);
}

/** How many times as long the body's conditions make something take, together. */
export function conditionTimes(g: GameState, k: 'neutrophilWait' | 'healSlower'): number {
  return conditionsOf(g).reduce((n, c) => n * (c[k] ?? 1), 1);
}

/** A germ by this way in starts one step further in, as through broken skin. */
export function conditionFurtherIn(g: GameState, lane: RouteKey): boolean {
  return conditionsOf(g).some((c) => (c.furtherIn ?? []).includes(lane));
}

/** Filarial worms block the lymphatic vessels outright. This is what causes elephantiasis. */
export function lymphBlocked(g: GameState): boolean {
  // Where the lymph nodes are places (queue Q26), the worm blocks the node it lives in, not every
  // crossing in the body at once: that is `nodeClosed`.
  return g.flags.specials && !g.nodes && g.invaders.some((iv) => iv.blocksLymph);
}

/* ------------------------------------------------------------------ *
 * the lymph nodes as places (queue Q26; docs/DEVIATIONS.md #26)
 * ------------------------------------------------------------------ */

/** What is settled in the lymph node of a way in. */
export function inNode(g: GameState, lane: string): Invader[] {
  return g.invaders.filter((iv) => iv.inNode && iv.lane === lane);
}

/**
 * Whether a card settles in the node of its way in when it arrives: the nodes are places, the card
 * is one that lives in nodes, its way in has a node, and the node is neither wrecked nor full.
 */
export function lodgesInNode(g: GameState, dz: string, lane: string): boolean {
  const node = g.nodes ? g.nodes[lane] : undefined;
  if (!node || !LYMPH_NODES.lodges.includes(dz)) return false;
  return node.hp > 0 && inNode(g, lane).length < LYMPH_NODES.holds;
}

/**
 * A node nothing crosses through: wrecked, full, or holding a filarial worm, which blocks the
 * vessels it lives in. Never true in a game without the nodes.
 */
export function nodeClosed(g: GameState, lane: string): boolean {
  const node = g.nodes ? g.nodes[lane] : undefined;
  if (!node) return false;
  const held = inNode(g, lane);
  return node.hp <= 0 || held.length >= LYMPH_NODES.holds || held.some((iv) => iv.blocksLymph);
}

/** The ways in a crossing at this way in leads to: its partners, less any through a closed node. */
export function lymphCrossings(g: GameState, lane: RouteKey): RouteKey[] {
  const partners = lymphPartners(lane);
  if (!g.nodes) return partners;
  if (nodeClosed(g, lane)) return [];
  return partners.filter((to) => !nodeClosed(g, to));
}

/** What a node's own macrophage can eat in its node: a virus or a coated bacterium, as a resident. */
export function nodeEatable(g: GameState, lane: string): Invader[] {
  const node = g.nodes ? g.nodes[lane] : undefined;
  if (!node || node.hp <= 0) return [];
  return inNode(g, lane).filter(
    (iv) => iv.type === 'virus' || (iv.type === 'bacteria' && iv.tagged),
  );
}

/** A resident with a parasite living inside it cannot eat anything. */
export function macDisabled(g: GameState, o: OrganKey): boolean {
  const r = g.residents[o];
  return !!(r && r.infectedBy);
}

/**
 * How many steps this invader marches per turn.
 *
 * Name beats type: the fulminant diseases move faster at every difficulty. Fungi are
 * OPPORTUNISTIC — they speed up exactly when your neutrophil defence is down.
 */
export function invSpeed(g: GameState, iv: Invader): number {
  const fast = FAST_DISEASE[iv.disease];
  if (fast) return fast;
  if (iv.ade) return 2; // your own antibodies are helping it in
  if (iv.type === 'fungus') {
    const weak =
      !g.cells.neutrophil?.alive ||
      !!(g.organs.marrow && damaged(g, 'marrow')) ||
      (g.suppress && g.suppress.neutrophil > 0);
    return weak ? 2 : 1;
  }
  return INV_SPEED[iv.type] || 1;
}

/* ------------------------------------------------------------------ *
 * the helper T-cell
 * ------------------------------------------------------------------ */

/**
 * A naive helper T-cell can only license anything AFTER a dendritic cell has presented it an
 * antigen. That is real T-cell priming, and it is why turn 1 feels slow.
 */
export function helperLicensed(g: GameState): boolean {
  return g.flags.helperT && (!g.flags.dendritic || g.presentations > 0);
}

/** Licensing is contact-dependent: the helper must be standing on the same space. */
export function helperWith(g: GameState, ck: CellKey): boolean {
  if (hivActive(g)) return false;
  if (!helperLicensed(g)) return false;
  const helper = g.cells.helper;
  const target = g.cells[ck];
  if (!helper || !target) return false;
  return samePlace(helper, target);
}

/**
 * Th17 help: a primed helper circulating in the BLOOD signals the marrow (IL-17 → G-CSF) to
 * step up granulopoiesis, so a spent neutrophil returns sooner. Re-checked every turn, so
 * parking the helper in the bloodstream speeds up a neutrophil that is ALREADY regenerating.
 */
export function helperInBlood(g: GameState): boolean {
  if (hivActive(g)) return false;
  if (!helperLicensed(g)) return false;
  return g.cells.helper?.zone === 'hub';
}

/* ------------------------------------------------------------------ *
 * action points and antibody production
 * ------------------------------------------------------------------ */

/**
 * ONE RULE IN ONE PLACE (ruled by Shantanu, 6 September 2026): `apFor` is the total of
 * `apBreakdown`'s terms, not a second calculation that agrees with it by test. The rule lived
 * here as five lines until that day; they moved into `apBreakdown` unchanged, in the same
 * order, and the equivalence corpus is the proof that nothing about the number moved — the B2
 * differential still holds `apFor` to legacy's `apMax` on the state corpus. Recorded in the
 * brief (v1.6) as the one deliberate exception to "the engine is unchanged": it removes a
 * duplicate calculation rather than adding behaviour.
 */
export function apFor(g: GameState): number {
  return apBreakdown(g).total;
}

/**
 * THE ACTION POINT TOTAL AS TERMS (P2.5, 6 September 2026). THE rule for Action Points: the
 * difficulty's budget, minus Giardia's drain (it blocks absorption: you eat, but you starve, so
 * you have less energy to spend), minus one for damaged Lungs and one for a damaged Heart,
 * plus this turn's crisis modifier, floored at 1. `apFor` returns this total and nothing else
 * (ruled 6 September 2026: one rule in one place). The equivalence suite holds the total to
 * legacy's `apMax` on every state it holds, and the terms to the total. Published on the
 * `./internal` entry point, never the root: the root is legacy's 67 names and this is not one.
 *
 * Why it exists: a player must be able to see why they have the number they have. Antibody
 * production already explains itself through `productionBreakdown`; this gives the AP figure
 * the same shape, so the UI lists causes rather than re-deriving them (a UI copy of this rule
 * would be a second implementation of it, which is what the whole boundary exists to avoid).
 */
export function apBreakdown(g: GameState): ApBreakdown {
  const terms: ApTerm[] = [];
  const base = knobs.apOverride ?? g.apMax;
  terms.push({ kind: 'base', delta: base });
  let ap = base;
  if (g.flags.specials) {
    for (const iv of g.invaders) {
      const drain = iv.drain ?? 0;
      if (drain > 0) {
        terms.push({ kind: 'drain', delta: -drain, disease: iv.disease });
        ap -= drain;
      }
    }
  }
  if (g.organs.lungs && damaged(g, 'lungs')) {
    terms.push({ kind: 'organ', delta: -1, organ: 'lungs' });
    ap -= 1;
  }
  if (g.organs.heart && damaged(g, 'heart')) {
    terms.push({ kind: 'organ', delta: -1, organ: 'heart' });
    ap -= 1;
  }
  const mod = g.fx ? (g.fx.apMod ?? 0) : 0;
  if (mod !== 0) {
    terms.push({ kind: 'event', delta: mod });
    ap += mod;
  }
  if (ap < 1) {
    terms.push({ kind: 'floor', delta: 1 - ap });
    ap = 1;
  }
  return { total: ap, terms };
}

/** Per-class antibody storage cap. A damaged liver cannot support the same protein output. */
export function capFam(g: GameState, _f: AbPoolKey): number {
  let c = AB_CAP_FAM_BY_DIFF[g.difficulty] ?? AB_CAP_FAM;
  // A long-term condition (queue Q31): malnutrition, a store that holds fewer. Never below one.
  c = Math.max(1, c - conditionLess(g, 'capLess'));
  if (g.organs.liver && damaged(g, 'liver')) c = Math.min(c, 2);
  if (g.fx && g.fx.capTurns > 0) c = Math.min(c, 2);
  return c;
}

/** Tier-A leftover: g.antibodies never leaves 0, but viewState still reports this cap. */
export function capFor(g: GameState): number {
  let c = g.organs.liver && damaged(g, 'liver') ? 2 : ANTIBODY_CAP;
  if (g.fx && g.fx.capTurns > 0) c = Math.min(c, 2);
  return c;
}

export function abTotal(g: GameState): number {
  return [...FAM_KEYS, 'X'].reduce((n, f) => n + (g.ab[f] ?? 0), 0);
}

export function hasAb(g: GameState, iv: Invader): boolean {
  return (g.ab[famOf(iv)] ?? 0) > 0;
}

export function memoryHit(g: GameState, dz: string): boolean {
  return !!g.memory[dz];
}

/**
 * Antibodies made per Produce action.
 *
 * On HARD, antigen presentation does NOT raise output — only the helper-T contact boost does.
 * On Training/Normal, presentation ramps it over time.
 */
export function rateFor(g: GameState): number {
  let base: number;
  if (!g.flags.dendritic) {
    base = ANTIBODY_RATE;
  } else if (g.difficulty === 'hard') {
    base = 1;
  } else {
    const p = g.presentations;
    const tier = PRESENT_TIER_BY_DIFF[g.difficulty] ?? PRESENT_TIER_BY_DIFF.normal;
    base = p >= (tier[2] ?? 0) ? 3 : p >= (tier[1] ?? 0) ? 2 : 1;
  }
  if (helperWith(g, 'bcell')) base += 1;
  const capRate = RATE_CAP_BY_DIFF[g.difficulty] ?? RATE_CAP_BY_DIFF.normal;
  // A long-term condition (queue Q31): transplant medicines, one fewer a Produce. Never below one.
  return Math.max(1, Math.min(base, capRate) - conditionLess(g, 'produceLess'));
}

/** Affinity maturation is Training-only: practice against one class improves your antibodies. */
export function rateForFam(g: GameState, f: AbPoolKey): number {
  let r = rateFor(g);
  if (g.difficulty === 'training' && (g.made[f] ?? 0) >= AFFINITY_AT) r += 1;
  return r;
}

/**
 * Explain the per-class production rate: the net number AND every effect that built it, so the
 * UI can show a net value with a boost/penalty cue and reveal the breakdown on demand.
 *
 * Note this recomputes `base` rather than calling rateFor — and applies the rate ceiling BEFORE
 * affinity maturation, so on Training an affinity bonus can push the result above capRate.
 * rateForFam does the same thing in the same order. Preserved deliberately.
 */
export function productionBreakdown(g: GameState, f: AbPoolKey): ProductionBreakdown {
  const effects: ProductionEffect[] = [];
  let base: number;
  if (!g.flags.dendritic) {
    base = ANTIBODY_RATE;
  } else if (g.difficulty === 'hard') {
    base = 1;
  } else {
    const p = g.presentations;
    const tier = PRESENT_TIER_BY_DIFF[g.difficulty] ?? PRESENT_TIER_BY_DIFF.normal;
    base = p >= (tier[2] ?? 0) ? 3 : p >= (tier[1] ?? 0) ? 2 : 1;
  }
  let r = base;
  if (helperWith(g, 'bcell')) {
    r += 1;
    effects.push({ label: 'Helper T-cell licensing', delta: +1, kind: 'boost' });
  } else if (
    g.flags.helperT &&
    !hivActive(g) &&
    g.cells.helper &&
    g.cells.bcell &&
    samePlace(g.cells.helper, g.cells.bcell) &&
    !helperLicensed(g)
  ) {
    effects.push({
      label: 'Helper T-cell present but NOT yet primed — no antigen has been presented to it yet',
      delta: 0,
      kind: 'penalty',
    });
  }
  const capRate = RATE_CAP_BY_DIFF[g.difficulty] ?? RATE_CAP_BY_DIFF.normal;
  let capped = false;
  if (r > capRate) {
    effects.push({
      label: `Rate ceiling (${capRate}/action on this mode)`,
      delta: capRate - r,
      kind: 'penalty',
    });
    r = capRate;
    capped = true;
  }
  const less = Math.min(conditionLess(g, 'produceLess'), r - 1);
  if (less > 0) {
    r -= less;
    effects.push({ label: 'A long-term condition', delta: -less, kind: 'penalty' });
  }
  if (g.difficulty === 'training' && (g.made[f] ?? 0) >= AFFINITY_AT) {
    r += 1;
    effects.push({ label: 'Affinity maturation', delta: +1, kind: 'boost' });
  }
  let blocked: string | null = null;
  if (g.fx && g.fx.noProduce) blocked = 'Production is shut down this turn';

  const have = g.ab[f] ?? 0;
  const scap = capFam(g, f);
  const baseCap = AB_CAP_FAM_BY_DIFF[g.difficulty] ?? AB_CAP_FAM;
  const capReasons: string[] = [];
  if (scap < baseCap) {
    if (g.organs.liver && damaged(g, 'liver')) capReasons.push('liver damaged');
    if (g.fx && g.fx.capTurns > 0) capReasons.push('a temporary effect');
    if (conditionLess(g, 'capLess') > 0) capReasons.push('a long-term condition');
  }
  const net = blocked ? 0 : r;
  return {
    net,
    base,
    effects,
    capRate,
    capped,
    blocked,
    storage: { have, cap: scap, baseCap, capReasons },
    boosted: net > base,
    reduced: net < base || !!blocked,
  };
}

/** The novel-antigen pool needs a matching clone found first, and something novel to use it on. */
export function canProduceFam(g: GameState, f: AbPoolKey): boolean {
  if (f === 'X') return g.cloneFound && g.invaders.some((iv) => iv.novel);
  return true;
}

/* ------------------------------------------------------------------ *
 * antibody targeting
 * ------------------------------------------------------------------ */

/** How many matching-class antibodies you hold for this invader. */
export function abMatch(g: GameState, iv: Invader): number {
  const f = famOf(iv);
  if (f === 'X' && !g.cloneFound) return 0;
  return (g.ab && g.ab[f]) || 0;
}

/** Can the B-Cell's antibodies NEUTRALISE this invader right now? */
export function canNeutralise(g: GameState, iv: Invader): boolean {
  if (iv.ade) return false;
  // Venom acts far too fast for antibodies. ANTIVENOM only.
  if (iv.type === 'venom') return false;
  if (iv.type === 'malaria' && iv.stage === 'liver') return false;
  if (iv.inMac) return false;
  if (!attackable(iv)) return false;
  const kind =
    iv.type === 'virus' ||
    iv.type === 'toxin' ||
    (iv.type === 'malaria' && (iv.stage === 'blood' || iv.stage === 'sporozoite')) ||
    (iv.type === 'parasite' && !!iv.variant); // a trypanosome, queue Q1
  return kind && abMatch(g, iv) >= 1;
}

/** Can antibodies TAG/COAT this invader right now? */
export function canTag(g: GameState, iv: Invader): boolean {
  const kind =
    (iv.type === 'bacteria' || iv.type === 'worm' || iv.type === 'parasite') && !iv.tagged;
  if (!kind) return false;
  if (iv.inMac) return false;
  if (!attackable(iv)) return false;
  return abMatch(g, iv) >= 1;
}

export function anyNeutralisable(g: GameState): boolean {
  return (g.invaders ?? []).some((iv) => canNeutralise(g, iv));
}

export function anyTaggable(g: GameState): boolean {
  return (g.invaders ?? []).some((iv) => canTag(g, iv));
}

/* ------------------------------------------------------------------ *
 * per-cell target lists
 * ------------------------------------------------------------------ */

export function macrophageEatable(g: GameState): Invader[] {
  const m = g.cells.macrophage;
  if (!m) return [];
  return invadersWith(g, m).filter(
    (iv) =>
      attackable(iv) &&
      (iv.type === 'virus' ||
        (iv.type === 'bacteria' && iv.tagged) ||
        (iv.type === 'malaria' && (iv.stage === 'blood' || iv.stage === 'sporozoite')) ||
        // a protozoan can only be swallowed once struck down to its last HP
        (iv.type === 'parasite' && iv.tagged && !iv.inMac && (iv.hp ?? 0) <= 1) ||
        iv.type === 'fungus'), // chips it (HP 2) — a NET kills it outright
  );
}

/**
 * Killer T-Cell reach.
 *
 * From the bloodstream hub it can reach into ANY adjacent tissue within range, because the hub
 * is distance 0 and a germ at step S is S steps away. Otherwise cell and target must share the
 * same tissue — except that a cell in a route or branch can still snipe back into the hub.
 */
export function snipeTargets(g: GameState): Invader[] {
  const t = g.cells.tcell;
  if (!t) return [];
  const R =
    (SNIPE_RANGE_BY_DIFF[g.difficulty] ?? SNIPE_RANGE) +
    (helperWith(g, 'tcell') ? 1 : 0) -
    conditionLess(g, 'killerRangeLess');
  return g.invaders.filter((iv) => {
    if (
      !(iv.type === 'hidden' || iv.inMac || (iv.type === 'malaria' && iv.stage === 'liver')) ||
      !attackable(iv)
    ) {
      return false;
    }
    // A GERM NEW TO THIS BODY IN AN OUTBREAK (queue Q50): the Killer T-Cell needs its matching
    // clone found first, as the antibodies do. The NK Cell needs no match, and acts at once.
    if (iv.novel && g.outbreak && !g.cloneFound) return false;
    if (t.zone === 'hub') {
      if (iv.zone === 'hub') return true;
      if (iv.zone === 'route') return iv.step <= R;
      if (iv.zone === 'branch') return iv.step <= R;
      return false;
    }
    if (t.zone !== iv.zone) {
      if (iv.zone === 'hub') return t.step <= R;
      return false;
    }
    if (t.zone === 'route' && iv.lane !== t.lane) return false;
    if (t.zone === 'branch' && iv.organ !== t.organ) return false;
    return Math.abs(iv.step - t.step) <= R;
  });
}

/**
 * A NET is a sticky web of DNA. It traps living microbes it can physically hold — so toxins and
 * venom (not alive) and worms and protozoa (far too big) all escape it.
 *
 * QUEUE Q17 (Shantanu, 6 December 2026; docs/FINDINGS.md #136, docs/DEVIATIONS.md #17): it is
 * thrown out into the tissue and holds what is OUTSIDE cells. A hidden pathogen and one inside a
 * macrophage are inside your own cells, and malaria is a protozoan that lives inside liver cells
 * and red cells: none of them is held by it. The original caught all three.
 */
export function netTargets(g: GameState): Invader[] {
  const n = g.cells.neutrophil;
  if (!n || !n.alive || n.zone === 'hub') return [];
  return invadersWith(g, n)
    .filter(attackable)
    .filter(
      (iv) =>
        !NOT_ALIVE.has(iv.type) &&
        iv.type !== 'worm' &&
        iv.type !== 'parasite' &&
        iv.type !== 'malaria' &&
        iv.type !== 'hidden' &&
        !iv.inMac,
    );
}

/** NK reaches its short range from the blood, or shares a tissue. Innate: no antigen needed. */
export function nkTargets(g: GameState): Invader[] {
  const n = g.cells.nk;
  if (!n) return [];
  return g.invaders.filter((iv) => {
    if (!(iv.type === 'hidden' || iv.inMac || (iv.type === 'malaria' && iv.stage === 'liver'))) {
      return false;
    }
    if (n.zone === 'hub') {
      if (iv.zone === 'hub') return true;
      if (iv.zone === 'route' || iv.zone === 'branch') return iv.step <= NK_RANGE;
      return false;
    }
    if (n.zone !== iv.zone) {
      if (iv.zone === 'hub') return n.step <= NK_RANGE;
      return false;
    }
    if (n.zone === 'route' && iv.lane !== n.lane) return false;
    if (n.zone === 'branch' && iv.organ !== n.organ) return false;
    return Math.abs(iv.step - n.step) <= NK_RANGE;
  });
}

/** Coated worms and parasites a given cell is standing on. Too big to engulf, so struck instead. */
export function wormStrikeable(g: GameState, ck: CellKey): Invader[] {
  const c = g.cells[ck];
  if (!c) return [];
  if (ck === 'eosinophil' && !g.cells.eosinophil?.alive) return [];
  return g.invaders.filter(
    (iv) => (iv.type === 'worm' || iv.type === 'parasite') && iv.tagged && samePlace(iv, c),
  );
}

export function antivenomTargets(g: GameState): Invader[] {
  return g.invaders.filter((iv) => iv.type === 'venom');
}

/**
 * What a resident macrophage can engulf where it stands.
 *
 * NOTE: from its STARTING position (step 0, at the organ) this is always empty — an invader
 * reaching branch step 0 is processed as an arrival and removed in the same resolveSpread, and
 * the three things that do persist there are all ineligible types. Measured 0 eligible targets
 * across 37,828 organ-turns. The resident must be patrolled onto the branch first.
 * docs/FINDINGS.md #5. Behaviour preserved exactly; this is a design conversation, not a bug.
 */
export function residentEatable(g: GameState, o: OrganKey): Invader[] {
  const r = g.residents[o];
  if (!r || r.infectedBy) return [];
  return g.invaders.filter(
    (iv) =>
      iv.zone === 'branch' &&
      iv.organ === o &&
      iv.step === r.step &&
      (iv.type === 'virus' ||
        (iv.type === 'bacteria' && iv.tagged) ||
        (iv.type === 'malaria' && (iv.stage === 'blood' || iv.stage === 'sporozoite'))),
  );
}

/* ------------------------------------------------------------------ *
 * movement
 * ------------------------------------------------------------------ */

/**
 * Everywhere this cell could legally move to.
 *
 * ORDER MATTERS and is preserved exactly: the bot reads ds[0] after sorting, and `hop` reads
 * opts[0]. Route step 1 is the node nearest the bloodstream; on a branch, step L is nearest the
 * blood and step 0 is AT the organ — so leaving the hub toward an organ means the HIGH steps.
 */
export function moveDestinations(g: GameState, ck: CellKey): MoveDestination[] {
  const c = g.cells[ck];
  if (!c || ck === 'bcell') return [];
  let sp = SPEED[ck];
  // Th2 help: a primed helper standing WITH the eosinophil pours out IL-5, recruiting and
  // activating it — +1 step, but only while the two are on the same spot.
  if (ck === 'eosinophil' && helperWith(g, 'eosinophil')) sp += 1;
  if (brainSlow(g, c)) sp = 1; // the blood-brain barrier overrides everything

  const out: MoveDestination[] = [];
  if (c.zone === 'hub') {
    ROUTE_KEYS.forEach((l) => {
      for (let s = 1; s <= Math.min(sp, ROUTES[l].len); s += 1) {
        out.push({ zone: 'route', lane: l, step: s });
      }
    });
    g.organList.forEach((o) => {
      const L = branchLen(o);
      for (let k = 0; k < sp; k += 1) {
        const st = L - k;
        if (st >= 0) out.push({ zone: 'branch', organ: o, step: st });
      }
    });
  } else if (c.zone === 'route' && c.lane) {
    const L = ROUTES[c.lane].len;
    for (let d = -sp; d <= sp; d += 1) {
      if (!d) continue;
      const ns = c.step + d;
      if (ns === 0) out.push({ zone: 'hub' });
      else if (ns >= 1 && ns <= L) out.push({ zone: 'route', lane: c.lane, step: ns });
    }
  } else if (c.zone === 'branch' && c.organ) {
    const L = branchLen(c.organ);
    for (let d = -sp; d <= sp; d += 1) {
      if (!d) continue;
      const ns = c.step + d;
      if (ns > L)
        out.push({ zone: 'hub' }); // past the top of the branch = back into the blood
      else if (ns >= 0 && ns <= L) out.push({ zone: 'branch', organ: c.organ, step: ns });
    }
  }

  // Lymphatic crossing. Crossing is not a separate action — it uses 1 of the cell's movement,
  // so a speed-2 cell can cross AND continue up to (sp-1) further steps in the new lane.
  if (g.flags.lymph && !lymphBlocked(g) && c.zone === 'route' && c.step === LYMPH_STEP && c.lane) {
    lymphCrossings(g, c.lane).forEach((to) => {
      const L = ROUTES[to].len;
      out.push({ zone: 'route', lane: to, step: LYMPH_STEP, lymph: true });
      for (let extra = 1; extra <= sp - 1; extra += 1) {
        [LYMPH_STEP - extra, LYMPH_STEP + extra].forEach((ns) => {
          if (ns >= 1 && ns <= L) out.push({ zone: 'route', lane: to, step: ns, lymph: true });
          if (ns === 0) out.push({ zone: 'hub', lymph: true });
        });
      }
    });
  }

  // Dedupe. Note the key ignores `lymph`, so a destination reachable both directly and through
  // the lymphatics keeps whichever came first — which is the direct one.
  const seen = new Set<string>();
  return out.filter((d) => {
    const k = `${d.zone}:${d.lane ?? d.organ ?? ''}:${d.step ?? 0}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/* ------------------------------------------------------------------ *
 * regeneration, spawning, division
 * ------------------------------------------------------------------ */

export function neutrophilReadyTurn(g: GameState): number | null {
  const n = g.cells.neutrophil;
  if (!n || n.alive) return null;
  const wait =
    (helperInBlood(g) ? NEUTROPHIL_REGEN_HELPED : NEUTROPHIL_REGEN) *
    conditionTimes(g, 'neutrophilWait');
  return n.spentAt != null ? n.spentAt + wait : (n.regenAt ?? null);
}

/**
 * WHY A SPENT CELL IS BACK WHEN IT IS BACK (P2.5, 6 September 2026) — the terms behind the
 * badge's number, for the two cells that spend themselves. Reads the same rules the spread
 * applies (`neutrophilReadyTurn`, `marrowBroken`, the Eosinophil's `regenAt`), unchanged;
 * the equivalence suite asserts the turns agree on every state. `null` for a cell that is
 * not spent. The Neutrophil's `readyTurn` is null while the marrow is damaged because the
 * spread will not regenerate it then — the same condition `resolveSpread` tests — and that
 * retires the session's own reading of the marrow, which was the one place outside the
 * engine that rule was written down. On the `./internal` entry point, like `apBreakdown`.
 */
export function regenBreakdown(
  g: GameState,
): Record<'neutrophil' | 'eosinophil', RegenBreakdown | null> {
  let neutrophil: RegenBreakdown | null = null;
  const n = g.cells.neutrophil;
  if (n && !n.alive) {
    const helped = helperInBlood(g);
    const broken = marrowBroken(g);
    neutrophil = {
      readyTurn: broken ? null : neutrophilReadyTurn(g),
      wait:
        (helped ? NEUTROPHIL_REGEN_HELPED : NEUTROPHIL_REGEN) * conditionTimes(g, 'neutrophilWait'),
      helped,
      marrowBroken: broken,
    };
  }
  let eosinophil: RegenBreakdown | null = null;
  const e = g.cells.eosinophil;
  if (e && !e.alive) {
    eosinophil = {
      readyTurn: e.regenAt ?? null,
      wait: EOSINOPHIL_REGEN,
      helped: false,
      marrowBroken: false,
    };
  }
  return { neutrophil, eosinophil };
}

/**
 * Bacterial division threshold on a d6. Hard is handled separately (guaranteed), so this is
 * Training ≤2 and Normal ≤3. Losing the spleen makes filtering fail and division worse.
 */
export function divideOn(g: GameState): number {
  let base = g.difficulty === 'normal' ? 3 : 2;
  if (g.organs.spleen && damaged(g, 'spleen')) base = Math.min(6, base + 1);
  return base;
}

/** How many infections break in this turn. Consumes a die roll unless a test override is set. */
export function spawnCount(g: GameState): number {
  const mode = knobs.spawnMode;
  if (!mode) {
    const t = SPAWN_TABLE[g.difficulty] ?? SPAWN_TABLE.normal;
    return t[d6() - 1] ?? 1;
  }
  switch (mode) {
    case 'flat2':
      return 2;
    case 'every3':
      return g.turn % 3 === 0 ? 2 : 1;
    case 'every2':
      return g.turn % 2 === 0 ? 2 : 1;
    case 'ramp':
      return g.turn > Math.floor(g.maxTurn / 2) ? 2 : 1;
    default:
      return 1;
  }
}

/** Worm caps: at most one per turn, two per game. See docs/FINDINGS.md #14. */
export function wormAllowed(g: GameState): boolean {
  return (g.wormsSpawned ?? 0) < WORM_MAX_PER_GAME && (g.wormsThisTurn ?? 0) < WORM_MAX_PER_TURN;
}
