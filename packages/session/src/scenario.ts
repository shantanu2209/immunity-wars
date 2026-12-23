/**
 * SCENARIOS (docs/LOOK_PLAN.md section 52, the second foundation).
 *
 * A scenario is content: a set start, set arrivals, its dice and its stars
 * (`packages/content/src/scenarios/scenarios.json`). The engine's part is that a game may be handed
 * what is already in the body (queue Q19) and its first turns (queue Q13). This file is the rest:
 *
 *  - `startScenario` makes the game, on the scenario's own dice, so that one scenario is the same
 *    game for everyone who plays it. Like the lesson it is a game on rails, and is not saved.
 *  - `watchHurt` keeps which organs were ever hurt, which the end of the game cannot say.
 *  - `scenarioStars` reads the stars off the game when it is over. A star is a reading of where the
 *    game ended, not a rule of play: nothing the engine does depends on it.
 */
import { MODES, type ScenarioDef, type ScenarioStar } from '@immunity-wars/content';

import { seededDice } from './lesson.js';
import { LocalSession, type LocalSessionOptions } from './local.js';
import { poolFor } from '@immunity-wars/session-core';
import type { OutbreakView, Session, ViewState } from './types.js';

type Organs = Record<string, { readonly hp?: unknown; readonly max?: unknown }>;

/** The organs below full integrity in a view. */
function hurtIn(view: ViewState | undefined, into: Set<string>): void {
  const organs = ((view as Record<string, unknown> | undefined)?.['organs'] ?? {}) as Organs;
  for (const [k, o] of Object.entries(organs))
    if (typeof o.hp === 'number' && typeof o.max === 'number' && o.hp < o.max) into.add(k);
}

/**
 * EVERY ORGAN THAT WAS EVER HURT, watched from the game's start (for the star `organNeverHurt`):
 * the engine keeps no history of an organ's integrity, and a hurt organ may recover, so the game's
 * end alone cannot say. Every view and every frame of a spread is read. Call it as the game starts.
 */
export function watchHurt(session: Session): () => ReadonlySet<string> {
  const hurt = new Set<string>();
  hurtIn(session.getView().game, hurt);
  session.subscribe((e) => {
    if (e.kind === 'view') hurtIn(e.view.game, hurt);
    else if (e.kind === 'burst') for (const f of e.frames) hurtIn(f.view, hurt);
  });
  return () => hurt;
}

/** The scenario's game, on its own dice. */
export function startScenario(
  scenario: ScenarioDef,
  opts: Omit<LocalSessionOptions, 'rails'> = {},
): LocalSession {
  return LocalSession.createGame(
    {
      difficulty: scenario.difficulty,
      // Made of what its mode plays (queue Q20). The content holds a scenario to a mode that exists.
      pool: poolFor(MODES.find((m) => m.id === scenario.mode)?.packs ?? ['core']),
      ...(scenario.placed.length ? { placed: scenario.placed } : {}),
      ...(scenario.written.length ? { written: scenario.written } : {}),
      ...(scenario.outbreak ? { outbreak: scenario.outbreak } : {}),
    },
    { ...opts, rails: { dice: seededDice(scenario.seed) } },
  );
}

/** What a finished game earned: each star met or not, in the scenario's order, and how many. */
export interface ScenarioResult {
  readonly over: boolean;
  readonly met: readonly boolean[];
  readonly earned: number;
}

type Organ = { readonly hp: number; readonly max: number; readonly failed?: boolean };

function starMet(
  star: ScenarioStar,
  view: ViewState,
  hurt: ReadonlySet<string>,
  outbreak: OutbreakView | undefined,
): boolean {
  const won = view['won'] === true;
  switch (star.kind) {
    case 'won':
      return won;
    case 'wonBy':
      return won && typeof view['turn'] === 'number' && view['turn'] <= star.turn;
    case 'organsWhole': {
      const organs = Object.values((view['organs'] ?? {}) as Record<string, Organ>);
      // Its words say a win (outbreaks.star.organsWhole), so it asks for one: a lost game's organs
      // are no measure of how well the body was kept.
      return won && organs.filter((o) => !o.failed && o.hp >= o.max).length >= star.atLeast;
    }
    case 'organNeverHurt': {
      const o = ((view['organs'] ?? {}) as Record<string, Organ>)[star.organ];
      return won && o !== undefined && !hurt.has(star.organ) && o.hp >= o.max;
    }
    case 'stoppedBy':
      // THE TOWN'S STAR (queue Q50): the chain cut, won or lost. Contacts traced on turn t stop it
      // from turn t + traceAfter: it is stopped "by turn n" when it arrives no more from turn n.
      return typeof outbreak?.traceStop === 'number' && outbreak.traceStop <= star.turn;
    case 'namedBy':
      // The town's (queue Q50): the germ named by the end of this turn, however it was named.
      return typeof outbreak?.namedTurn === 'number' && outbreak.namedTurn <= star.turn;
    case 'protected':
      return outbreak?.protected === true;
    case 'savedBoth':
      // The one star for both (queue Q50): the patient saved and the chain cut, in one game.
      return won && typeof outbreak?.traceStop === 'number' && outbreak.traceStop <= star.turn;
  }
}

/**
 * THE BADGES A FINISHED GAME EARNED (queue Q50): the ids of those it met, in the scenario's order.
 * Kept on the device by the shell, once each; nothing about them is sent anywhere.
 */
export function scenarioBadges(
  scenario: ScenarioDef,
  view: ViewState,
  outbreak?: OutbreakView,
): readonly string[] {
  const over = view['won'] === true || Boolean(view['lost']);
  if (!over || !outbreak) return [];
  const cut = (turn: number): boolean =>
    typeof outbreak.traceStop === 'number' && outbreak.traceStop <= turn;
  return (scenario.badges ?? [])
    .filter((b) => {
      switch (b.kind) {
        case 'namedFromClues':
          return outbreak.namedHow === 'guess' && outbreak.labTurn === null;
        case 'stoppedBy':
          return cut(b.turn);
        case 'savedBoth':
          return view['won'] === true && cut(b.turn);
      }
    })
    .map((b) => b.id);
}

/**
 * The stars, read when the game is over. Before that nothing is earned: a star for organs kept
 * whole is about where the game ended, not where it stands.
 */
export function scenarioStars(
  scenario: ScenarioDef,
  view: ViewState,
  hurt: ReadonlySet<string> = new Set(),
  outbreak?: OutbreakView,
): ScenarioResult {
  const over = view['won'] === true || Boolean(view['lost']);
  const met = scenario.stars.map((s) => over && starMet(s, view, hurt, outbreak));
  return { over, met, earned: met.filter(Boolean).length };
}
