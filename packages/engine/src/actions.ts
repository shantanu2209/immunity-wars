/**
 * B4 — applyAction: the whole action space.
 *
 * ERROR STRINGS ARE FROZEN. They are player-facing text, they are part of the compared result
 * at level 3 of the equivalence contract, and Task C is what extracts them into i18n
 * catalogues. Nothing here is reworded, re-punctuated or spell-corrected during Task B — if a
 * string looks wrong, it gets reported, not fixed.
 *
 * Ported in four splits, each with its own checkpoint:
 *   B4a  phase machine + multiplayer allocation
 *   B4b  movement + the B-cell
 *   B4c  combat
 *   B4d  residents
 */

import {
  AFFINITY_AT,
  ANTIVENOM_AP,
  ANTIVENOM_ORDER,
  CLONE_COST,
  DECK_MASTER,
  DEGRANULATE_AP,
  DEGRANULATE_DAMAGE,
  EOSINOPHIL_REGEN,
  FAM_KEYS,
  LYMPH_GROUP,
  LYMPH_NODES,
  LYMPH_STEP,
  MEMORY_RESPONSE_AP_HARD,
  MOTHER,
  NEUTRALISE_TOXIN_AP,
  NEUTROPHIL_REGEN,
  NK_HITS,
  ORGANS,
  REINFECT_PC,
  RESIDENT_NAME,
  ROUTES,
  STRIKE_DAMAGE,
  VACCINE_COST,
} from '@immunity-wars/content';
import { apNow, spend, spendAP } from './ap.js';
import {
  alsoHurts,
  cardNamed,
  makeInvader,
  noteWorm,
  pushLog,
  respectWormCap,
} from './construct.js';
import { cname, killInvader, hurtInvader, placeName, present } from './effects.js';
import { d6, famOf, shuffle } from './primitives.js';
import {
  antivenomTargets,
  apFor,
  attackable,
  canProduceFam,
  capFam,
  lymphBlocked,
  lymphCrossings,
  macrophageEatable,
  memoryHit,
  moveDestinations,
  netTargets,
  nkTargets,
  nodeEatable,
  rateForFam,
  residentEatable,
  barrierBroken,
  damaged,
  eyesDamaged,
  spawnCount,
  samePlace,
  snipeTargets,
  conditionHas,
  conditionTimes,
} from './queries.js';
import { branchLen, lymphPartners } from './primitives.js';
import { pushUndo, undo, viewState } from './view.js';
import { resolveSpread } from './spread.js';
import type { AbPoolKey, Action, ActionResult, GameState, Outbreak } from './state.js';
import type { Card } from './types.js';
import type { CellKey, OrganKey, RouteKey } from './types.js';

const ok = (): ActionResult => ({ ok: true });
const err = (m: string): ActionResult => ({ ok: false, error: m });

const UNDOABLE = new Set([
  'move',
  'recall',
  'hop',
  'produce',
  'neutralise',
  'tag',
  'engulf',
  'snipe',
  'net',
  'nkkill',
  'resmove',
  'resrecall',
  'resengulf',
]);

export function applyAction(g: GameState, a: Action): ActionResult {
  const result = act(g, a);
  // UP CLOSE, YOUR CELLS CAN SEE IT (queue Q28): after anything is done, an infection that arrived
  // unseen is seen once one of your cells stands where it is. Only a game with the Eyes has one.
  if (g.organs.eyes || g.outbreak) revealBySight(g);
  return result;
}

/**
 * Name every unseen infection one of your living cells stands with (queue Q28; docs/DEVIATIONS.md
 * #28). Damaged eyes cannot see it from afar; a cell that reaches it can.
 */
function revealBySight(g: GameState): void {
  const doctorsName = g.outbreak?.response !== undefined;
  g.invaders.forEach((iv) => {
    if (!iv.unseen) return;
    // AN OUTBREAK THE PLAYER MUST NAME (queue Q50): your cells cannot read a germ's name off it.
    // The doctors name it, by a right guess, the lab, or in time, and nothing else does.
    if (iv.unknown && doctorsName) return;
    // Only the Neutrophil and the Eosinophil are ever spent, so only they carry `alive`; a cell without
    // it is alive (docs/FINDINGS.md #138).
    const near = Object.values(g.cells).some((c) => c.alive !== false && samePlace(iv, c));
    if (!near) return;
    delete iv.unseen;
    delete iv.unknown;
    g.seen[iv.disease] = true;
    pushLog(g, `Up close, your cells can see it: <b>${iv.disease}</b>.`, 'good');
  });
}

