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
import { scenarioBadges, scenarioStars, startScenario } from '@immunity-wars/session';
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
        // An outbreak's infections arrive unknown, so the screens are not told their name.
        if (s.outbreak)
          expect(after.length, `"${s.id}": turn 1 brought nothing`).toBe(
            begin.length + first.length,
          );
        else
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

  it('a lost game earns no win, and no whole organs: that star says "win with" (queue Q50)', () => {
    const view = { won: false, lost: 'organs', turn: 6, organs: { a: organ(3), b: organ(3) } };
    expect(scenarioStars(s, view)).toEqual({ over: true, met: [false, false, false], earned: 0 });
  });
});

describe('the brain-never-hurt star reads what happened during the game', () => {
  const s: ScenarioDef = {
    id: 'brain',
    mode: 'scenario',
    difficulty: 'training',
    seed: 1,
    placed: [],
    written: [],
    stars: [{ kind: 'organNeverHurt', organ: 'brain' }],
  };
  const whole = { hp: 3, max: 3, failed: false };
  const view = { won: true, lost: null, turn: 9, organs: { brain: whole } };

  it('a win with the brain never hurt earns it', () => {
    expect(scenarioStars(s, view, new Set())).toMatchObject({ met: [true], earned: 1 });
  });

  it('a brain hurt once and recovered by the end does not earn it', () => {
    expect(scenarioStars(s, view, new Set(['brain']))).toMatchObject({ met: [false], earned: 0 });
  });
});

/**
 * AN OUTBREAK PLAYS AS IT HAPPENED (docs/LOOK_PLAN.md section 86, queue Q48).
 * Nipah, Kerala 2018: it arrives unknown, is named on turn 3, and arrives no more from turn 6.
 */
