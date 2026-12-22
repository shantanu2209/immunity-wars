/**
 * SCENARIOS (docs/LOOK_PLAN.md section 52, the second foundation).
 *
 * A scenario is content: a set start, set arrivals, its dice and its stars
 * (`packages/content/src/scenarios/scenarios.json`). The engine's part is that a game may be handed
 * what is already in the body (queue Q19) and its first turns (queue Q13). This file is the rest:
 *
 *  - `startScenario` makes the game, on the scenario's own dice, so that one scenario is the same
 *    game for everyone who plays it. Like the lesson it is a game on rails, and is not saved.
 *  - `scenarioStars` reads the stars off the game when it is over. A star is a reading of where the
 *    game ended, not a rule of play: nothing the engine does depends on it.
 */
import { MODES, type ScenarioDef, type ScenarioStar } from '@immunity-wars/content';

import { seededDice } from './lesson.js';
import { LocalSession, type LocalSessionOptions } from './local.js';
import { poolFor } from '@immunity-wars/session-core';
import type { ViewState } from './types.js';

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

function starMet(star: ScenarioStar, view: ViewState): boolean {
  const won = view['won'] === true;
  switch (star.kind) {
    case 'won':
      return won;
    case 'wonBy':
      return won && typeof view['turn'] === 'number' && view['turn'] <= star.turn;
    case 'organsWhole': {
      const organs = Object.values((view['organs'] ?? {}) as Record<string, Organ>);
      return organs.filter((o) => !o.failed && o.hp >= o.max).length >= star.atLeast;
    }
  }
}

/**
 * The stars, read when the game is over. Before that nothing is earned: a star for organs kept
 * whole is about where the game ended, not where it stands.
 */
export function scenarioStars(scenario: ScenarioDef, view: ViewState): ScenarioResult {
  const over = view['won'] === true || Boolean(view['lost']);
  const met = scenario.stars.map((s) => over && starMet(s, view));
  return { over, met, earned: met.filter(Boolean).length };
}