function act(g: GameState, a: Action): ActionResult {
  if (g.won || g.lost) return err('Game over.');
  g._actingPid = (a.pid as string) || null;
  if (a.action === 'undo') return undo(g) as ActionResult;

  /* ---------------- B4a: multiplayer allocation ---------------- */
  if (g.multiplayer) {
    if (a.action === 'allocateAP') {
      if (g.phase !== 'allocation') return err('Allocation is only during the allocation phase.');
      if (a.pid !== g.captain) return err('Only the captain allocates Action Points.');
      const to = a.toPid as string;
      const amt = Math.max(0, (a.amount as number) | 0);
      if (!g.players || !g.players.includes(to)) return err('Unknown player.');
      const pool = g.apBudget[g.captain as string] || 0; // unallocated AP sits with the captain
      if (amt > pool) return err('Not enough unallocated AP.');
      g.apBudget[g.captain as string] = pool - amt;
      g.apBudget[to] = (g.apBudget[to] || 0) + amt;
      return ok();
    }
    if (a.action === 'returnAP') {
      if (g.phase !== 'allocation')
        return err('You can only return AP during the allocation phase.');
      const from = a.pid as string;
      const amt = Math.max(0, (a.amount as number) | 0);
      // FIXED — docs/DEVIATIONS.md #4, was docs/FINDINGS.md #20.
      //
      // Legacy validates the pid in allocateAP but NOT here, so an unknown or stale pid reached
      // the arithmetic with no budget entry. With amount 0 the guard `(undefined || 0) < 0` is
      // false and lets it through, and `undefined - 0` wrote NaN into the budget map — which
      // viewState then exposes to every client. In multiplayer the pids come from the relay, so
      // a reconnecting client with a regenerated pid is exactly how one arrives.
      //
      // The check mirrors allocateAP's, down to the error string, so the two are symmetric.
      if (!g.players || !g.players.includes(from)) return err('Unknown player.');
      const fromBudget = g.apBudget[from] ?? 0;
      if (fromBudget < amt) return err("You don't have that much AP to return.");
      if (from === g.captain) return err("The captain's AP is already the unallocated pool.");
      g.apBudget[from] = fromBudget - amt;
      g.apBudget[g.captain as string] = (g.apBudget[g.captain as string] || 0) + amt;
      return ok();
    }
    if (a.action === 'handOverCaptaincy') {
      // DEVIATION — docs/DEVIATIONS.md #7, from docs/FINDINGS.md #78. Legacy has no way to change
      // the captain once `newGame` has set it, so when a captain dropped mid-game the table could
      // not allocate, begin command or end the turn until they came back: the stall the room's
      // succession rule (docs/PHASE3_BRIEF.md §4, ruling 4) exists to prevent. The room passes
      // the captaincy on; this is how the engine hears about it, so the rule lives here.
      //
      // Only the captain hands it over — the room sends it on behalf of one who has dropped — so
      // no other player can use it to seize the captaincy.
      if (a.pid !== g.captain) return err('Only the captain can hand over the captaincy.');
      const to = a.toPid as string;
      if (!g.players || !g.players.includes(to)) return err('Unknown player.');
      if (to === g.captain) return ok();
      const from = g.captain as string;
      if (g.phase === 'allocation') {
        // "Unallocated AP sits with the captain" (allocateAP above), so during allocation the
        // pool goes with the captaincy, or the new captain would have nothing to hand out. In
        // command the old captain's budget is theirs to spend and stays theirs.
        g.apBudget[to] = (g.apBudget[to] || 0) + (g.apBudget[from] || 0);
        g.apBudget[from] = 0;
      }
      g.captain = to;
      return ok();
    }
    if (a.action === 'confirmAllocation') {
      if (g.phase !== 'allocation') return err('Not in the allocation phase.');
      if (a.pid !== g.captain) return err('Only the captain can confirm allocation.');
      g.phase = 'command'; // leftover AP stays with the captain, usable on the captain's own seats
      pushLog(
        g,
        `<b>Captain confirmed the plan.</b> Each player may now spend their allocated Action Points.`,
        'big',
      );
      return ok();
    }
  }

  if (g.phase === 'command' && UNDOABLE.has(a.action)) pushUndo(g);
  if (a.action === 'beginCommand') g.undo = [];

  /* ---------------- B4a: the phase machine ---------------- */
  switch (a.action) {
    case 'draw':
      return actionDraw(g, a);
    case 'beginCommand': {
      if (g.multiplayer && a.pid !== g.captain)
        return err('Only the captain begins the command phase.');
      if (g.phase !== 'infection' || !g.drawn) return err('Draw first.');
      const pool = apFor(g);
      if (g.multiplayer) {
        // The whole pool starts in the captain's budget; the captain hands it out, players may
        // return some, then the captain confirms -> command.
        g.phase = 'allocation';
        g.apBudget = {};
        g.players.forEach((pid) => {
          g.apBudget[pid] = 0;
        });
        g.apBudget[g.captain as string] = pool;
        g.apPool = pool;
        pushLog(
          g,
          `<b>Allocation phase.</b> Captain has ${pool} Action Point${pool === 1 ? '' : 's'} to distribute for this turn.`,
          'big',
        );
        return ok();
      }
      g.phase = 'command';
      g.ap = pool;
      return ok();
    }
    case 'endCommand': {
      if (g.multiplayer && a.pid !== g.captain) return err('Only the captain ends the turn.');
      if (g.phase !== 'command') return err('Not in command.');
      return { ok: true, frames: resolveSpread(g) };
    }
    default:
      break;
  }

  if (g.phase !== 'command') return err('Wait for command phase.');

  const ck = a.cell as CellKey | undefined;
  if (g.suppress) {
    if ((ck === 'neutrophil' || a.action === 'net') && g.suppress.neutrophil > 0) {
      return err('Neutrophil is offline (neutropenia).');
    }
    if ((ck === 'tcell' || a.action === 'snipe') && g.suppress.tcell > 0) {
      return err('Killer T-Cell is offline (lymphopenia).');
    }
  }

  const freeNow =
    a.action === 'engulf' &&
    g.cells.macrophage?.freeEngulf &&
    macrophageEatable(g).some((x) => x.id === a.invaderId);
  const resFree =
    a.action === 'resengulf' &&
    g.residents[a.organ as string] &&
    !g.residents[a.organ as string]?.ate;
  // A lymph node's own macrophage (queue Q26) eats free, once a turn, as a resident does.
  const nodeFree =
    a.action === 'nodeengulf' &&
    !!g.nodes &&
    !!g.nodes[a.lane as string] &&
    !g.nodes[a.lane as string]?.ate;
  if (apNow(g) <= 0 && !freeNow && !resFree && !nodeFree) return err('No Action Points.');

  switch (a.action) {
    /* ---------------- B4b: movement and the B-cell ---------------- */
    case 'move': {
      if (ck === 'bcell') return err('B-Cell is stationary.');
      if (ck === 'neutrophil' && !g.cells.neutrophil?.alive) {
        return err(
          'The Neutrophil is spent — it is regenerating in the bone marrow and cannot act yet.',
        );
      }
      if (ck === 'eosinophil' && !g.cells.eosinophil?.alive) {
        return err('The Eosinophil is spent — it degranulated and is regenerating.');
      }
      const d = moveDestinations(g, ck as CellKey).find(
        (x) =>
          x.zone === a.zone &&
          (a.zone === 'hub'
            ? true
            : a.zone === 'route'
              ? x.lane === a.lane && x.step === a.step
              : x.organ === a.organ && x.step === a.step),
      );
      if (!d) return err('Illegal move.');
      const c = g.cells[ck as string];
      if (!c) return err('Illegal move.');
      c.zone = d.zone;
      c.lane = (d.lane as RouteKey) || null;
      c.organ = (d.organ as OrganKey) || null;
      c.step = d.step || 0;
      spend(g, ck);
      pushLog(g, `<b>${cname(ck as string)}</b> moved to ${placeName(d)}.`);
      return ok();
    }
    case 'hop': {
      // LYMPHATIC SYSTEM — slide to a paired route, keeping your depth.
      if (!g.flags.lymph) return err('Lymphatics are off.');
      if (lymphBlocked(g)) {
        return err(
          'The lymphatic vessels are BLOCKED by filarial worms — nothing can pass. (This is what causes elephantiasis.)',
        );
      }
      if (ck === 'bcell') return err('B-Cell is stationary.');
      const c = g.cells[ck as string];
      if (!c) return err('B-Cell is stationary.');
      if (c.zone === 'route' && c.lane && !LYMPH_GROUP[c.lane]) {
        return err(
          'The Blood route has NO lymphatic link — a needle goes straight into the bloodstream, bypassing the tissues entirely. That is exactly why it is so dangerous.',
        );
      }
      if (c.zone !== 'route' || c.step !== LYMPH_STEP) {
        return err(`The lymphatic crossing is at step ${LYMPH_STEP} of a route.`);
      }
      // A closed lymph node (queue Q26) lets nothing cross through it.
      const opts = lymphCrossings(g, c.lane as RouteKey);
      if (!opts.length && lymphPartners(c.lane as RouteKey).length) {
        return err(
          'That lymph node is swollen shut: nothing can cross through it until it clears.',
        );
      }
      const to = a.lane && opts.includes(a.lane as RouteKey) ? (a.lane as RouteKey) : opts[0];
      if (!to) return err('No lymphatic link from this route.');
      const from = c.lane as RouteKey;
      c.lane = to;
      spend(g, ck);
      pushLog(
        g,
        `<b>${cname(ck as string)}</b> took the lymphatic shortcut ${ROUTES[from].name} → ${ROUTES[to].name}.`,
      );
      return ok();
    }
    case 'recall': {
      if (ck === 'bcell') return err('B-Cell is stationary.');
      if (ck === 'neutrophil' && !g.cells.neutrophil?.alive) {
        return err('The Neutrophil is regenerating and cannot act yet.');
      }
      if (ck === 'eosinophil' && !g.cells.eosinophil?.alive) {
        return err('The Eosinophil is regenerating and cannot act yet.');
      }
      const c = g.cells[ck as string];
      if (!c) return err('B-Cell is stationary.');
      if (c.zone === 'hub') return err('Already at the bloodstream hub.');
      c.zone = 'hub';
      c.lane = null;
      c.organ = null;
      c.step = 0;
      spend(g, ck);
      pushLog(g, `<b>${cname(ck as string)}</b> recalled to the bloodstream.`);
      return ok();
    }
    case 'produce': {
      if (g.fx && g.fx.noProduce)
        return err('No antibodies can be made this turn (immunosuppression).');
      const f = a.family as AbPoolKey;
      if (!f || (!FAM_KEYS.includes(f as never) && f !== 'X')) {
        return err('Choose which antigen class to make antibodies against.');
      }
      if (!canProduceFam(g, f)) {
        return err(
          'You have not found the matching B-cell clone for this new antigen yet. Use CLONAL SELECTION first.',
        );
      }
      const cap = capFam(g, f);
      if ((g.ab[f] ?? 0) >= cap) return err(`Your ${f} antibody store is full (${cap}).`);
      const made = Math.min(rateForFam(g, f), cap - (g.ab[f] ?? 0));
      g.ab[f] = (g.ab[f] ?? 0) + made;
      g.made[f] = (g.made[f] ?? 0) + 1;
      spend(g, 'bcell');
      // One literal per sentence, so the catalogue holds each (queue Q8; FINDINGS #53): a message
      // composed into a variable first is one the extractor cannot follow.
      if (g.made[f] === AFFINITY_AT) {
        pushLog(
          g,
          `<b>B-Cell</b> produced ${made} <b>${f}</b> antibod${made === 1 ? 'y' : 'ies'} (${g.ab[f]}/${cap}). <b>AFFINITY MATURATION</b> — repeated practice against ${f} has improved your antibodies. You now make one extra per action.`,
          'good',
        );
      } else {
        pushLog(
          g,
          `<b>B-Cell</b> produced ${made} <b>${f}</b> antibod${made === 1 ? 'y' : 'ies'} (${g.ab[f]}/${cap}).`,
          'good',
        );
      }
      return ok();
    }
    case 'outbreakGuess':
    case 'outbreakLab':
    case 'outbreakProtect':
    case 'outbreakTrace':
      return outbreakMeasure(g, a);
    case 'clonalSelection': {
      // Find the ONE B-cell clone that fits a brand-new antigen.
      if (!g.novelSeen) return err('There is no unknown antigen to search for.');
      if (g.cloneFound) return err('You have already found the clone.');
      // A PRIMARY RESPONSE TAKES TIME (queue Q49): in an outbreak of a germ new to this body, the
      // search goes one step a turn, so the first antibodies come days after it arrives.
      const slow = g.outbreak?.arrivals.some((x) => x.novel) === true;
      if (slow && g.cloneTurn === g.turn)
        return err('Your B-Cells have searched this turn. The search goes on next turn.');
      if (apNow(g) < 1) return err('No Action Points.');
      spendAP(g, g._actingPid, 1);
      if (slow) g.cloneTurn = g.turn;
      g.clone += 1;
      if (g.clone >= CLONE_COST) {
        g.cloneFound = true;
        pushLog(
          g,
          `<b>CLONAL SELECTION COMPLETE.</b> Out of millions of B-cells, you found the ONE whose receptor fits this new antigen — and cloned it. You can now make antibodies against the unknown pathogen. <i>This search is exactly why the first response to a new germ takes days.</i>`,
          'good',
        );
      } else {
        pushLog(
          g,
          `B-Cells searching for a matching clone… ${g.clone}/${CLONE_COST}. Your body is sifting millions of random receptors for one that fits.`,
        );
      }
      return ok();
    }
    case 'vaccinate': {
      const dz = a.disease as string;
      if (g.difficulty === 'training') {
        return err(
          'On Easy, immunity comes from SURVIVING an infection — beat a disease and your body remembers it. Vaccines come into play on Normal and Hard.',
        );
      }
      if (!dz) return err('Pick a disease to develop a vaccine against.');
      if (!g.seen[dz])
        return err('You cannot vaccinate against something your body has never seen.');
      // NO VACCINE AGAINST A VENOM (queue Q11; Shantanu, 30 September 2026, on FINDINGS #55's second
      // question, "do whatever is scientifically accurate"): venom acts in minutes, even a remembered
      // response takes days to make antibodies, and no vaccine against one is licensed for people.
      if (cardNamed(dz)?.type === 'venom') {
        return err(
          'There is no vaccine against venom: it acts in minutes, and even a remembered response takes days. Only antivenom works.',
        );
      }
      // NO VACCINE EXISTS (queue Q49): an outbreak's disease no vaccine has been made against.
      if (g.outbreak?.arrivals.some((x) => x.dz === dz && x.noVaccine))
        return err(`There is no vaccine against ${dz} yet.`);
      if (g.memory[dz]) return err('You are already immune to that.');
      // THE WEAKENED BODY (queue Q31): transplant medicines and old age leave a body that cannot form
      // memory, so a vaccine does not take.
      if (conditionHas(g, 'noMemory'))
        return err('This body cannot form memory: a vaccine will not take.');
      const put = Math.max(1, Math.min((a.ap as number) || 1, apNow(g)));
      if (apNow(g) < 1) return err('No Action Points.');
      spendAP(g, g._actingPid, put);
      g.vaccine[dz] = (g.vaccine[dz] || 0) + put;
      if (g.vaccine[dz] >= VACCINE_COST) {
        g.memory[dz] = true;
        pushLog(
          g,
          `<b>VACCINE COMPLETE — ${dz}.</b> You now have memory cells for it WITHOUT ever having been ill. If it appears, your response will be immediate. <i>This is what a vaccine actually is: memory without the disease.</i>`,
          'good',
        );
      } else {
        pushLog(g, `Vaccine development — ${dz}: ${g.vaccine[dz]}/${VACCINE_COST} AP invested.`);
      }
      return ok();
    }

    /* ---------------- B4c: combat ---------------- */
    case 'neutralise': {
      const iv = g.invaders.find((x) => x.id === a.invaderId);
      if (!iv) return err('No target.');
      if (iv.type === 'venom') {
        return err(
          "Antibodies can't neutralise venom — it acts far too fast for your B-cells to respond. You need ANTIVENOM (a dose you have, or one you order).",
        );
      }
      if (iv.ade) {
        return err(
          'Your antibodies do not neutralise this dengue serotype — they HELP it into your cells (ADE). Use the Monocyte, Neutrophil or NK Cell.',
        );
      }
      // A trypanosome may be attempted too (queue Q1, Kartik, 5 September 2026, option (a); FINDINGS
      // #4): antibodies do clear it from the blood, until it changes its coat, which is the roll below.
      const ok2 =
        iv.type === 'virus' ||
        iv.type === 'toxin' ||
        (iv.type === 'malaria' && (iv.stage === 'blood' || iv.stage === 'sporozoite')) ||
        (iv.type === 'parasite' && !!iv.variant);
      if (!ok2) return err('Antibodies cannot neutralise that.');
      if (iv.type === 'malaria' && iv.stage === 'liver') {
        return err('It is hiding inside liver cells — antibodies cannot reach it.');
      }
      if (iv.inMac) {
        return err(
          'It is living INSIDE your own macrophage — antibodies cannot reach inside your cells. A Killer T-Cell must activate the infected cell to destroy it.',
        );
      }
      const f = famOf(iv);
      if (f === 'X' && !g.cloneFound) {
        return err(
          'This antigen is BRAND NEW — no antibody you own fits it. Run CLONAL SELECTION to find the matching B-cell clone.',
        );
      }
      const held = g.ab[f] ?? 0;
      if (held < 1) {
        return err(
          `You have no ${f} antibodies. Antibodies are SPECIFIC — an antibody for another class will not fit ${iv.disease}.`,
        );
      }
      const apCost = iv.type === 'toxin' ? NEUTRALISE_TOXIN_AP : 1; // antitoxin is harder work
      // Captured BEFORE killInvader plants a fresh memory cell.
      const wasRemembered = memoryHit(g, iv.disease);
      if (!wasRemembered && apNow(g) < apCost) {
        return err(`Neutralising a toxin takes ${apCost} Action Points.`);
      }
      if (iv.variant && d6() <= 3) {
        // Reachable since queue Q1 (Kartik, 5 September 2026; FINDINGS #4): a trypanosome may be
        // attempted, and on a 1 to 3 its coat changes. Ported exactly, including that this branch
        // spends AP even for a remembered pathogen, where the success path below would not.
        g.ab[f] = held - 1;
        spendAP(g, g._actingPid, apCost);
        pushLog(
          g,
          `<b>${iv.disease}</b> changed its coat — your antibody no longer fits. (Antigenic variation: this is why it has no vaccine.)`,
          'bad',
        );
        return ok();
      }
      g.ab[f] = held - 1;
      killInvader(g, iv, 'antibody');
      if (wasRemembered) {
        pushLog(
          g,
          `Memory antibodies destroyed ${iv.disease} instantly — no Action Point spent.`,
          'good',
        );
      } else {
        spendAP(g, g._actingPid, apCost);
      }
      pushLog(
        g,
        `<b>${f}</b> antibody <b>neutralised</b> ${iv.disease}${apCost > 1 ? ` (${apCost} AP)` : ''}.`,
        'good',
      );
      return ok();
    }
    case 'antivenom': {
      // PASSIVE IMMUNITY — antibodies made in horses. Instant, borrowed, limited.
      const iv = antivenomTargets(g).find((x) => x.id === a.invaderId);
      if (!iv) return err('No venom in the body.');
      if (g.antivenom <= 0) return err('No antivenom left.');
      if (apNow(g) < ANTIVENOM_AP) return err(`Antivenom costs ${ANTIVENOM_AP} AP.`);
      g.antivenom -= 1;
      spendAP(g, g._actingPid, ANTIVENOM_AP);
      killInvader(g, iv, 'antivenom');
      pushLog(
        g,
        `<b>Antivenom</b> given — ${iv.disease} neutralised instantly. These are borrowed antibodies (made in horses): fast, but they do not last and your body learns nothing. ${g.antivenom} dose(s) left.`,
        'good',
      );
      return ok();
    }
    case 'orderAntivenom': {
      // Getting antivenom to the patient in time is a real problem in rural India.
      const put = Math.max(1, Math.min((a.ap as number) || 1, apNow(g)));
      if (apNow(g) < 1) return err('No Action Points.');
      spendAP(g, g._actingPid, put);
      g.avOrder = (g.avOrder || 0) + put;
      if (g.avOrder >= ANTIVENOM_ORDER) {
        g.avOrder = 0;
        g.antivenom += 1;
        pushLog(
          g,
          `<b>Antivenom delivered</b> — one more vial (${g.antivenom} in stock). Your body cannot make this: it is antibodies raised in horses, and it has to be <i>brought to you</i>. Antivenom shortages are a real and deadly problem in rural India.`,
          'good',
        );
      } else {
        pushLog(g, `Ordering antivenom… ${g.avOrder}/${ANTIVENOM_ORDER} AP.`);
      }
      return ok();
    }
    case 'strike': {
      const iv = g.invaders.find((x) => x.id === a.invaderId);
      if (!iv || !(iv.type === 'worm' || iv.type === 'parasite')) {
        return err(
          'Strike is for worms and protozoan parasites — the EUK targets too big to simply engulf.',
        );
      }
      if (ck === 'eosinophil' && !g.cells.eosinophil?.alive) {
        return err('The Eosinophil is spent — it degranulated and is regenerating.');
      }
      if (!iv.tagged)
        return err('Coat it with an antibody first — cells cannot grip an uncoated parasite.');
      const c = g.cells[ck as string];
      if (!c || !samePlace(iv, c)) return err('Move onto the target first.');
      if (!['macrophage', 'eosinophil'].includes(ck as string)) {
        return err(
          `Only the Eosinophil (${STRIKE_DAMAGE.eosinophil} damage) and the Monocyte (${STRIKE_DAMAGE.macrophage} damage) can strike a worm or parasite from the outside — the Neutrophil and NK Cell cannot.`,
        );
      }
      // the eosinophil is the specialist
      const dmg = ck === 'eosinophil' ? STRIKE_DAMAGE.eosinophil : STRIKE_DAMAGE.macrophage;
      const died = hurtInvader(g, iv, dmg, ck as string);
      // A targeted strike releases only a few granules — it does NOT wound the organ. Only a
      // full DEGRANULATION dumps enough toxic payload to scorch the surrounding tissue.
      spend(g, ck);
      if (died) pushLog(g, `<b>${cname(ck as string)}</b> killed the ${iv.disease}.`, 'good');
      else
        pushLog(
          g,
          `<b>${cname(ck as string)}</b> struck the ${iv.disease} for ${dmg} — ${iv.hp}/${iv.maxhp} left.`,
          '',
        );
      return ok();
    }
    case 'degranulate': {
      const iv = g.invaders.find((x) => x.id === a.invaderId);
      if (!iv || !(iv.type === 'worm' || iv.type === 'parasite')) {
        return err('Degranulate is for a worm or parasite.');
      }
      const e = g.cells.eosinophil;
      if (!e || !e.alive) return err('The Eosinophil already degranulated — it is regenerating.');
      if (!iv.tagged) return err('Coat it with an antibody first.');
      if (!samePlace(iv, e)) return err('Move the Eosinophil onto the target first.');
      if (apNow(g) < DEGRANULATE_AP)
        return err(
          `Degranulate takes ${DEGRANULATE_AP} Action Points — it's the eosinophil's whole payload.`,
        );
      // 3, the content's number, kills even a 3-HP worm in one turn
      const died = hurtInvader(g, iv, DEGRANULATE_DAMAGE, 'eosinophil');
      // THE BURN IS WHERE THE FIGHT IS (queue Q9, ruled by Shantanu on 5 September 2026; FINDINGS
      // #57): an eosinophil's granules damage the tissue they are released in, so the organ burns
      // only when the fight is in it, at branch step 0. Until Q9 it burned from anywhere on the branch.
      if (iv.zone === 'branch' && iv.step === 0 && iv.organ && g.organs[iv.organ]) {
        const org = g.organs[iv.organ];
        if (org) {
          org.hp = Math.max(0, org.hp - 1);
          org.clear = 0;
          pushLog(
            g,
            `The granule blast also burned the <b>${ORGANS[iv.organ].name}</b> — integrity ${org.hp}/${org.max}.`,
            'bad',
          );
          alsoHurts(g, iv.organ); // queue Q46
        }
      }
      // IMMUNE PRIVILEGE (queue Q28, Shantanu, 18 December 2026): the body holds back inflammation
      // in the eye, because inflammation scars it. A blast anywhere on the Eyes' branch scars them;
      // in the eye itself, at step 0, the burn above already has.
      else if (iv.zone === 'branch' && iv.organ === 'eyes' && g.organs.eyes) privilegeScar(g);
      e.alive = false;
      e.regenAt = g.turn + EOSINOPHIL_REGEN;
      e.zone = 'hub';
      e.lane = null;
      e.organ = null;
      e.step = 0;
      spendAP(g, g._actingPid, DEGRANULATE_AP);
      pushLog(
        g,
        `<b>Eosinophil DEGRANULATED</b> — a full toxic payload for ${DEGRANULATE_DAMAGE} damage (${DEGRANULATE_AP} AP). ${died ? `The ${iv.disease} is destroyed.` : `${iv.disease} at ${iv.hp}/${iv.maxhp}.`} The cell is spent and regenerates on turn ${e.regenAt}. <i>This is how eosinophils really kill worms — and why parasites cause tissue damage.</i>`,
        'good',
      );
      return ok();
    }
    case 'tag': {
      const iv = g.invaders.find((x) => x.id === a.invaderId);
      if (
        !iv ||
        iv.tagged ||
        !(iv.type === 'bacteria' || iv.type === 'worm' || iv.type === 'parasite')
      ) {
        return err('Pick an uncoated bacterium, worm or parasite.');
      }
      if (!attackable(iv)) return err('Cannot reach it in the bloodstream.');
      if (iv.inMac)
        return err('It is hiding INSIDE your own macrophage — an antibody cannot get in there.');
      const f = famOf(iv);
      if (f === 'X' && !g.cloneFound) {
        return err('Brand-new antigen — no antibody fits it yet. Run CLONAL SELECTION first.');
      }
      const heldForTag = g.ab[f] ?? 0;
      if (heldForTag <= 0) {
        return err(
          `You have no ${f} antibodies. Antibodies are SPECIFIC — the wrong class will not stick to ${iv.disease}.`,
        );
      }
      g.ab[f] = heldForTag - 1;
      iv.tagged = true;
      if (memoryHit(g, iv.disease)) {
        pushLog(g, `Memory antibodies coated ${iv.disease} instantly — free.`, 'good');
      } else {
        spend(g, 'bcell');
      }
      if (iv.type === 'worm')
        pushLog(
          g,
          `Antibodies <b>coated</b> the ${iv.disease}. Cells can now grip it — the Eosinophil hits hardest.`,
          'good',
        );
      else pushLog(g, `Antibody <b>coated</b> ${iv.disease}.`, 'good');
      return ok();
    }
    case 'engulf': {
      const iv = macrophageEatable(g).find((x) => x.id === a.invaderId);
      if (!iv) return err('Nothing edible here.');
      let died = true;
      if (iv.type === 'fungus' || iv.type === 'parasite')
        died = hurtInvader(g, iv, 1, 'macrophage');
      else killInvader(g, iv, 'macrophage');
      present(g, 1);
      const m = g.cells.macrophage;
      if (m && m.freeEngulf) m.freeEngulf = false;
      else spend(g, 'macrophage');
      if (died) pushLog(g, `<b>Monocyte</b> engulfed ${iv.disease}.`, 'good');
      else
        pushLog(
          g,
          `<b>Monocyte</b> chipped the ${iv.disease} — ${iv.hp}/${iv.maxhp} left. Fungi are tough; a Neutrophil NET kills them outright.`,
          'good',
        );
      return ok();
    }
    case 'memoryKill': {
      const iv = g.invaders.find((x) => x.id === a.invaderId);
      if (!iv) return err('No such pathogen.');
      if (!iv.remembered)
        return err(
          'Your body has no memory of this one yet — you must beat it the hard way first.',
        );
      if (!attackable(iv)) return err('Cannot reach it in the bloodstream yet.');
      // Hard: the secondary response is fast but still costs 1 AP. Training/Normal: free.
      if (g.difficulty === 'hard') {
        if (apNow(g) < MEMORY_RESPONSE_AP_HARD)
          return err(
            `Need ${MEMORY_RESPONSE_AP_HARD} Action Point for the memory response on Hard.`,
          );
        spendAP(g, g._actingPid, MEMORY_RESPONSE_AP_HARD);
      }
      killInvader(g, iv, 'memory');
      pushLog(
        g,
        `<b>Memory response</b> destroyed ${iv.disease} — recognised and cleared at once.${g.difficulty === 'hard' ? ' (1 AP)' : ' (free)'}`,
        'good',
      );
      return ok();
    }
    case 'snipe': {
      const iv = snipeTargets(g).find((x) => x.id === a.invaderId);
      if (!iv) return err('No hidden pathogen in range.');
      killInvader(g, iv, 'tcell');
      spend(g, 'tcell');
      pushLog(g, `<b>Killer T-Cell</b> sniped hidden ${iv.disease}.`, 'good');
      return ok();
    }
    case 'net': {
      const n = g.cells.neutrophil;
      if (!n || !n.alive) return err('Neutrophil regenerating.');
      if (n.zone === 'hub') return err('Move onto a swarm first.');
      const here = netTargets(g);
      if (!here.length) {
        return err(
          'Nothing here a NET can catch — a NET holds living microbes outside your cells, but toxins and venom are not alive, and worms and protozoa are far too big.',
        );
      }
      here.forEach((iv) => killInvader(g, iv, 'net'));
      // IMMUNE PRIVILEGE (queue Q28): a NET cast on the Eyes' branch inflames the eye, and scars it.
      if (n.zone === 'branch' && n.organ === 'eyes' && g.organs.eyes) privilegeScar(g);
      present(g, 1);
      n.alive = false;
      n.spentAt = g.turn;
      n.regenAt = g.turn + NEUTROPHIL_REGEN * conditionTimes(g, 'neutrophilWait');
      n.zone = 'hub';
      n.lane = null;
      n.organ = null;
      n.step = 0;
      spend(g, 'neutrophil');
      pushLog(g, `<b>Neutrophil NET</b> cleared ${here.length} invader(s) — spent.`, 'good');
      return ok();
    }
    case 'activate':
      return err(
        'The Helper T-Cell works by contact, not orders — stand it WITH the B-Cell or Killer T-Cell.',
      );
    case 'nkkill': {
      // NK CELL — innate: fast and needs no antigen, but NOT precise (d6 >= NK_HITS).
      if (!g.flags.nkCell) return err('NK Cell is not in play.');
      const iv = nkTargets(g).find((x) => x.id === a.invaderId);
      if (!iv) return err('No infected cell within NK range.');
      const roll = d6();
      spend(g, 'nk');
      g.lastRoll = { cell: 'nk', face: roll, hit: roll >= NK_HITS };
      if (roll >= NK_HITS) {
        killInvader(g, iv, 'nk');
        present(g, 1);
        pushLog(
          g,
          `<b>NK Cell</b> rolled ${roll} — destroyed the infected cell holding ${iv.disease}. Innate: no antigen needed.`,
          'good',
        );
      } else {
        pushLog(
          g,
          `<b>NK Cell</b> rolled ${roll} — missed. Innate killing is fast but imprecise; the Killer T-Cell never misses.`,
          'bad',
        );
      }
      return ok();
    }

    /* ---------------- B4d: residents ---------------- */
    case 'resmove': {
      // A resident patrols ITS OWN branch and never leaves the organ.
      if (!g.flags.residentMove) return err('Residents cannot move.');
      const r = g.residents[a.organ as string];
      if (!r) return err('No such organ.');
      const L = branchLen(a.organ as OrganKey);
      const ns = a.step as number;
      if (ns < 0 || ns > L) return err("Outside this organ's tissue.");
      if (Math.abs(ns - r.step) !== 1) return err('A resident moves one step at a time.');
      r.step = ns;
      spend(g, `res_${a.organ as string}`);
      pushLog(
        g,
        `The <b>${RESIDENT_NAME[a.organ as OrganKey] || 'resident macrophage'}</b> moved to ${ORGANS[a.organ as OrganKey].name} ${ns === 0 ? 'tissue' : `branch ${ns}`}.`,
      );
      return ok();
    }
    case 'resrecall': {
      // A RESIDENT RETURNS TO ITS ORGAN (queue Q6, Kartik, 5 September 2026; FINDINGS #5). It steps
      // forward onto its branch to intercept, and Recall brings it back to its organ box, step 0, in
      // one move for one Action Point, where `resmove` would take a point a step. A move, so undoable.
      if (!g.flags.residentMove) return err('Residents cannot move.');
      const r = g.residents[a.organ as string];
      if (!r) return err('No such organ.');
      if (r.infectedBy) {
        return err(
          'This resident has a parasite living inside it, so it cannot move until you kill the parasite.',
        );
      }
      if (r.step === 0) return err('The resident is already in its organ.');
      r.step = 0;
      spend(g, `res_${a.organ as string}`);
      pushLog(
        g,
        `The <b>${RESIDENT_NAME[a.organ as OrganKey] || 'resident macrophage'}</b> returned to the ${ORGANS[a.organ as OrganKey].name}.`,
      );
      return ok();
    }
    case 'resengulf': {
      // The resident engulfs one germ where it stands — FREE, once per turn.
      const r = g.residents[a.organ as string];
      if (!r) return err('No such organ.');
      if (r.infectedBy) {
        return err(
          "This resident has a parasite living inside it — it can't eat anything until you kill the parasite.",
        );
      }
      if (r.ate)
        return err(
          `The ${RESIDENT_NAME[a.organ as OrganKey] || 'resident'} has already engulfed this turn.`,
        );
      const list = residentEatable(g, a.organ as OrganKey);
      const iv = list.find((x) => x.id === a.invaderId) || list[0];
      if (!iv)
        return err(
          'Nothing to engulf where it stands — move it onto a virus or a coated bacterium first.',
        );
      killInvader(g, iv, 'resident');
      present(g, 1);
      r.ate = true; // free
      pushLog(
        g,
        `<b>${RESIDENT_NAME[a.organ as OrganKey]}</b> engulfed ${iv.disease} in the ${ORGANS[a.organ as OrganKey].name}.`,
        'good',
      );
      return ok();
    }
    case 'nodeengulf': {
      // THE NODE'S OWN MACROPHAGE (queue Q26, Shantanu, 17 December 2026; docs/DEVIATIONS.md #26).
      // It eats one germ settled in its node, free, once a turn, and never leaves the node.
      const node = g.nodes ? g.nodes[a.lane as string] : undefined;
      if (!node) return err('There is no lymph node there.');
      if (node.hp <= 0) {
        return err('This lymph node is wrecked, and its macrophages with it, until it recovers.');
      }
      if (node.ate)
        return err(
          `The ${LYMPH_NODES.resident} has already engulfed in this lymph node this turn.`,
        );
      const list = nodeEatable(g, a.lane as string);
      const iv = list.find((x) => x.id === a.invaderId) || list[0];
      if (!iv) {
        return err(
          'Nothing it can engulf in this lymph node: it eats a virus or a coated bacterium.',
        );
      }
      killInvader(g, iv, 'resident');
      present(g, 1);
      node.ate = true; // free
      pushLog(
        g,
        `The <b>${LYMPH_NODES.resident}</b> engulfed ${iv.disease} in the lymph node of the ${ROUTES[a.lane as RouteKey].name} route.`,
        'good',
      );
      return ok();
    }
    default:
      break;
  }
  return err('Unknown action.');
}