describe('an outbreak scenario', () => {
  const nipah = SCENARIOS.find((x) => x.id === 'nipahKerala2018');
  type Seen = { readonly disease: string; readonly unknown?: boolean; readonly unseen?: boolean };
  const all = (v: Readonly<Record<string, unknown>>): Seen[] => v['invaders'] as Seen[];

  it('Nipah in Kerala, 2018, is in the file, offered, and has its sources', () => {
    expect(nipah?.outbreak, 'NIPAH 2018 IS NOT AN OUTBREAK').toBeDefined();
    expect(nipah?.offered).toBe(true);
    expect(nipah?.sources?.length).toBeGreaterThan(0);
  });

  it('it arrives unknown, near the brain, and is named on turn 5 when nobody acts (queue Q50)', async () => {
    if (!nipah) throw new Error('no Nipah');
    const session = startScenario(nipah);
    const turn = (): number => session.getView().game['turn'] as number;
    const log = (): string => JSON.stringify(session.getView().game['log']);
    expect(await session.sendAction({ action: 'draw' })).toMatchObject({ ok: true });
    const first = all(session.getView().game);
    expect(first.length, 'TURN 1 BROUGHT NOTHING').toBeGreaterThan(0);
    for (const x of first)
      expect(x.disease, 'AN UNKNOWN INFECTION IS NAMED ON THE SCREENS').not.toBe('Nipah');
    expect(log()).toContain('An unknown infection entered');
    const seen = JSON.stringify(session.getView().queries);
    expect(seen, 'THE SCREENS WERE HANDED THE ANSWER').not.toContain('Nipah');
    expect(seen, 'THE SCREENS WERE HANDED THE ANSWER').not.toContain('"answer"');
    expect(session.getView().queries.outbreak?.named).toBe(false);
    while (turn() < 5 && !session.getView().game['lost']) {
      await session.sendAction({ action: 'beginCommand' } as never);
      await session.sendAction({ action: 'endCommand' } as never);
      if (session.getView().game['lost']) break;
      await session.sendAction({ action: 'draw' } as never);
      if (turn() < 5)
        expect(log(), 'IT WAS NAMED BEFORE TURN 5').not.toContain('has been identified');
    }
    if (!session.getView().game['lost']) {
      expect(log(), 'TURN 5 DID NOT NAME IT').toContain('has been identified');
      expect(session.getView().queries.outbreak?.dz).toBe('Nipah');
    }
  });

  it('the lab, then tracing contacts, earns the town stars it should, won or lost (queue Q50)', async () => {
    if (!nipah) throw new Error('no Nipah');
    const session = startScenario(nipah);
    await session.sendAction({ action: 'draw' });
    await session.sendAction({ action: 'beginCommand' } as never);
    expect(await session.sendAction({ action: 'outbreakLab' } as never)).toMatchObject({
      ok: true,
    });
    await session.sendAction({ action: 'endCommand' } as never);
    if (session.getView().game['lost']) return;
    await session.sendAction({ action: 'draw' } as never);
    expect(session.getView().queries.outbreak?.named, 'THE LAB DID NOT NAME IT').toBe(true);
    await session.sendAction({ action: 'beginCommand' } as never);
    expect(await session.sendAction({ action: 'outbreakTrace' } as never)).toMatchObject({
      ok: true,
    });
    const o = session.getView().queries.outbreak;
    expect(o?.traceStop).toBe(4);
    const lost = { ...session.getView().game, won: false, lost: 'organs' };
    // Patient: won, brain never hurt, organs whole. Town: named by turn 4, the hospital protected,
    // the chain cut by turn 5. Both: the patient saved and the chain cut.
    expect(
      scenarioStars(nipah, lost, new Set(), o).met,
      'TOWN STARS NOT EARNED WHEN THE PATIENT IS LOST',
    ).toEqual([false, false, false, true, false, true, false]);
    expect(scenarioStars(nipah, lost, new Set()).met, 'TOWN STARS WITH NO RESPONSE READ').toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
    const won = { ...lost, won: true, lost: null };
    expect(scenarioStars(nipah, won, new Set(), o).met[6], 'SAVED BOTH NOT EARNED').toBe(true);
    // The lab named it, so the badge for working it out from the clues is not earned.
    expect(scenarioBadges(nipah, lost, o)).toEqual(['chainCut']);
    expect(scenarioBadges(nipah, won, o)).toEqual(['chainCut', 'savedBoth']);
  });

  it('the badge for the clues is earned only by guessing it, without the lab (queue Q50)', () => {
    if (!nipah) throw new Error('no Nipah');
    const over = { won: false, lost: 'organs', turn: 7, organs: {} };
    const base = {
      named: true,
      namedTurn: 3,
      namedHow: 'guess' as const,
      labTurn: null,
      protected: false,
      traceStop: null,
    };
    const o = base as never;
    expect(scenarioBadges(nipah, over, o)).toEqual(['fromClues']);
    expect(scenarioBadges(nipah, over, { ...base, labTurn: 2 } as never)).toEqual([]);
    expect(scenarioBadges(nipah, over, { ...base, namedHow: 'time' } as never)).toEqual([]);
    expect(scenarioBadges(nipah, { ...over, lost: null }, o), 'A BADGE BEFORE THE END').toEqual([]);
  });

  it('Nipah is new to this body, has no vaccine, and is played on Hard (queue Q49, section 87)', async () => {
    if (!nipah) throw new Error('no Nipah');
    const nip = nipah.outbreak?.arrivals.find((a) => a.dz === 'Nipah');
    expect(nip?.novel, 'NIPAH IS NOT NEW TO THIS BODY').toBe(true);
    expect(nip?.noVaccine, 'NIPAH HAS A VACCINE').toBe(true);
    expect(nipah.difficulty, 'NIPAH IS NOT PLAYED ON HARD').toBe('hard');
    const session = startScenario(nipah);
    await session.sendAction({ action: 'draw' });
    await session.sendAction({ action: 'beginCommand' } as never);
    const vaccine = await session.sendAction({ action: 'vaccinate', disease: 'Nipah' } as never);
    expect(vaccine, 'A VACCINE WAS OFFERED AGAINST NIPAH').toMatchObject({ ok: false });
    const g = session.getView().game;
    expect(g['memory'], 'THE BODY REMEMBERED NIPAH AT ONCE').toEqual({});
  });
});
