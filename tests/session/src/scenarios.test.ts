/**
 * EVERY SCENARIO IS A GAME THE ENGINE MAKES (docs/LOOK_PLAN.md section 52, the second foundation).
 *
 * The content holds a scenario's names; where a placed invader may stand is the engine's to say
 * (queue Q19). So every scenario in the file is made here through the session the app uses,
 * against the real engine: what it places is in the body, what it writes for turn 1 arrives, and it
 * is the same game each time it is made. And the stars are read off a finished game, and only off
 * a finished one.
 *
 * Controls: pnpm ci:selftest scenario-placed-reaches-the-engine, queue-q19-placed-stands-where-put.
 */
import { SCENARIOS, type ScenarioDef } from '@immunity-wars/content';
import { scenarioStars, startScenario } from '@immunity-wars/session';
import { describe, expect, it } from 'vitest';

type Inv = { readonly disease: string; readonly step: number };
const invaders = (v: Readonly<Record<string, unknown>>): Inv[] => v['invaders'] as Inv[];

describe('every scenario is a game the engine makes', () => {
  it('there is at least one scenario to hold', () => {
    expect(SCENARIOS.length).toBeGreaterThan(0);
  });

  for (const s of SCENARIOS) {
    it(`"${s.id}": what it places is in the body, where it was put, and turn 1 brings what is written`, async () => {
      const session = startScenario(s);
      const begin = invaders(session.getView().game);
      expect(
        begin.map((x) => x.disease),
        `"${s.id}": WHAT A SCENARIO PLACED IS NOT IN THE BODY`,
      ).toEqual(s.placed.map((p) => p.dz));
      s.placed.forEach((p, i) => {
        if (p.step !== undefined) expect(begin[i]?.step, `"${s.id}", ${p.dz}`).toBe(p.step);
      });
      expect(session.onRails, 'a scenario is played on its own dice').toBe(true);
      const first = s.written[0];
      if (first) {
        expect(await session.sendAction({ action: 'draw' })).toMatchObject({ ok: true });
        const after = invaders(session.getView().game).map((x) => x.disease);
        for (const dz of first)
          expect(after, `"${s.id}": turn 1 did not bring ${dz}`).toContain(dz);
      }
    });

    it(`"${s.id}" is the same game each time it is made`, async () => {
      const play = async (): Promise<string> => {
        const session = startScenario(s);
        for (const action of ['draw', 'beginCommand', 'endCommand', 'draw'])
          await session.sendAction({ action } as never);
        return JSON.stringify(session.getView().game['invaders']);
      };
      expect(await play()).toEqual(await play());
    });
  }
});

describe('the stars', () => {
  const s: ScenarioDef = {
    id: 'held',
    mode: 'scenario',
    difficulty: 'training',
    seed: 1,
    placed: [{ dz: 'Cholera' }],
    written: [],
    stars: [{ kind: 'won' }, { kind: 'organsWhole', atLeast: 2 }, { kind: 'wonBy', turn: 10 }],
  };
  const organ = (hp: number, max = 3, failed = false) => ({ hp, max, failed });

  it('nothing is earned before the game is over', () => {
    const view = { won: false, lost: null, turn: 3, organs: { a: organ(3), b: organ(3) } };
    expect(scenarioStars(s, view)).toEqual({ over: false, met: [false, false, false], earned: 0 });
  });

  it('a win by turn 10 with two organs whole earns all three', () => {
    const view = {
      won: true,
      lost: null,
      turn: 9,
      organs: { a: organ(3), b: organ(3), c: organ(1) },
    };
    expect(scenarioStars(s, view)).toEqual({ over: true, met: [true, true, true], earned: 3 });
  });

  it('a late win with one organ whole earns one; a hurt or failed organ is not whole', () => {
    const view = {
      won: true,
      lost: null,
      turn: 12,
      organs: { a: organ(3), b: organ(2), c: organ(3, 3, true) },
    };
    expect(scenarioStars(s, view)).toEqual({ over: true, met: [true, false, false], earned: 1 });
  });

  it('a lost game earns no win, and may still earn whole organs', () => {
    const view = { won: false, lost: 'organs', turn: 6, organs: { a: organ(3), b: organ(3) } };
    expect(scenarioStars(s, view)).toEqual({ over: true, met: [false, true, false], earned: 1 });
  });
});