/* ------------------------------------------------------------------ *
 * draw — B4a, but long enough to deserve its own function
 * ------------------------------------------------------------------ */

function actionDraw(g: GameState, a: Action): ActionResult {
  if (g.multiplayer && a.pid !== g.captain)
    return err('Only the captain draws the next infection.');
  if (g.phase !== 'infection' || g.drawn) return err('Not ready to draw.');

  // THE TURN'S ARRIVALS, WRITTEN (queue Q13, Shantanu, 2 October 2026; docs/DEVIATIONS.md #13).
  // A game may be handed its first turns: on such a turn exactly the diseases written for it
  // arrive, in their order. No die is rolled for how many, none for a disease met before, the deck
  // is not touched, and the worm cap swaps nothing: a written turn is exact. Everything after the
  // placing is the draw's own. A game with nothing written never reaches any of this.
  const written = g.written ? g.written[g.turn - 1] : undefined;
  let nSpawn = written ? written.length : spawnCount(g);
  // A BROKEN BARRIER ON HARD (queue Q21, Shantanu, 17 December 2026): while the Skin is damaged,
  // one more infection may arrive, on a roll of 1. Only rolled where a barrier is in the game and
  // broken, so a game without one rolls exactly the dice it always did.
  if (
    !written &&
    g.difficulty === 'hard' &&
    g.turn <= g.maxTurn &&
    barrierBroken(g) &&
    d6() === 1
  ) {
    nSpawn += 1;
    // Which barrier let it in (queue Q24, Q25, Q47): the Skin, the Gut, the tract, the mouth or
    // the throat, the first damaged. Until Q47 a damaged mouth was said to be the tract.
    if (damaged(g, 'skin')) pushLog(g, `The broken skin lets one more infection in.`, 'bad');
    else if (damaged(g, 'gut')) pushLog(g, `The damaged gut lets one more infection in.`, 'bad');
    else if (damaged(g, 'tract'))
      pushLog(g, `The inflamed tract lets one more infection in.`, 'bad');
    else if (damaged(g, 'mouth')) pushLog(g, `The sore mouth lets one more infection in.`, 'bad');
    else pushLog(g, `The sore throat lets one more infection in.`, 'bad');
  }
  if (g.turn > g.maxTurn) nSpawn = 0; // after the onslaught window, no NEW infections arrive

  // POST-WINDOW: if the body is already clear that is a win right now. Otherwise mark the draw
  // done with a sentinel so the player can still enter command phase and mop up.
  if (nSpawn === 0 && g.turn > g.maxTurn) {
    if (g.everInfected && g.invaders.length === 0) {
      g.won = true;
      pushLog(g, `Every infection faced and the body is completely clear — you win!`, 'good');
      return { ok: true, frames: [{ label: 'Victory', dice: null, view: viewState(g) }] };
    }
    g.drawn = { dz: '(mop-up)', __sentinel: true };
    g.drawnList = [];
    return ok();
  }

  g.drawnList = [];
  // AN OUTBREAK'S EVENTS (queue Q48) fall as the turn's draw begins.
  if (g.outbreak) outbreakEvents(g, g.outbreak);
  // AND WHAT THE PLAYER DID ABOUT IT (queue Q50): the lab's answer, the time it takes to name it
  // anyway, the contacts traced; then its arrival on top of the turn's other infections.
  if (g.outbreak?.response) responseAtDraw(g, g.outbreak, g.outbreak.response);
  if (g.outbreak && !written) for (const a of g.outbreak.arrivals) if (a.onTop) arriveOnTop(g, a);

  // The novel pathogen breaks in on its scheduled turn, on top of the normal spawns.
  if (g.flags.tierB && g.novelTurn === g.turn && !g.novelSeen) {
    const c = DECK_MASTER.find((x) => x.novel);
    if (c) {
      const nv = makeInvader(g, c);
      nv.novel = true;
      g.invaders.push(nv);
      g.novelSeen = true;
      g.seen[c.dz] = true;
      g.drawn = c;
      pushLog(
        g,
        `<b>⚠ A PATHOGEN NOBODY HAS EVER SEEN.</b> Your antibodies do not fit it — not one of them. Your innate cells (Monocyte, Neutrophil, NK) still work and must hold the line, while your B-Cells search millions of receptors for the ONE clone that matches. <i>This is what a new pandemic feels like from inside a body.</i>`,
        'bad',
      );
    }
  }

  for (let k = 0; k < nSpawn; k += 1) {
    let c: Card | null | undefined;
    // AN OUTBREAK (queue Q48): on a turn not written, a slot is one of its diseases, by its chance
    // for the turn; else an ordinary draw, by the background chance; else quiet. One roll a slot.
    const pick = g.outbreak && !written ? outbreakSlot(g, g.outbreak) : 'ordinary';
    if (pick === null) continue;
    if (pick !== 'ordinary') c = pick;
    const known = written || pick !== 'ordinary' ? [] : Object.keys(g.seen);
    if (g.turn <= g.maxTurn && known.length && Math.random() < REINFECT_PC) {
      // A card that comes only from the mother (queue Q30) never comes back, nor an outbreak's.
      const pool = known.filter(
        (dz) =>
          dz !== 'Pathogen X' &&
          !MOTHER.cards[dz]?.only &&
          !g.outbreak?.arrivals.some((a) => a.dz === dz),
      );
      if (pool.length) {
        const dz = pool[Math.floor(Math.random() * pool.length)];
        c = cardNamed(dz ?? '') || null;
      }
    }
    if (written) c = cardNamed(written[k] ?? '');
    if (!c) {
      if (!g.deck.length) g.deck = shuffle(g.discard.splice(0));
      c = g.deck.pop() as unknown as Card | undefined;
      if (c) g.discard.push(c as never);
    }
    if (!written && pick === 'ordinary') c = respectWormCap(g, c ?? undefined); // at most 1 worm a turn, 2 a game
    if (!c) continue; // capped and nothing else to send: a quiet slot

    // FROM MOTHER TO BABY (queue Q30): on the mother's written turns, her cards come her way.
    const fromMother =
      written && g.mother && g.turn <= g.mother ? MOTHER.cards[c.dz]?.route : undefined;
    const iv = makeInvader(g, c, fromMother);
    if (iv.type === 'worm') noteWorm(g);
    // NEW TO THIS BODY (queue Q49): an outbreak's disease the body has never met needs its clone
    // found before any antibody fits it, as the novel pathogen does: the first response is slow.
    if (g.outbreak?.arrivals.some((x) => x.dz === c.dz && x.novel)) {
      iv.novel = true;
      g.novelSeen = true;
    }
    // DAMAGED EYES (queue Q28, Shantanu, 18 December 2026): a new infection arrives unseen, face
    // down, unless the body's memory knows it, which needs no eyes.
    if (eyesDamaged(g) && !(memoryHit(g, c.dz) && c.type !== 'venom')) iv.unseen = true;
    // AN OUTBREAK NOBODY HAS NAMED YET (queue Q48): until its disease is identified, it arrives as
    // an unknown infection, and a cell that stands with it names it, as with damaged eyes.
    const unknown =
      g.outbreak !== undefined &&
      outbreakUnnamed(g, g.outbreak, c.dz) &&
      !(memoryHit(g, c.dz) && c.type !== 'venom');
    if (unknown) {
      iv.unseen = true;
      iv.unknown = true;
    }
    g.invaders.push(iv);
    g.everInfected = true;
    const shown = iv.unseen
      ? ({ ...c, unseen: true, ...(unknown ? { unknown: true } : {}) } as Card)
      : c;
    if (k === 0) g.drawn = shown;
    g.drawnList?.push(shown);
    // Met, but not identified (queue Q28): an unseen germ is in the body, so it may come back, but
    // nobody can vaccinate against what they cannot tell. It is `true` once a cell has seen it.
    g.seen[c.dz] = g.seen[c.dz] === true || !iv.unseen;
    if (c.novel) {
      g.novelSeen = true;
      iv.novel = true;
    }
    // The entry line, one literal per sentence (queue Q8). Nothing between here and the draw
    // changes the card's name, its route or the invader's organ, so it reads what it always read.
    // The body's own flora (queue Q27) came through no door, and its line says so.
    if (unknown) pushLog(g, `An unknown infection entered. Nobody yet knows what it is.`, 'big');
    else if (iv.unseen)
      pushLog(
        g,
        `An unseen infection entered. With your eyes damaged, you cannot see what it is.`,
        'big',
      );
    else if (iv.mother === 'placenta')
      pushLog(
        g,
        `Infection: <b>${c.dz}</b> passed from the mother to the baby, across the placenta.`,
        'big',
      );
    else if (iv.mother)
      pushLog(
        g,
        `Infection: <b>${c.dz}</b> passed from the mother to the baby during birth.`,
        'big',
      );
    else if (iv.flora)
      pushLog(
        g,
        `Infection: <b>${c.dz}</b> got out of place. It lives harmlessly on your own body.`,
        'big',
      );
    // A worm that heads for a lymph node (Filariasis, queue Q26) has no organ to burrow into: its
    // arrival is said as any other's.
    else if (c.type === 'worm' && iv.organ)
      pushLog(
        g,
        `<b>${c.dz}</b> entered via the ${ROUTES[c.lane].name} and is burrowing into the ${ORGANS[iv.organ as OrganKey].name}. Coat it, then the Eosinophil strikes.`,
        'big',
      );
    else pushLog(g, `Infection: <b>${c.dz}</b> entered via the ${ROUTES[c.lane].name}.`, 'big');

    // SECONDARY RESPONSE — memory is DISEASE-SPECIFIC. It does not fill the shared class pool
    // (that would let you spend it on any pathogen of the class). Instead it marks THIS
    // pathogen as one your body already knows how to destroy.
    // Never for a venom (queue Q11), whatever memory an older game carries: an antivenom kill granted
    // it before queue Q4, and a vaccine before Q11.
    if (memoryHit(g, c.dz) && c.type !== 'venom') {
      iv.remembered = true;
      const costTxt =
        g.difficulty === 'hard'
          ? 'Destroying it costs just <b>1 Action Point</b> and no antibody — the fast secondary response.'
          : 'Destroying it is <b>free</b> — memory cells handle it at once.';
      pushLog(
        g,
        `<b>MEMORY RESPONSE.</b> Your body has met ${c.dz} before, so memory cells recognise it instantly. ${costTxt} <i>This is why you only get chickenpox once — and it works only on ${c.dz}, not on other germs of the same type.</i>`,
        'good',
      );
    }
  }

  // The last written turn has been placed: the game is an ordinary one from here, state and all.
  if (written && g.written && g.turn >= g.written.length) {
    delete g.written;
    delete g.mother;
  }
  // Every slot may have been skipped by the worm cap — the turn must still be playable.
  if (!g.drawn) g.drawn = { dz: '(no new infection)', __sentinel: true };
  return ok();
}

/** Whether an outbreak's disease is yet to be identified, by a cell or on a later turn (Q48). */
function outbreakUnnamed(g: GameState, o: Outbreak, dz: string): boolean {
  // Once a cell has named it, it is known: what arrives after is named too.
  if (g.seen[dz] === true) return false;
  // Named by the player's doctors (queue Q50), and by nothing else.
  if (o.response && o.response.dz === dz) return !o.response.named;
  return o.events.some((e) => e.kind === 'reveal' && e.dz === dz && e.turn > g.turn);
}

/**
 * One slot of an outbreak's turn (queue Q48): one of its diseases, by its chance this turn, unless
 * it has been stopped; else `'ordinary'`, by the background chance; else `null`, a quiet slot.
 */
function outbreakSlot(g: GameState, o: Outbreak): Card | 'ordinary' | null {
  const r = Math.random();
  let at = 0;
  for (const a of o.arrivals) {
    if (a.onTop) continue; // rolled once a turn on its own (queue Q50)
    const stopped = o.events.some((e) => e.kind === 'stop' && e.dz === a.dz && e.turn <= g.turn);
    if (stopped) continue;
    at += a.chance[g.turn - 1] ?? 0;
    if (r < at) return cardNamed(a.dz) ?? null;
  }
  return r < at + (1 - at) * o.background ? 'ordinary' : null;
}

/** Whether an outbreak's disease no longer arrives: stopped by an event, or by contacts traced. */
function outbreakStopped(g: GameState, o: Outbreak, dz: string): boolean {
  if (o.events.some((e) => e.kind === 'stop' && e.dz === dz && e.turn <= g.turn)) return true;
  const r = o.response;
  return r !== undefined && r.dz === dz && r.traceStop !== undefined && g.turn >= r.traceStop;
}

/**
 * AN ARRIVAL ON TOP (queue Q50; docs/DEVIATIONS.md #50): once a turn, by its own roll, beside the
 * turn's other infections and not in place of one. Protecting the hospital multiplies the chance.
 * Where `at` names a step of an organ's branch it arrives there: Nipah, nine days after it was
 * caught, is already near the brain when anyone falls ill.
 */
function arriveOnTop(g: GameState, a: Outbreak['arrivals'][number]): void {
  const o = g.outbreak;
  if (!o) return;
  const r = o.response?.dz === a.dz ? o.response : undefined;
  const base = a.chance[g.turn - 1] ?? 0;
  const times = r?.protected ? r.protectTimes : 1;
  const traced = r?.traceStop !== undefined && g.turn >= r.traceStop;
  // What the measures spared, as an expected count: the chance they took away this turn.
  if (r && base > 0) r.prevented = (r.prevented ?? 0) + (traced ? base : base * (1 - times));
  if (outbreakStopped(g, o, a.dz)) return;
  if (!(Math.random() < base * times)) return;
  const c = cardNamed(a.dz);
  if (!c) return;
  const iv = makeInvader(g, c);
  // Already inside the body's cells (queue Q50): it arrives hidden, as a hidden pathogen does.
  if (a.insideCells) iv.type = 'hidden';
  if (a.at) {
    iv.zone = 'branch';
    iv.organ = a.at.organ;
    iv.step = a.at.step;
    iv.forced = null;
  }
  if (a.novel) {
    iv.novel = true;
    g.novelSeen = true;
  }
  const unknown = outbreakUnnamed(g, o, c.dz);
  if (unknown) {
    iv.unseen = true;
    iv.unknown = true;
  }
  g.invaders.push(iv);
  g.everInfected = true;
  const shown = unknown ? ({ ...c, unseen: true, unknown: true } as Card) : c;
  if (!g.drawn) g.drawn = shown;
  g.drawnList?.push(shown);
  g.seen[c.dz] = g.seen[c.dz] === true || !unknown;
  if (unknown) pushLog(g, `An unknown infection entered. Nobody yet knows what it is.`, 'big');
  else pushLog(g, `Infection: <b>${c.dz}</b> entered via the ${ROUTES[c.lane].name}.`, 'big');
}

/** The outbreak's disease is named (queue Q50): every infection of it is seen, and so is it. */
function nameOutbreak(
  g: GameState,
  r: NonNullable<Outbreak['response']>,
  how: 'guess' | 'lab' | 'time',
): void {
  r.named = true;
  r.namedTurn = g.turn;
  r.namedHow = how;
  g.invaders.forEach((iv) => {
    if (iv.unseen && iv.disease === r.dz) {
      delete iv.unseen;
      delete iv.unknown;
    }
  });
  g.seen[r.dz] = true;
  pushLog(g, `The infection has been identified: <b>${r.dz}</b>.`, 'good');
}

/** At the draw (queue Q50): the lab's answer, or naming in time; and contacts traced take hold. */
function responseAtDraw(g: GameState, o: Outbreak, r: NonNullable<Outbreak['response']>): void {
  if (!r.named && r.labTurn !== undefined && g.turn > r.labTurn) nameOutbreak(g, r, 'lab');
  else if (!r.named && g.turn >= r.nameBy) nameOutbreak(g, r, 'time');
  if (
    r.traceStop === g.turn &&
    !o.events.some((e) => e.kind === 'stop' && e.dz === r.dz && e.turn <= g.turn)
  )
    pushLog(g, `<b>${r.dz}</b> no longer arrives: the chain of infection has been cut.`, 'good');
}

/**
 * THE PLAYER'S RESPONSE TO AN OUTBREAK (queue Q50; Shantanu, 23 December 2026). Each costs Action
 * Points, as the scenario says:
 *  - name the germ from its suspects: a right guess names it now; a wrong one rules that suspect
 *    out; one guess a turn;
 *  - send samples to the lab: it is named, for certain, at the next turn's draw;
 *  - protect the hospital, once it is named: its chance of arriving is multiplied down;
 *  - trace contacts, once it is named: it stops arriving a set number of turns later.
 * Naming it does not hurry the B-Cells' search: that is the body's, not the doctors'.
 */
function outbreakMeasure(g: GameState, a: Action): ActionResult {
  const r = g.outbreak?.response;
  if (!r) return err('There is no outbreak to respond to.');
  const pay = (n: number): ActionResult | null => {
    if (apNow(g) < n) return err('Not enough Action Points.');
    if (n > 0) spendAP(g, g._actingPid, n);
    return null;
  };
  switch (a.action) {
    case 'outbreakGuess': {
      const s = a.suspect as string;
      if (r.named) return err('That has been done already.');
      if (!r.suspects.includes(s) || r.ruledOut.includes(s))
        return err('That is not one of the suspects.');
      if (r.guessedTurn === g.turn)
        return err('You have guessed this turn. You may guess again next turn.');
      const no = pay(r.cost.guess);
      if (no) return no;
      r.guessedTurn = g.turn;
      if (s === r.answer) nameOutbreak(g, r, 'guess');
      else {
        r.ruledOut.push(s);
        pushLog(g, `That is not it. You may guess again next turn.`, 'bad');
      }
      return ok();
    }
    case 'outbreakLab': {
      if (r.named || r.labTurn !== undefined) return err('That has been done already.');
      const no = pay(r.cost.lab);
      if (no) return no;
      r.labTurn = g.turn;
      pushLog(g, `Samples are on their way to the lab. The answer comes next turn.`, 'good');
      return ok();
    }
    case 'outbreakProtect': {
      if (!r.named) return err('Name the germ first.');
      if (r.protected) return err('That has been done already.');
      const no = pay(r.cost.protect);
      if (no) return no;
      r.protected = true;
      pushLog(g, `The hospital is protected: fewer people catch it from here.`, 'good');
      return ok();
    }
    default: {
      if (!r.named) return err('Name the germ first.');
      if (r.traceStop !== undefined) return err('That has been done already.');
      const no = pay(r.cost.trace);
      if (no) return no;
      r.traceStop = g.turn + r.traceAfter;
      pushLog(
        g,
        `Contacts are being traced and kept apart: <b>${r.dz}</b> stops arriving in ${r.traceAfter} turns.`,
        'good',
      );
      return ok();
    }
  }
}

/** An outbreak's events for this turn (queue Q48): a disease named, or stopped. */
function outbreakEvents(g: GameState, o: Outbreak): void {
  for (const e of o.events) {
    if (e.turn !== g.turn) continue;
    if (e.kind === 'reveal') {
      g.invaders.forEach((iv) => {
        if (iv.unseen && iv.disease === e.dz) {
          delete iv.unseen;
          delete iv.unknown;
        }
      });
      g.seen[e.dz] = true;
      pushLog(g, `The infection has been identified: <b>${e.dz}</b>.`, 'good');
    } else {
      pushLog(g, `<b>${e.dz}</b> no longer arrives: the chain of infection has been cut.`, 'good');
    }
  }
}

/** The Eyes lose 1 to their own inflammation (queue Q28, immune privilege). */
function privilegeScar(g: GameState): void {
  const org = g.organs.eyes;
  if (!org) return;
  org.hp = Math.max(0, org.hp - 1);
  org.clear = 0;
  pushLog(
    g,
    `Inflammation scarred the <b>${ORGANS.eyes.name}</b>, where the body tries to keep it calm: integrity ${org.hp}/${org.max}.`,
    'bad',
  );
}

export { viewState };
