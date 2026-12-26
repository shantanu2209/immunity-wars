/**
 * KARTIK'S RULE CHANGES, EACH SHOWN BOTH WAYS (the engine change queue, `docs/ENGINE_CHANGE_QUEUE.md`;
 * the method ruled on 30 September 2026).
 *
 * Every ruled change is made twice, independently: in the port, and as an edit to the original engine
 * applied in memory (`ruled.ts`). The corpus holds the two together over every recorded game. What the
 * corpus cannot show is that the change is REAL, since two engines that both ignored it would agree
 * as well. So each rule here is run three ways on the same seed and the same moves:
 *
 * - **the port** and **the original as ruled** must both follow the new rule, and agree;
 * - **the original, untouched,** must follow the OLD rule, which is the control: it shows the test
 *   looks at the place the rule changed, and that the change is the queue's.
 */
import { describe, expect, it } from 'vitest';

import {
  ALL_ORGANS as BODY_TODAY,
  ACQUIRED,
  CONDITIONS,
  DECK_MORE,
  LYMPH_STEP,
  MODES,
  MOTHER,
  PACKS,
} from '@immunity-wars/content';
import * as port from '@immunity-wars/engine';
import * as internal from '@immunity-wars/engine/internal';

import { loadLegacy, loadOriginalLegacy } from './engine.js';
import { normalise } from './rig.js';
import { drawCount, installRng, restoreRng } from './rng.js';
import type { Engine, GameState } from './types.js';

type Raw = Record<string, unknown>;
type Game = GameState & Raw;

const ENGINES: readonly [string, Engine][] = [
  ['the port', port as unknown as Engine],
  ['the original as ruled', loadLegacy()],
];
const ORIGINAL = loadOriginalLegacy();

/** One seed, one setup, one list of moves, in one engine; the game after, and every answer. */
function run(
  E: Engine,
  seed: number,
  difficulty: string,
  setup: (E: Engine, g: Game) => void,
  moves: (g: Game) => Raw[],
): { g: Game; results: Raw[] } {
  installRng(seed);
  try {
    const g = E.newGame({ difficulty }) as Game;
    setup(E, g);
    const results = moves(g).map((a) => E.applyAction(g, a as never) as unknown as Raw);
    return { g, results };
  } finally {
    restoreRng();
  }
}

const SEEDS = [1, 2, 3, 4, 5];

describe('Q4 (Kartik, FINDINGS #55): an antivenom kill teaches the body no memory', () => {
  const VENOM = "Russell's viper venom";
  const setup = (E: Engine, g: Game): void => {
    E.forceInjectCard(g, VENOM);
    g['phase'] = 'command';
    g['ap'] = 5;
  };
  const moves = (g: Game): Raw[] => {
    const iv = (g['invaders'] as { id: string; disease: string }[]).find(
      (x) => x.disease === VENOM,
    );
    return [{ action: 'antivenom', invaderId: iv?.id }];
  };
  const remembered = (g: Game): boolean =>
    (g['memory'] as Record<string, unknown> | undefined)?.[VENOM] === true;
  const gone = (g: Game): boolean =>
    !(g['invaders'] as { disease: string }[]).some((x) => x.disease === VENOM);

  it('the venom dies and no memory of it is left, in the port and the original as ruled', () => {
    for (const seed of SEEDS)
      for (const [name, E] of ENGINES) {
        const { g, results } = run(E, seed, 'training', setup, moves);
        expect(results[0], `${name}, seed ${String(seed)}`).toEqual({ ok: true });
        expect(gone(g), name).toBe(true);
        expect(remembered(g), name).toBe(false);
      }
  });

  it('CONTROL: the original, untouched, remembered it', () => {
    for (const seed of SEEDS) {
      const { g } = run(ORIGINAL, seed, 'training', setup, moves);
      expect(gone(g)).toBe(true);
      expect(remembered(g), `seed ${String(seed)}`).toBe(true);
    }
  });
});

describe('Q9 (FINDINGS #57): degranulate burns the organ only when the fight is in it', () => {
  const WORM = 'Hookworm';
  /** A coated worm and the Eosinophil together on the worm's branch, at `step`. */
  const at =
    (step: number) =>
    (E: Engine, g: Game): void => {
      const iv = E.forceInjectCard(g, WORM) as unknown as Raw;
      Object.assign(iv, { zone: 'branch', step, tagged: true, lodged: step === 0 });
      const e = (g['cells'] as unknown as Record<string, Raw>)['eosinophil'] as Raw;
      Object.assign(e, { alive: true, zone: 'branch', organ: iv['organ'], lane: null, step });
      g['phase'] = 'command';
      g['ap'] = 5;
    };
  const moves = (g: Game): Raw[] => {
    const iv = (g['invaders'] as { id: string; disease: string }[]).find((x) => x.disease === WORM);
    return [{ action: 'degranulate', cell: 'eosinophil', invaderId: iv?.id }];
  };
  /** The worm's organ's integrity, before and after the strike. */
  const burn = (E: Engine, seed: number, step: number): { before: number; after: number } => {
    let organ = '';
    let before = 0;
    const { g, results } = run(
      E,
      seed,
      'normal',
      (E2, g2) => {
        at(step)(E2, g2);
        const iv = (g2['invaders'] as unknown as Raw[]).find((x) => x['disease'] === WORM) as Raw;
        organ = String(iv['organ']);
        before = Number((g2['organs'] as unknown as Record<string, Raw>)[organ]?.['hp']);
      },
      moves,
    );
    expect(results[0], `the strike was refused: ${JSON.stringify(results[0])}`).toEqual({
      ok: true,
    });
    return {
      before,
      after: Number((g['organs'] as unknown as Record<string, Raw>)[organ]?.['hp']),
    };
  };

  it('a fight on the branch, at step 1, leaves the organ whole, in the port and the original as ruled', () => {
    for (const seed of SEEDS)
      for (const [name, E] of ENGINES) {
        const { before, after } = burn(E, seed, 1);
        expect(after, `${name}, seed ${String(seed)}`).toBe(before);
      }
  });

  it('a fight in the organ, at step 0, still burns it, in all three', () => {
    for (const seed of SEEDS)
      for (const [name, E] of [...ENGINES, ['the original, untouched', ORIGINAL] as const]) {
        const { before, after } = burn(E, seed, 0);
        expect(after, `${name}, seed ${String(seed)}`).toBe(before - 1);
      }
  });

  it('CONTROL: the original, untouched, burned the organ from step 1', () => {
    for (const seed of SEEDS) {
      const { before, after } = burn(ORIGINAL, seed, 1);
      expect(after, `seed ${String(seed)}`).toBe(before - 1);
    }
  });
});

describe('Q1 (Kartik, FINDINGS #4): antibodies may attempt a trypanosome, so its coat can change', () => {
  const DZ = 'Sleeping sickness';
  const setup = (E: Engine, g: Game): void => {
    const iv = E.forceInjectCard(g, DZ) as unknown as Raw;
    Object.assign(iv, { zone: 'hub', step: 0, lane: null, organ: null });
    (g['ab'] as Record<string, number>)['EUK'] = 5;
    g['phase'] = 'command';
    g['ap'] = 5;
  };
  const target = (g: Game): Raw | undefined =>
    (g['invaders'] as unknown as Raw[]).find((x) => x['disease'] === DZ);
  const moves = (g: Game): Raw[] => [{ action: 'neutralise', invaderId: target(g)?.['id'] }];
  const offered = (E: Engine, g: Game): boolean =>
    (E as unknown as { canNeutralise: (g: Game, iv: Raw) => boolean }).canNeutralise(
      g,
      target(g) as Raw,
    );

  it('is offered and accepted in the port and the original as ruled, which agree on every seed', () => {
    let changed = 0;
    let cleared = 0;
    for (let seed = 1; seed <= 20; seed += 1) {
      const games: Game[] = [];
      for (const [name, E] of ENGINES) {
        const { g, results } = run(
          E,
          seed,
          'normal',
          (E2, g2) => {
            setup(E2, g2);
            expect(offered(E2, g2), `${name} did not offer it`).toBe(true);
          },
          moves,
        );
        expect(results[0], `${name}, seed ${String(seed)}`).toEqual({ ok: true });
        games.push(g);
      }
      const [p, l] = games as [Game, Game];
      expect(JSON.stringify(target(p) ?? null)).toBe(JSON.stringify(target(l) ?? null));
      expect((p['ab'] as Record<string, number>)['EUK']).toBe(4);
      if (target(p)) changed += 1;
      else cleared += 1;
    }
    // Both halves of the roll were seen, so the coat change is real play now, not a dead branch.
    expect(changed, 'the coat never changed').toBeGreaterThan(0);
    expect(cleared, 'the antibodies never cleared it').toBeGreaterThan(0);
  });

  it('CONTROL: the original, untouched, neither offered it nor accepted it', () => {
    for (const seed of SEEDS) {
      const { results } = run(
        ORIGINAL,
        seed,
        'normal',
        (E2, g2) => {
          setup(E2, g2);
          expect(offered(E2, g2)).toBe(false);
        },
        moves,
      );
      expect(results[0]).toEqual({ ok: false, error: 'Antibodies cannot neutralise that.' });
    }
  });
});

describe("Q6 (Kartik, FINDINGS #5): a resident's Recall, back to its organ box in one move", () => {
  const ORGAN = 'liver';
  const resident = (g: Game): Raw =>
    (g['residents'] as unknown as Record<string, Raw>)[ORGAN] as Raw;
  const standing =
    (step: number, infected = false) =>
    (_E: Engine, g: Game): void => {
      Object.assign(resident(g), { step, infectedBy: infected ? 'i99' : null });
      g['phase'] = 'command';
      g['ap'] = 5;
    };
  const recall: Raw = { action: 'resrecall', organ: ORGAN };

  it('returns it for one point, logs it, and undo takes it back, in the port and the original as ruled', () => {
    for (const seed of SEEDS) {
      const logs: string[] = [];
      for (const [name, E] of ENGINES) {
        const { g, results } = run(E, seed, 'normal', standing(2), () => [recall]);
        expect(results[0], `${name}, seed ${String(seed)}`).toEqual({ ok: true });
        expect(resident(g)['step'], name).toBe(0);
        expect(g['ap'], name).toBe(4);
        const log = g['log'] as { msg: string }[];
        logs.push(log[0]?.msg ?? '');
        // A move, so undoable: the resident goes back out and the point comes back.
        expect(E.applyAction(g, { action: 'undo' } as never), name).toMatchObject({ ok: true });
        expect(resident(g)['step'], `${name} after undo`).toBe(2);
        expect(g['ap'], `${name} after undo`).toBe(5);
      }
      expect(logs[0]).toMatch(/returned to the /);
      expect(logs[1]).toBe(logs[0]);
    }
  });

  it('is refused where it cannot be done, alike in both, and changes nothing', () => {
    const immobile = (E: Engine, g: Game): void => {
      standing(2)(E, g);
      (g['flags'] as Raw)['residentMove'] = false;
    };
    for (const [setup, move, error] of [
      [standing(0), recall, 'The resident is already in its organ.'],
      [
        standing(2, true),
        recall,
        'This resident has a parasite living inside it, so it cannot move until you kill the parasite.',
      ],
      [immobile, recall, 'Residents cannot move.'],
      [standing(2), { action: 'resrecall', organ: 'nope' }, 'No such organ.'],
    ] as const)
      for (const [name, E] of ENGINES) {
        const { g, results } = run(E, 1, 'normal', setup, () => [move]);
        expect(results[0], `${name}: ${error}`).toEqual({ ok: false, error });
        expect(g['ap'], `${name}: ${error}`).toBe(5);
      }
  });

  it('CONTROL: the original, untouched, has no such action', () => {
    const { g, results } = run(ORIGINAL, 1, 'normal', standing(2), () => [recall]);
    expect((results[0] as { ok: boolean }).ok).toBe(false);
    expect(resident(g)['step']).toBe(2);
  });
});

describe('Q11 (Shantanu, FINDINGS #55): a venom is never remembered', () => {
  const VENOM = "Russell's viper venom";
  const TOXIN = 'Diphtheria';
  const NO_VACCINE =
    'There is no vaccine against venom: it acts in minutes, and even a remembered response takes days. Only antivenom works.';
  const venomCard = (): Raw => ({
    ...((port.DECK_MASTER as unknown as Raw[]).find((c) => c['dz'] === VENOM) ?? {}),
  });
  const lab =
    (dz: string) =>
    (_E: Engine, g: Game): void => {
      (g['seen'] as Raw)[dz] = true;
      g['phase'] = 'command';
      g['ap'] = 5;
    };
  const vaccinate = (dz: string) => (): Raw[] => [{ action: 'vaccinate', disease: dz, ap: 2 }];
  // A venom arriving in a game that already remembers it, as a game from before Q4 (an antivenom
  // kill) or Q11 (a vaccine) can: the deck and the reinfection pool hold only the venom.
  const arriving = (_E: Engine, g: Game): void => {
    g['seen'] = { [VENOM]: true };
    (g['memory'] as Raw)[VENOM] = true;
    g['deck'] = [venomCard(), venomCard(), venomCard()];
  };
  const venoms = (g: Game): Raw[] =>
    (g['invaders'] as unknown as Raw[]).filter((x) => x['disease'] === VENOM);

  it('a venom cannot be vaccinated against, in the port and the original as ruled', () => {
    for (const [name, E] of ENGINES) {
      const { g, results } = run(E, 1, 'normal', lab(VENOM), vaccinate(VENOM));
      expect(results[0], name).toEqual({ ok: false, error: NO_VACCINE });
      expect((g['vaccine'] as Raw)[VENOM], name).toBeUndefined();
      expect(g['ap'], name).toBe(5);
    }
  });

  it('a toxin still can, because toxoid vaccines are real: diphtheria, in all three', () => {
    for (const [name, E] of [...ENGINES, ['the original', ORIGINAL] as [string, Engine]]) {
      const { g, results } = run(E, 1, 'normal', lab(TOXIN), vaccinate(TOXIN));
      expect(results[0], name).toEqual({ ok: true });
      expect((g['vaccine'] as Raw)[TOXIN], name).toBe(2);
    }
  });

  it('a venom a game already remembers meets no memory response on arrival, in the port and the original as ruled', () => {
    for (const seed of SEEDS)
      for (const [name, E] of ENGINES) {
        const { g, results } = run(E, seed, 'normal', arriving, () => [{ action: 'draw' }]);
        expect(results[0], `${name}, seed ${String(seed)}`).toMatchObject({ ok: true });
        expect(venoms(g).length, `${name}, seed ${String(seed)}: no venom arrived`).toBeGreaterThan(
          0,
        );
        for (const v of venoms(g)) expect(v['remembered'], name).toBeFalsy();
      }
  });

  it('CONTROL: the original, untouched, vaccinated against the venom and remembered it on arrival', () => {
    expect(run(ORIGINAL, 1, 'normal', lab(VENOM), vaccinate(VENOM)).results[0]).toEqual({
      ok: true,
    });
    for (const seed of SEEDS) {
      const { g } = run(ORIGINAL, seed, 'normal', arriving, () => [{ action: 'draw' }]);
      expect(venoms(g).length).toBeGreaterThan(0);
      expect(venoms(g).every((v) => v['remembered'] === true)).toBe(true);
    }
  });
});

describe('Q12 (Shantanu, 1 and 2 October 2026): the gentlest difficulty is called Easy', () => {
  // The engine says this difficulty's name to a player in one message: the refusal of a vaccine on
  // it. The rule is the same in all three engines, a vaccine is refused there; only the word is the
  // change, so the control is the untouched original, which must still say Training.
  const DISEASE = 'Measles';
  const lab = (_E: Engine, g: Game): void => {
    (g['seen'] as Raw)[DISEASE] = true;
    g['phase'] = 'command';
    g['ap'] = 5;
  };
  const vaccinate = (): Raw[] => [{ action: 'vaccinate', disease: DISEASE, ap: 2 }];
  const SAYS = (word: string): string =>
    `On ${word}, immunity comes from SURVIVING an infection — beat a disease and your body remembers it. Vaccines come into play on Normal and Hard.`;

  it('a vaccine is refused there by name, as Easy, in the port and the original as ruled', () => {
    for (const [name, E] of ENGINES) {
      const { g, results } = run(E, 1, 'training', lab, vaccinate);
      expect(results[0], `${name}: THE ENGINE DOES NOT CALL IT EASY`).toEqual({
        ok: false,
        error: SAYS('Easy'),
      });
      expect(g['ap'], name).toBe(5);
      // The word changed and nothing else: the difficulty's key is what it was.
      expect(g['difficulty'], name).toBe('training');
    }
  });

  it('CONTROL: the original, untouched, refuses the same vaccine and still says Training', () => {
    const { g, results } = run(ORIGINAL, 1, 'training', lab, vaccinate);
    expect(results[0]).toEqual({ ok: false, error: SAYS('Training') });
    expect(g['ap']).toBe(5);
  });
});

describe('Q14 (Shantanu, 2 October 2026): an antibody coats; the engine no longer says tagged', () => {
  // One action in every engine, `tag`, on a bacterium, a worm or a parasite. What it does is the
  // same in all three engines here; only three sentences changed their word, so the control is the
  // untouched original, which must still say tagged.
  const BACTERIUM = 'Whooping cough';
  const lab = (E: Engine, g: Game): void => {
    E.forceInjectCard(g, BACTERIUM);
    g['phase'] = 'command';
    g['ap'] = 5;
    const ab = g['ab'] as Record<string, number>;
    for (const f of Object.keys(ab)) ab[f] = 1;
  };
  const idOf = (g: Game): unknown =>
    (g['invaders'] as unknown as Raw[]).find((x) => x['disease'] === BACTERIUM)?.['id'];
  const coat = (g: Game): Raw[] => [{ action: 'tag', invaderId: idOf(g) }];
  const logged = (g: Game): string[] =>
    (g['log'] as { msg: string }[]).map((l) => l.msg).filter((m) => m.startsWith('Antibody <b>'));

  it('a coated bacterium is logged as coated, in the port and the original as ruled', () => {
    for (const [name, E] of ENGINES) {
      const { g, results } = run(E, 1, 'normal', lab, coat);
      expect(results[0], name).toEqual({ ok: true });
      expect(logged(g), `${name}: THE ENGINE STILL SAYS TAGGED`).toEqual([
        `Antibody <b>coated</b> ${BACTERIUM}.`,
      ]);
      // The word changed and nothing else: the bacterium is marked as it was, and the cube is spent.
      const b = (g['invaders'] as unknown as Raw[]).find((x) => x['disease'] === BACTERIUM);
      expect(b?.['tagged'], name).toBe(true);
    }
  });

  it('the two refusals say coated and uncoated, in the port and the original as ruled', () => {
    for (const [name, E] of ENGINES) {
      const nothing = run(E, 1, 'normal', lab, () => [{ action: 'tag', invaderId: 'nothing' }]);
      expect(nothing.results[0], name).toEqual({
        ok: false,
        error: 'Pick an uncoated bacterium, worm or parasite.',
      });
      const resident = run(E, 1, 'normal', lab, () => [{ action: 'resengulf', organ: 'heart' }]);
      expect(resident.results[0], name).toEqual({
        ok: false,
        error:
          'Nothing to engulf where it stands — move it onto a virus or a coated bacterium first.',
      });
    }
  });

  it('CONTROL: the original, untouched, does the same things and still says tagged', () => {
    const { g, results } = run(ORIGINAL, 1, 'normal', lab, coat);
    expect(results[0]).toEqual({ ok: true });
    expect(logged(g)).toEqual([`Antibody <b>tagged</b> ${BACTERIUM}.`]);
    const nothing = run(ORIGINAL, 1, 'normal', lab, () => [
      { action: 'tag', invaderId: 'nothing' },
    ]);
    expect(nothing.results[0]).toEqual({
      ok: false,
      error: 'Pick an untagged bacterium, worm or parasite.',
    });
    const resident = run(ORIGINAL, 1, 'normal', lab, () => [
      { action: 'resengulf', organ: 'heart' },
    ]);
    expect(resident.results[0]).toEqual({
      ok: false,
      error:
        'Nothing to engulf where it stands — move it onto a virus or a tagged bacterium first.',
    });
  });
});

describe('Q13 (Shantanu, 2 October 2026): a game may be handed its first turns, written', () => {
  // The guided game's seven turns, as he ruled them (docs/LOOK_PLAN.md §19). What is shown here is
  // the engine's part only: that a written turn brings exactly what is written and rolls nothing,
  // that both engines do it alike, and that a game handed nothing is dealt as it always was.
  const WRITTEN: readonly (readonly string[])[] = [
    ['Whooping cough'],
    ['Hepatitis B', 'Hepatitis C'],
    ['Influenza', 'Candida'],
    ['Endocarditis', 'Amoebiasis'],
    ['Diphtheria', 'Snake venom'],
    ['Roundworm', 'Whooping cough'],
    ['Malaria'],
  ];
  type Inv = { id: string; disease: string; novel?: boolean };
  interface Played {
    /** What each turn's draw brought, in order, Pathogen X aside (it breaks in on top, as ever). */
    arrived: string[][];
    /** How many random numbers each turn's draw consumed. */
    rolled: number[];
    /** Whether the game still carried the writing after each turn's draw. */
    carried: boolean[];
    /**
     * The whole game after every action, as text, as the corpus compares it: with the two arrival
     * statistics docs/DEVIATIONS.md #3 sets aside left out, and nothing else.
     */
    states: string[];
  }
  /** `n` turns in one engine on one seed: each drawn, begun and ended, with nothing done in it. */
  function play(E: Engine, seed: number, cfg: Raw, n: number): Played {
    const out: Played = { arrived: [], rolled: [], carried: [], states: [] };
    installRng(seed);
    try {
      const g = E.newGame({ difficulty: 'training', ...cfg }) as Game;
      const whole = (): string => JSON.stringify(normalise(g));
      out.states.push(whole());
      for (let t = 0; t < n && !g['lost']; t += 1) {
        const before = new Set((g['invaders'] as Inv[]).map((x) => x.id));
        const rolls = drawCount();
        expect(E.applyAction(g, { action: 'draw' } as never)).toMatchObject({ ok: true });
        out.rolled.push(drawCount() - rolls);
        out.arrived.push(
          (g['invaders'] as Inv[])
            .filter((x) => !before.has(x.id) && !x.novel)
            .map((x) => x.disease),
        );
        out.carried.push('written' in g);
        out.states.push(whole());
        for (const action of ['beginCommand', 'endCommand']) {
          expect(E.applyAction(g, { action } as never)).toMatchObject({ ok: true });
          out.states.push(whole());
        }
      }
      return out;
    } finally {
      restoreRng();
    }
  }
  const HANDED = { written: WRITTEN };

  it('a written turn brings exactly what is written and rolls nothing, in the port and the original as ruled', () => {
    for (const seed of SEEDS)
      for (const [name, E] of ENGINES) {
        const p = play(E, seed, HANDED, WRITTEN.length);
        expect(
          p.arrived,
          `${name}, seed ${String(seed)}: A WRITTEN TURN DID NOT BRING WHAT WAS WRITTEN`,
        ).toEqual(WRITTEN);
        expect(p.rolled, `${name}, seed ${String(seed)}: A WRITTEN DRAW ROLLED A DIE`).toEqual(
          WRITTEN.map(() => 0),
        );
      }
  });

  it('the two engines hold the same game after every action of it, byte for byte', () => {
    for (const seed of SEEDS) {
      const [a, b] = ENGINES.map(([, E]) => play(E, seed, HANDED, WRITTEN.length + 2));
      // Read the coverage, not the verdict: two empty lists are equal too.
      expect(a?.states.length).toBeGreaterThan(3 * WRITTEN.length);
      expect(a?.states, `seed ${String(seed)}`).toEqual(b?.states);
    }
  });

  it('the draw that places the last written turn removes the writing, and the next turn is dealt by the dice', () => {
    for (const seed of SEEDS)
      for (const [name, E] of ENGINES) {
        const p = play(E, seed, HANDED, WRITTEN.length + 1);
        if (p.carried.length <= WRITTEN.length) continue; // the body was lost first: nothing to read
        expect(p.carried.slice(0, WRITTEN.length), name).toEqual([
          ...WRITTEN.slice(1).map(() => true),
          false,
        ]);
        expect(p.rolled[WRITTEN.length], `${name}, seed ${String(seed)}`).toBeGreaterThan(0);
      }
  });

  it('a written turn is exact: two worms written for one turn both arrive, where the cap allows one', () => {
    for (const [name, E] of ENGINES) {
      const p = play(E, 1, { written: [['Roundworm', 'Hookworm']] }, 1);
      expect(p.arrived[0], name).toEqual(['Roundworm', 'Hookworm']);
    }
  });

  it('a name no card carries is refused when the game is made, in the same words', () => {
    for (const [name, E] of ENGINES) {
      expect(
        () =>
          E.newGame({ difficulty: 'training', written: [['Whooping cough'], ['No such disease']] }),
        name,
      ).toThrow('newGame: no card is named "No such disease"');
    }
  });

  it('a game handed nothing carries no writing and rolls for its first turn, as it always did', () => {
    for (const seed of SEEDS)
      for (const [name, E] of ENGINES) {
        const p = play(E, seed, {}, 1);
        expect(p.carried[0], name).toBe(false);
        expect(p.states[0]?.includes('"written"'), name).toBe(false);
        expect(p.rolled[0], name).toBeGreaterThan(0);
      }
  });

  it('CONTROL: the original, untouched, is handed the same turns and deals by the dice all the same', () => {
    for (const seed of SEEDS) {
      const p = play(ORIGINAL, seed, HANDED, 3);
      // It rolls for how many arrive, on every turn, which a written turn never does.
      expect(
        p.rolled.every((n) => n > 0),
        `seed ${String(seed)}`,
      ).toBe(true);
      expect(p.carried.every((c) => !c)).toBe(true);
    }
    // And over the five seeds its first three turns are not the written ones.
    const dealt = SEEDS.map((seed) => JSON.stringify(play(ORIGINAL, seed, HANDED, 3).arrived));
    expect(dealt.every((d) => d !== JSON.stringify(WRITTEN.slice(0, 3)))).toBe(true);
  });
});

describe('Q15 (Shantanu, 2 October 2026): Diphtheria and Anthrax are bacteria that release their toxins', () => {
  // The change is to the deck and the tables beside it, in the pack and, as ruled edits, in the
  // original. The control is the untouched original, where each is still a toxin card and nothing
  // releases a toxin of that name.
  type Inv = { id: string; disease: string; type: string };
  const invs = (g: Game): Inv[] => g['invaders'] as unknown as Inv[];
  const arrive =
    (disease: string) =>
    (E: Engine, g: Game): void => {
      E.forceInjectCard(g, disease);
      g['phase'] = 'command';
    };
  /** Three turns left alone: three spreads, with the seed's dice. */
  const threeSpreads = (E: Engine, seed: number, disease: string): Game => {
    installRng(seed);
    try {
      const g = E.newGame({ difficulty: 'training' }) as Game;
      arrive(disease)(E, g);
      for (let turn = 0; turn < 3; turn += 1) E.resolveSpread(g);
      return g;
    } finally {
      restoreRng();
    }
  };

  for (const [disease, toxin] of [
    ['Diphtheria', 'Diphtheria toxin'],
    ['Anthrax', 'Anthrax toxin'],
  ] as const) {
    it(`${disease} arrives as a bacterium of the extracellular class, in the port and the original as ruled`, () => {
      for (const [name, E] of ENGINES) {
        const { g } = run(E, 1, 'normal', arrive(disease), () => []);
        const iv = invs(g).find((x) => x.disease === disease);
        if (iv?.type !== 'bacteria')
          throw new Error(`${name}: THE ${disease.toUpperCase()} CARD IS NOT A BACTERIUM`);
        expect(E.famOf(iv as never), name).toBe('EXB');
      }
    });

    it(`${disease}, left uncoated for three turns, releases ${toxin}, in both`, () => {
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => threeSpreads(E, seed, disease)) as [Game, Game];
        for (const [name, g] of [
          ['the port', a],
          ['the original as ruled', b],
        ] as const) {
          const released = invs(g).filter((x) => x.disease === toxin);
          if (released.length === 0)
            throw new Error(
              `${name}, seed ${String(seed)}: ${disease.toUpperCase()} DID NOT RELEASE ITS TOXIN`,
            );
          expect(
            released.every((x) => x.type === 'toxin'),
            name,
          ).toBe(true);
        }
        // And the two engines are in the same state, to the last field.
        expect(normalise(a)).toEqual(normalise(b));
      }
    });

    it(`CONTROL: in the original, untouched, ${disease} is a toxin card and nothing releases ${toxin}`, () => {
      const { g } = run(ORIGINAL, 1, 'normal', arrive(disease), () => []);
      expect(invs(g).find((x) => x.disease === disease)?.type).toBe('toxin');
      for (const seed of SEEDS) {
        const after = threeSpreads(ORIGINAL, seed, disease);
        expect(invs(after).some((x) => x.disease === toxin)).toBe(false);
      }
    });
  }

  it('Anthrax moves as fast as it did as a toxin: two steps a turn, in both', () => {
    for (const [name, E] of ENGINES) {
      const { g } = run(E, 1, 'normal', arrive('Anthrax'), () => []);
      const iv = invs(g).find((x) => x.disease === 'Anthrax');
      expect(
        (E as unknown as { invSpeed(g: Game, iv: unknown): number }).invSpeed(g, iv),
        name,
      ).toBe(2);
    }
  });
});

describe('Q16 (Shantanu, 2 October 2026): the Killer T-Cell is told of a hidden pathogen', () => {
  // The kind holds two protozoa, and the screens call it Hidden Pathogen. One refusal changed its
  // word; the control is the untouched original, which still says virus.
  const lab = (_E: Engine, g: Game): void => {
    g['phase'] = 'command';
    g['ap'] = 5;
  };
  const snipe = (): Raw[] => [{ action: 'snipe', cell: 'tcell', invaderId: 'nothing' }];

  it('with nothing in range it says pathogen, in the port and the original as ruled', () => {
    for (const [name, E] of ENGINES) {
      const { g, results } = run(E, 1, 'normal', lab, snipe);
      expect(results[0], `${name}: THE ENGINE STILL SAYS HIDDEN VIRUS`).toEqual({
        ok: false,
        error: 'No hidden pathogen in range.',
      });
      expect(g['ap'], name).toBe(5);
    }
  });

  it('CONTROL: the original, untouched, refuses the same and still says virus', () => {
    const { results } = run(ORIGINAL, 1, 'normal', lab, snipe);
    expect(results[0]).toEqual({ ok: false, error: 'No hidden virus in range.' });
  });
});

describe('Q17 (Shantanu, 6 December 2026): a NET holds only what is outside cells', () => {
  // FINDINGS #136. The Neutrophil stands on a step with a bacterium and with a pathogen that lives
  // inside a cell. The NET must take the bacterium and leave the other, in the port and the original
  // as ruled. The control is the untouched original, whose NET takes both.
  type Inv = {
    id: string;
    disease: string;
    zone: string;
    lane: string | null;
    organ: string | null;
    step: number;
    stage?: string | null;
  };
  const invs = (g: Game): Inv[] => g['invaders'] as unknown as Inv[];
  const NEW_REFUSAL =
    'Nothing here a NET can catch — a NET holds living microbes outside your cells, but toxins and venom are not alive, and worms and protozoa are far too big.';
  const OLD_REFUSAL =
    'Nothing here a NET can catch — a NET holds living microbes, but toxins and venom are not alive, and worms and protozoa are far too big.';
  /** The ids of the two cards of the last scene set up, so a card dealt at the start is never mistaken for them. */
  const ids = { inside: '', bacterium: '' };
  const scene =
    (inside: string, stage: string | null, withBacterium: boolean) =>
    (E: Engine, g: Game): void => {
      E.forceInjectCard(g, inside);
      const a = invs(g)[invs(g).length - 1] as Inv;
      if (a.disease !== inside) throw new Error(`${inside} WAS NOT PLACED`);
      if (stage !== null) a.stage = stage;
      ids.inside = a.id;
      ids.bacterium = '';
      if (withBacterium) {
        E.forceInjectCard(g, 'Tuberculosis');
        const b = invs(g)[invs(g).length - 1] as Inv;
        Object.assign(b, { zone: a.zone, lane: a.lane, organ: a.organ, step: a.step });
        ids.bacterium = b.id;
      }
      const n = (g['cells'] as unknown as Record<string, Raw>)['neutrophil'] as Raw;
      Object.assign(n, { zone: a.zone, lane: a.lane, organ: a.organ, step: a.step, alive: true });
      g['phase'] = 'command';
      g['ap'] = 5;
    };
  const net = (): Raw[] => [{ action: 'net', cell: 'neutrophil' }];
  const has = (g: Game, id: string): boolean => invs(g).some((x) => x.id === id);

  const CASES = [
    ['a hidden pathogen', 'Chickenpox', null],
    ['malaria on its way in', 'Malaria', null],
    ['malaria in the blood, inside red cells', 'Malaria', 'blood'],
  ] as const;

  for (const [what, disease, stage] of CASES) {
    it(`the NET takes the bacterium and leaves ${what}, in the port and the original as ruled`, () => {
      for (const seed of SEEDS) {
        const after = ENGINES.map(([name, E]) => {
          const { g, results } = run(E, seed, 'normal', scene(disease, stage, true), net);
          expect(results[0], `${name}, seed ${String(seed)}`).toEqual({ ok: true });
          if (!has(g, ids.inside))
            throw new Error(`${name}, seed ${String(seed)}: THE NET CAUGHT ${what.toUpperCase()}`);
          expect(has(g, ids.bacterium), `${name}: the bacterium escaped the NET`).toBe(false);
          return g;
        }) as [Game, Game];
        expect(normalise(after[0])).toEqual(normalise(after[1]));
      }
    });

    it(`with only ${what} there, the NET is refused and says why, in both`, () => {
      for (const [name, E] of ENGINES) {
        const { g, results } = run(E, 1, 'normal', scene(disease, stage, false), net);
        if ((results[0] as { error?: string }).error !== NEW_REFUSAL)
          throw new Error(`${name}: THE NET'S REFUSAL DOES NOT SAY OUTSIDE YOUR CELLS`);
        expect(results[0], name).toEqual({ ok: false, error: NEW_REFUSAL });
        expect(has(g, ids.inside), name).toBe(true);
        expect(g['ap'], name).toBe(5);
      }
    });

    it(`CONTROL: in the original, untouched, the NET takes ${what} as well`, () => {
      const both = run(ORIGINAL, 1, 'normal', scene(disease, stage, true), net);
      expect(both.results[0]).toEqual({ ok: true });
      expect(has(both.g, ids.inside)).toBe(false);
      expect(has(both.g, ids.bacterium)).toBe(false);
    });
  }

  it('CONTROL: the original, untouched, refuses with the old words when only a worm is there', () => {
    const { results } = run(ORIGINAL, 1, 'normal', scene('Roundworm', null, false), net);
    expect(results[0]).toEqual({ ok: false, error: OLD_REFUSAL });
  });
});

describe('Q18 (Shantanu, 6 December 2026): transfusion malaria arrives in the blood and never hides in the liver', () => {
  // LOOK_PLAN §41 and TODO row 19. Parasites in transfused blood are already inside red cells: no
  // liver stage, and so no relapse. The card arrives in the blood stage and heads for the spleen or
  // the brain, as blood-stage malaria does. The control is the untouched original, where it arrives
  // as a sporozoite, heads for the liver and hides there.
  const DZ = 'Transfusion malaria';
  type Inv = { id: string; disease: string; organ: string | null; stage?: string | null };
  const invs = (g: Game): Inv[] => g['invaders'] as unknown as Inv[];
  const arrive = (E: Engine, g: Game): void => {
    E.forceInjectCard(g, DZ);
    g['phase'] = 'command';
  };
  /** Left alone for up to fifteen spreads: every organ it was seen heading for, and the game. */
  const leftAlone = (E: Engine, seed: number): { g: Game; organs: Set<string> } => {
    installRng(seed);
    try {
      const g = E.newGame({ difficulty: 'normal' }) as Game;
      arrive(E, g);
      const id = (invs(g)[invs(g).length - 1] as Inv).id;
      const organs = new Set<string>();
      for (let turn = 0; turn < 15; turn += 1) {
        const iv = invs(g).find((x) => x.id === id);
        if (!iv) break;
        if (iv.organ) organs.add(iv.organ);
        E.resolveSpread(g);
      }
      const iv = invs(g).find((x) => x.id === id);
      if (iv?.organ) organs.add(iv.organ);
      return { g, organs };
    } finally {
      restoreRng();
    }
  };
  const malariaLiver = (g: Game): boolean =>
    (g['rare'] as Record<string, unknown> | undefined)?.['malariaLiver'] === true;

  it('it arrives in the blood stage, in the port and the original as ruled', () => {
    for (const [name, E] of ENGINES) {
      const { g } = run(E, 1, 'normal', arrive, () => []);
      const iv = invs(g).find((x) => x.disease === DZ);
      if (iv?.stage !== 'blood')
        throw new Error(`${name}: TRANSFUSION MALARIA ARRIVED AS ${String(iv?.stage)}`);
    }
  });

  it('left alone, it heads for the spleen or the brain and never hides in the liver, in both', () => {
    for (const seed of SEEDS) {
      const [a, b] = ENGINES.map(([, E]) => leftAlone(E, seed)) as [
        { g: Game; organs: Set<string> },
        { g: Game; organs: Set<string> },
      ];
      for (const [name, r] of [
        ['the port', a],
        ['the original as ruled', b],
      ] as const) {
        if (malariaLiver(r.g))
          throw new Error(`${name}, seed ${String(seed)}: TRANSFUSION MALARIA HID IN THE LIVER`);
        expect(r.organs.size, `${name}, seed ${String(seed)}: it never reached a branch`).toBe(1);
        expect(['spleen', 'brain'], name).toContain([...r.organs][0]);
      }
      expect(normalise(a.g)).toEqual(normalise(b.g));
    }
  });

  it('CONTROL: in the original, untouched, it arrives as a sporozoite and hides in the liver', () => {
    const { g } = run(ORIGINAL, 1, 'normal', arrive, () => []);
    expect(invs(g).find((x) => x.disease === DZ)?.stage).toBe('sporozoite');
    for (const seed of SEEDS) {
      const { g: after, organs } = leftAlone(ORIGINAL, seed);
      expect([...organs]).toEqual(['liver']);
      expect(malariaLiver(after)).toBe(true);
    }
  });
});

describe('Q19 (docs/LOOK_PLAN.md section 52, the second foundation): a game may be handed what is already in the body', () => {
  // For scenarios. What is shown here is the engine's part only: that what is placed is in the body
  // from the start, where it was put, the same in both engines; that the next turns play it as they
  // play anything; and that what cannot stand there is refused in the same words.
  const PLACED = [{ dz: 'Cholera', step: 2 }, { dz: 'Influenza' }, { dz: 'Roundworm' }] as const;
  type Inv = { disease: string; step: number; zone: string; type: string };
  const invs = (g: Game): Inv[] => g['invaders'] as unknown as Inv[];
  function play(E: Engine, seed: number, cfg: Raw, n: number): { first: Inv[]; states: string[] } {
    installRng(seed);
    try {
      const g = E.newGame({ difficulty: 'training', ...cfg }) as Game;
      const first = invs(g).map((x) => ({ ...x }));
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < n && !g['lost']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          expect(E.applyAction(g, { action } as never)).toMatchObject({ ok: true });
          states.push(JSON.stringify(normalise(g)));
        }
      return { first, states };
    } finally {
      restoreRng();
    }
  }

  it('what is placed is in the body from the start, where it was put, in the port and the original as ruled', () => {
    for (const seed of SEEDS)
      for (const [name, E] of ENGINES) {
        const { first } = play(E, seed, { placed: PLACED }, 0);
        expect(
          first.map((x) => x.disease),
          `${name}, seed ${String(seed)}: WHAT WAS PLACED IS NOT IN THE BODY`,
        ).toEqual(['Cholera', 'Influenza', 'Roundworm']);
        expect(first[0]?.step, `${name}: A PLACED INVADER IS NOT WHERE IT WAS PUT`).toBe(2);
        expect(first[0]?.zone, name).toBe('route');
        expect(first[2]?.zone, name).toBe('branch');
      }
  });

  it('the two engines hold the same game after every action of it, byte for byte', () => {
    for (const seed of SEEDS) {
      const [a, b] = ENGINES.map(([, E]) => play(E, seed, { placed: PLACED }, 3));
      expect(a?.states.length).toBeGreaterThan(3);
      expect(a?.states, `seed ${String(seed)}`).toEqual(b?.states);
    }
  });

  it('what cannot stand there is refused when the game is made, in the same words', () => {
    const refused: [Raw, string][] = [
      [
        { placed: [{ dz: 'No such disease' }] },
        'newGame: no card can be placed as "No such disease"',
      ],
      [{ placed: [{ dz: 'Pathogen X' }] }, 'newGame: no card can be placed as "Pathogen X"'],
      [{ placed: [{ dz: 'Cholera', step: 0 }] }, 'newGame: "Cholera" cannot stand at step 0'],
      [{ placed: [{ dz: 'Cholera', step: 99 }] }, 'newGame: "Cholera" cannot stand at step 99'],
      [{ placed: [{ dz: 'Roundworm', step: 1 }] }, 'newGame: "Roundworm" cannot stand at step 1'],
    ];
    for (const [name, E] of ENGINES)
      for (const [cfg, words] of refused)
        expect(() => E.newGame({ difficulty: 'training', ...cfg }), name).toThrow(words);
  });

  it('a game handed nothing begins with an empty body, as it always did', () => {
    for (const [name, E] of ENGINES) expect(play(E, 1, {}, 0).first, name).toEqual([]);
  });

  it('CONTROL: the original, untouched, is handed the same and begins with an empty body all the same', () => {
    for (const seed of SEEDS) expect(play(ORIGINAL, seed, { placed: PLACED }, 0).first).toEqual([]);
  });
});

describe('Q20 (docs/LOOK_PLAN.md section 53): a game may be handed the diseases and organs it is made of', () => {
  // For modes that play some packs and not others: the engine's part only. A pool that names
  // everything deals the very game no pool deals; a smaller pool deals only what it names, and
  // plays only the organs it names; both engines agree byte for byte; and a pool that leaves
  // nothing is refused in the same words.
  const ALL_DISEASES = port.DECK_MASTER.map((c) => c.dz);
  // Today's body: the organs a pool of the core names. Skin (queue Q21) is beyond it.
  const ALL_ORGANS_HERE = [...BODY_TODAY];
  const SOME = {
    diseases: ['Cholera', 'Influenza', 'Whooping cough', 'Candida', 'Malaria'],
    organs: ['lungs', 'heart', 'liver'],
  };
  type Deal = { organs: string[]; deck: string[]; states: string[] };
  function deal(E: Engine, seed: number, cfg: Raw, n: number): Deal {
    installRng(seed);
    try {
      const g = E.newGame({ difficulty: 'normal', ...cfg }) as Game;
      const out: Deal = {
        organs: [...(g['organList'] as unknown as string[])],
        deck: (g['deck'] as unknown as { dz: string }[]).map((c) => c.dz),
        states: [JSON.stringify(normalise(g))],
      };
      for (let t = 0; t < n && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          expect(E.applyAction(g, { action } as never)).toMatchObject({ ok: true });
          out.states.push(JSON.stringify(normalise(g)));
        }
      return out;
    } finally {
      restoreRng();
    }
  }

  it('a pool that names everything deals exactly the game no pool deals, in both engines', () => {
    for (const seed of SEEDS)
      for (const [name, E] of ENGINES) {
        const everything = deal(
          E,
          seed,
          { pool: { diseases: ALL_DISEASES, organs: ALL_ORGANS_HERE } },
          3,
        );
        expect(
          everything.states,
          `${name}, seed ${String(seed)}: A WHOLE POOL CHANGED THE GAME`,
        ).toEqual(deal(E, seed, {}, 3).states);
      }
  });

  it('a smaller pool deals only what it names, and plays only the organs it names', () => {
    for (const seed of SEEDS)
      for (const [name, E] of ENGINES) {
        const d = deal(E, seed, { pool: SOME }, 0);
        expect([...d.organs].sort(), `${name}: AN ORGAN NOT IN THE POOL IS IN PLAY`).toEqual(
          [...SOME.organs].sort(),
        );
        expect([...d.deck].sort(), `${name}: A DISEASE NOT IN THE POOL CAN BE DEALT`).toEqual(
          [...SOME.diseases].sort(),
        );
      }
  });

  it('the two engines hold the same game after every action of it, byte for byte', () => {
    for (const seed of SEEDS) {
      const [a, b] = ENGINES.map(([, E]) => deal(E, seed, { pool: SOME }, 3));
      expect(a?.states.length).toBeGreaterThan(3);
      expect(a?.states, `seed ${String(seed)}`).toEqual(b?.states);
    }
  });

  it('a pool that leaves nothing is refused when the game is made, in the same words', () => {
    const words = 'newGame: the pool leaves no organ or nothing to deal';
    for (const [name, E] of ENGINES) {
      expect(
        () => E.newGame({ difficulty: 'normal', pool: { diseases: ['Cholera'], organs: [] } }),
        name,
      ).toThrow(words);
      expect(
        () => E.newGame({ difficulty: 'normal', pool: { diseases: [], organs: ['lungs'] } }),
        name,
      ).toThrow(words);
    }
  });

  it('CONTROL: the original, untouched, is handed the same pool and deals everything all the same', () => {
    expect(deal(ORIGINAL, 1, { pool: SOME }, 0).deck.length).toBeGreaterThan(SOME.diseases.length);
  });
});

describe('Q21 (docs/LOOK_PLAN.md section 54): the Skin, an organ fed straight from Contact and a Wound', () => {
  // The engine's part of the first organ beyond today's seven. It is in a game only when the pool
  // names it; a germ that comes for it by Contact or a Wound lands on its branch and never passes
  // the blood; while it is damaged such germs start one step further in; and on Hard a damaged
  // Skin may let one more infection in. Both engines agree byte for byte.
  const ALL_DISEASES = port.DECK_MASTER.map((c) => c.dz);
  const FULL = { diseases: ALL_DISEASES, organs: [...BODY_TODAY, 'skin'] };
  const CONTACT = port.DECK_MASTER.find((c) => c.lane === 'contact' && c.type !== 'worm');
  if (!CONTACT)
    throw new Error('there is no card that comes by Contact: this test is aimed at nothing');
  const CONTACT_CARD: Raw = { ...CONTACT };
  const FOR_SKIN: Raw = { ...CONTACT, forced: 'skin' };
  type Inv = { zone: string; organ: string | null; step: number };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const hurt = (g: Game): void => {
    const o = (g['organs'] as unknown as Record<string, { hp: number }>)['skin'];
    if (!o) throw new Error('the Skin is not in this game');
    o.hp = 2;
  };
  const place = (E: Engine, g: Game, card: Raw): Inv => E.makeInvader(g, card) as unknown as Inv;

  it('is in a game only when the pool names it, after the seven, with its integrity, branch and resident', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: FULL });
      expect(g['organList'], name).toEqual([...BODY_TODAY, 'skin']);
      expect((g['organs'] as unknown as Record<string, unknown>)['skin'], name).toMatchObject({
        hp: 3,
        max: 3,
      });
      expect((g['residents'] as unknown as Record<string, unknown>)['skin'], name).toBeTruthy();
      expect(
        fresh(E, {})['organList'],
        `${name}: THE SKIN IS IN A GAME NO POOL NAMED IT IN`,
      ).not.toContain('skin');
      expect(port.ORGANS.skin.branch).toBe(3);
    }
  });

  it('a germ for the Skin by Contact lands on its branch; by another way in it walks the route', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: FULL });
      expect(
        place(E, g, FOR_SKIN),
        `${name}: A GERM FOR THE SKIN PASSED THROUGH THE BLOOD`,
      ).toMatchObject({
        zone: 'branch',
        organ: 'skin',
        step: 3,
      });
      expect(place(E, g, { ...FOR_SKIN, lane: 'nose' }), name).toMatchObject({
        zone: 'route',
        step: 5,
      });
      expect(place(E, g, CONTACT_CARD), name).toMatchObject({ zone: 'route', step: 5 });
      // With no Skin in the game the same card walks its route, as it always did.
      expect(place(E, fresh(E, {}), FOR_SKIN), name).toMatchObject({ zone: 'route', step: 5 });
    }
  });

  it('while the Skin is damaged, germs by Contact or a Wound start one step further in, and no other', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: FULL });
      hurt(g);
      expect(place(E, g, FOR_SKIN), `${name}: A BROKEN SKIN LET NOTHING IN FURTHER`).toMatchObject({
        zone: 'branch',
        step: 2,
      });
      expect(place(E, g, CONTACT_CARD), name).toMatchObject({ zone: 'route', step: 4 });
      expect(place(E, g, { ...CONTACT_CARD, lane: 'wound' }), name).toMatchObject({ step: 4 });
      expect(place(E, g, { ...CONTACT_CARD, lane: 'nose' }), name).toMatchObject({ step: 5 });
    }
  });

  function play(
    E: Engine,
    seed: number,
    diff: string,
    broken: boolean,
  ): { states: string[]; log: string } {
    installRng(seed);
    try {
      const g = fresh(E, { pool: FULL }, diff);
      if (broken) hurt(g);
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < 4 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          expect(E.applyAction(g, { action } as never)).toMatchObject({ ok: true });
          states.push(JSON.stringify(normalise(g)));
        }
      return { states, log: JSON.stringify(g['log']) };
    } finally {
      restoreRng();
    }
  }
  const EXTRA = 'The broken skin lets one more infection in.';
  const SKIN_SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

  it('on Hard a damaged Skin lets one more infection in, on a roll; never on Normal or Easy', () => {
    const hard = SKIN_SEEDS.filter((s) =>
      play(port as unknown as Engine, s, 'hard', true).log.includes(EXTRA),
    );
    expect(hard.length, 'A BROKEN SKIN NEVER LET ONE MORE IN ON HARD').toBeGreaterThan(0);
    expect(hard.length).toBeLessThan(SKIN_SEEDS.length);
    for (const diff of ['normal', 'training'])
      for (const s of SKIN_SEEDS.slice(0, 10))
        expect(play(port as unknown as Engine, s, diff, true).log, diff).not.toContain(EXTRA);
  });

  it('the two engines hold the same full-body game after every action of it, byte for byte', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS)
        for (const broken of [false, true]) {
          const [a, b] = ENGINES.map(([, E]) => play(E, seed, diff, broken));
          expect(a?.states.length).toBeGreaterThan(3);
          expect(a?.states, `${diff}, seed ${String(seed)}, broken ${String(broken)}`).toEqual(
            b?.states,
          );
        }
  });

  it('CONTROL: the original, untouched, has no Skin, and the same card walks its route', () => {
    const g = fresh(ORIGINAL, { pool: FULL });
    expect(g['organList']).not.toContain('skin');
    expect(place(ORIGINAL, g, FOR_SKIN)).toMatchObject({ zone: 'route', step: 5 });
  });
});

describe('Q22 (docs/LOOK_PLAN.md section 55): a card goes to its real organ where it is in play', () => {
  // A card on a stand-in organ goes to its real organs when every one of them is in play, and to
  // its stand-in otherwise. Every real row names an organ only a pack brings, so today's game reads
  // TROPISM exactly as before. Both engines agree byte for byte.
  const ALL_DISEASES = port.DECK_MASTER.map((c) => c.dz);
  const FULL = { diseases: ALL_DISEASES, organs: [...BODY_TODAY, 'skin'] };
  const card = (dz: string): Raw => {
    const c = port.DECK_MASTER.find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  type Inv = { zone: string; organ: string | null; step: number };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const place = (E: Engine, g: Game, c: Raw): Inv => E.makeInvader(g, c) as unknown as Inv;

  it('a skin disease by Contact or a Wound lands on the Skin when it is in play', () => {
    for (const dz of ['Ringworm', 'Scabies', 'Molluscum contagiosum', 'Impetigo', 'Cellulitis'])
      for (const [name, E] of ENGINES) {
        expect(
          place(E, fresh(E, { pool: FULL }), card(dz)),
          `${name}: ${dz.toUpperCase()} WENT TO ITS STAND-IN WITH THE SKIN IN PLAY`,
        ).toMatchObject({ zone: 'branch', organ: 'skin', step: 3 });
        // Without the Skin it walks its route to its stand-in, as it always did.
        expect(place(E, fresh(E, {}), card(dz)), `${name}: ${dz}`).toMatchObject({
          zone: 'route',
          step: 5,
        });
      }
  });

  it('a worm and a disease from another way in go to their real organs by the blood', () => {
    for (const [name, E] of ENGINES) {
      for (let i = 0; i < 20; i += 1) {
        const worm = place(E, fresh(E, { pool: FULL }, 'hard'), card('Guinea worm'));
        expect(worm, `${name}: GUINEA WORM WENT TO ITS STAND-IN`).toMatchObject({
          zone: 'branch',
          organ: 'skin',
        });
        expect(place(E, fresh(E, {}, 'hard'), card('Guinea worm')).organ, name).toBe('marrow');
      }
      // Leprosy comes by the nose: it walks its route, and is sent on from the blood.
      expect(place(E, fresh(E, { pool: FULL }), card('Leprosy')), name).toMatchObject({
        zone: 'route',
        step: 5,
      });
    }
    // From the blood it goes to the Skin or the brain; without the Skin, to the brain alone.
    const g = fresh(port as unknown as Engine, { pool: FULL });
    const iv = place(port as unknown as Engine, g, card('Leprosy'));
    const seen = new Set<string>();
    for (let i = 0; i < 60; i += 1) seen.add(internal.rollOrgan(g as never, iv as never));
    expect([...seen].sort(), 'LEPROSY DID NOT REACH THE SKIN').toEqual(['brain', 'skin']);
    const today = fresh(port as unknown as Engine, {});
    expect(internal.rollOrgan(today as never, iv as never)).toBe('brain');
  });

  it("today's game is untouched: no real row is read without the Skin, byte for byte", () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => {
          installRng(seed);
          try {
            const g = fresh(E, {}, diff);
            const states = [JSON.stringify(normalise(g))];
            for (let t = 0; t < 4 && !g['lost'] && !g['won']; t += 1)
              for (const action of ['draw', 'beginCommand', 'endCommand']) {
                E.applyAction(g, { action } as never);
                states.push(JSON.stringify(normalise(g)));
              }
            return states;
          } finally {
            restoreRng();
          }
        });
        expect(a, `${diff}, seed ${String(seed)}`).toEqual(b);
      }
  });

  it('CONTROL: the original, untouched, sends a skin disease to its stand-in even with the Skin named', () => {
    const g = fresh(ORIGINAL, { pool: FULL });
    expect(place(ORIGINAL, g, card('Ringworm'))).toMatchObject({ zone: 'route', step: 5 });
  });
});

describe('Q23 (docs/LOOK_PLAN.md section 56): the first batch of new cards, dealt only by their pack', () => {
  // Ten cards in DECK_MORE, dealt when a game is handed a pool that names them, and found by name
  // wherever the engine looks a card up. A game handed no pool deals today's deck alone. Both
  // engines agree byte for byte.
  // A card that comes only from the mother (queue Q30) is never dealt, so it is not looked for here.
  const MORE = DECK_MORE.map((c) => c.dz).filter((dz) => !MOTHER.cards[dz]?.only);
  const TODAY = port.DECK_MASTER.filter((c) => !c.novel).map((c) => c.dz);
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const deckOf = (g: Game): string[] => (g['deck'] as { dz: string }[]).map((c) => c.dz).sort();

  it('a game made of their pack deals the new cards, in both engines alike', () => {
    const pool = { diseases: [...TODAY, ...MORE], organs: BODY_TODAY };
    for (const [name, E] of ENGINES) {
      const deck = deckOf(fresh(E, { pool }));
      for (const dz of MORE)
        expect(deck, `${name}: A NEW CARD IS NOT DEALT BY ITS PACK: ${dz}`).toContain(dz);
    }
    const [a, b] = ENGINES.map(([, E]) => deckOf(fresh(E, { pool })));
    expect(a).toEqual(b);
  });

  it('a game handed no pool deals none of them', () => {
    for (const [name, E] of ENGINES)
      for (const diff of ['training', 'normal', 'hard']) {
        const deck = deckOf(fresh(E, {}, diff));
        for (const dz of MORE)
          expect(deck, `${name}, ${diff}: ${dz} IS IN TODAY'S DECK`).not.toContain(dz);
        expect(deck).toEqual([...TODAY].sort());
      }
  });

  it('a new card may be written, placed and forced by name', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { written: [['MERS']], placed: [{ dz: 'Q fever' }] });
      expect(
        (g['invaders'] as { disease: string }[]).map((i) => i.disease),
        name,
      ).toContain('Q fever');
      E.applyAction(g, { action: 'draw' } as never);
      expect(
        (g['invaders'] as { disease: string }[]).map((i) => i.disease),
        `${name}: A WRITTEN NEW CARD DID NOT ARRIVE`,
      ).toContain('MERS');
    }
  });

  it("today's game is untouched, byte for byte", () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => {
          installRng(seed);
          try {
            const g = fresh(E, {}, diff);
            const states = [JSON.stringify(normalise(g))];
            for (let t = 0; t < 4 && !g['lost'] && !g['won']; t += 1)
              for (const action of ['draw', 'beginCommand', 'endCommand']) {
                E.applyAction(g, { action } as never);
                states.push(JSON.stringify(normalise(g)));
              }
            return states;
          } finally {
            restoreRng();
          }
        });
        expect(a, `${diff}, seed ${String(seed)}`).toEqual(b);
      }
  });

  it('CONTROL: the original, untouched, deals no new card even when a pool names them', () => {
    const pool = { diseases: [...TODAY, ...MORE], organs: BODY_TODAY };
    expect(deckOf(fresh(ORIGINAL, { pool }))).not.toContain('MERS');
  });
});

describe('Q24 (docs/LOOK_PLAN.md section 57): the Gut, an organ fed straight from the Gut way in', () => {
  // The second organ beyond today's seven, built as the Skin was: in a game only when the pool names
  // it; a germ that comes for it by the Gut lands on its branch and never passes the blood; while it
  // is damaged such germs start one step further in; and on Hard a damaged Gut may let one more
  // infection in, and says so. The gut diseases go to it where it is in play, and a real row
  // overrules the organ a card is forced to. Both engines agree byte for byte.
  const ALL_DISEASES = port.DECK_MASTER.map((c) => c.dz);
  const FULL = { diseases: ALL_DISEASES, organs: [...BODY_TODAY, 'skin', 'gut'] };
  const GUT_ONLY = { diseases: ALL_DISEASES, organs: [...BODY_TODAY, 'gut'] };
  const card = (dz: string): Raw => {
    const c = port.DECK_MASTER.find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  type Inv = { zone: string; organ: string | null; step: number; forced: string | null };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const hurt = (g: Game, organ: string): void => {
    const o = (g['organs'] as unknown as Record<string, { hp: number }>)[organ];
    if (!o) throw new Error(`the ${organ} is not in this game`);
    o.hp = 2;
  };
  const place = (E: Engine, g: Game, c: Raw): Inv => E.makeInvader(g, c) as unknown as Inv;
  const GUT_LEN = port.ROUTES.gut.len;

  it('is in a game only when the pool names it, with its integrity, branch and resident', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: FULL });
      expect(g['organList'], name).toEqual([...BODY_TODAY, 'skin', 'gut']);
      expect((g['organs'] as unknown as Record<string, unknown>)['gut'], name).toMatchObject({
        hp: 3,
        max: 3,
      });
      expect((g['residents'] as unknown as Record<string, unknown>)['gut'], name).toBeTruthy();
      expect(
        fresh(E, {})['organList'],
        `${name}: THE GUT IS IN A GAME NO POOL NAMED IT IN`,
      ).not.toContain('gut');
      expect(fresh(E, { pool: GUT_ONLY })['organList'], name).toEqual([...BODY_TODAY, 'gut']);
    }
    expect(port.ORGANS.gut.branch).toBe(3);
  });

  it('a gut disease lands on the Gut when it is in play, and walks its route when it is not', () => {
    for (const dz of [
      'Cholera',
      'Dysentery',
      'Food poisoning',
      'Rotavirus',
      'Norovirus',
      'Giardia',
      'Stomach ulcer (H. pylori)',
      'Typhoid',
    ])
      for (const [name, E] of ENGINES) {
        expect(
          place(E, fresh(E, { pool: FULL }), card(dz)),
          `${name}: ${dz.toUpperCase()} PASSED THROUGH THE BLOOD WITH THE GUT IN PLAY`,
        ).toMatchObject({ zone: 'branch', organ: 'gut', step: 3 });
        expect(place(E, fresh(E, {}), card(dz)), `${name}: ${dz}`).toMatchObject({
          zone: 'route',
          step: GUT_LEN,
        });
      }
  });

  it("a card's real organs overrule the organ it is forced to: Amoebiasis", () => {
    for (const [name, E] of ENGINES) {
      expect(
        place(E, fresh(E, { pool: FULL }), card('Amoebiasis')),
        `${name}: AMOEBIASIS WAS STILL FORCED TO THE LIVER WITH THE GUT IN PLAY`,
      ).toMatchObject({ zone: 'branch', organ: 'gut', step: 3, forced: null });
      // On today's board it is forced to the liver, as it always was.
      expect(place(E, fresh(E, {}), card('Amoebiasis')), name).toMatchObject({
        zone: 'route',
        forced: 'liver',
      });
    }
  });

  it('a worm for the Gut starts on its branch: Whipworm', () => {
    for (const [name, E] of ENGINES)
      for (let i = 0; i < 10; i += 1) {
        expect(
          place(E, fresh(E, { pool: FULL }, 'hard'), card('Whipworm')),
          `${name}: WHIPWORM WENT TO ITS STAND-IN WITH THE GUT IN PLAY`,
        ).toMatchObject({ zone: 'branch', organ: 'gut' });
        expect(place(E, fresh(E, {}, 'hard'), card('Whipworm')).organ, name).toBe('marrow');
      }
  });

  it('a disease the gut is only the door for keeps its organ', () => {
    for (const dz of ['Polio', 'Hepatitis A', 'Listeria'])
      for (const [name, E] of ENGINES)
        expect(place(E, fresh(E, { pool: FULL }), card(dz)), `${name}: ${dz}`).toMatchObject({
          zone: 'route',
          step: GUT_LEN,
        });
  });

  it('while the Gut is damaged, germs by the Gut start one step further in, and no other', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: FULL });
      hurt(g, 'gut');
      expect(
        place(E, g, card('Cholera')),
        `${name}: A DAMAGED GUT LET NOTHING IN FURTHER`,
      ).toMatchObject({ zone: 'branch', organ: 'gut', step: 2 });
      expect(place(E, g, card('Polio')), name).toMatchObject({ zone: 'route', step: GUT_LEN - 1 });
      expect(place(E, g, card('Influenza')), name).toMatchObject({
        step: port.ROUTES.nose.len,
      });
    }
  });

  function play(
    E: Engine,
    seed: number,
    diff: string,
    broken: string[],
    pool: Raw = FULL,
  ): { states: string[]; log: string } {
    installRng(seed);
    try {
      const g = fresh(E, { pool }, diff);
      for (const o of broken) hurt(g, o);
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < 4 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          expect(E.applyAction(g, { action } as never)).toMatchObject({ ok: true });
          states.push(JSON.stringify(normalise(g)));
        }
      return { states, log: JSON.stringify(g['log']) };
    } finally {
      restoreRng();
    }
  }
  const GUT_EXTRA = 'The damaged gut lets one more infection in.';
  const SKIN_EXTRA = 'The broken skin lets one more infection in.';
  const SEEDS30 = Array.from({ length: 30 }, (_, i) => i + 1);

  it('on Hard a damaged Gut lets one more infection in, on a roll, and says so; never on Normal or Easy', () => {
    const P = port as unknown as Engine;
    const hard = SEEDS30.filter((s) =>
      play(P, s, 'hard', ['gut'], GUT_ONLY).log.includes(GUT_EXTRA),
    );
    expect(hard.length, 'A DAMAGED GUT NEVER LET ONE MORE IN ON HARD').toBeGreaterThan(0);
    expect(hard.length).toBeLessThan(SEEDS30.length);
    for (const s of SEEDS30)
      expect(play(P, s, 'hard', ['gut'], GUT_ONLY).log, 'THE GUT SPOKE AS THE SKIN').not.toContain(
        SKIN_EXTRA,
      );
    for (const diff of ['normal', 'training'])
      for (const s of SEEDS30.slice(0, 10))
        expect(play(P, s, diff, ['gut'], GUT_ONLY).log, diff).not.toContain(GUT_EXTRA);
  });

  it('the two engines hold the same game with the Gut after every action of it, byte for byte', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS)
        for (const broken of [[], ['gut'], ['skin', 'gut']]) {
          const [a, b] = ENGINES.map(([, E]) => play(E, seed, diff, broken));
          expect(a?.states.length).toBeGreaterThan(3);
          expect(a?.states, `${diff}, seed ${String(seed)}, broken ${broken.join('+')}`).toEqual(
            b?.states,
          );
        }
  });

  it('CONTROL: the original, untouched, has no Gut, and Cholera walks its route', () => {
    const g = fresh(ORIGINAL, { pool: FULL });
    expect(g['organList']).not.toContain('gut');
    expect(place(ORIGINAL, g, card('Cholera'))).toMatchObject({ zone: 'route', step: GUT_LEN });
  });
});

describe('Q25 (docs/LOOK_PLAN.md section 58): the urinary and reproductive tract, fed straight from Contact', () => {
  // The third organ beyond today's seven, built as the Skin and the Gut were: in a game only when the
  // pool names it; a germ that comes for it by Contact lands on its branch and never passes the
  // blood; while it is damaged germs by Contact start one step further in; and on Hard a damaged
  // tract may let one more infection in, and says so. The sexually transmitted cards go to it where
  // it is in play. Both engines agree byte for byte.
  const ALL_DISEASES = port.DECK_MASTER.map((c) => c.dz);
  const FULL = { diseases: ALL_DISEASES, organs: [...BODY_TODAY, 'skin', 'gut', 'tract'] };
  const TRACT_ONLY = { diseases: ALL_DISEASES, organs: [...BODY_TODAY, 'tract'] };
  const card = (dz: string): Raw => {
    const c = port.DECK_MASTER.find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  type Inv = { zone: string; organ: string | null; step: number };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const hurt = (g: Game, organ: string): void => {
    const o = (g['organs'] as unknown as Record<string, { hp: number }>)[organ];
    if (!o) throw new Error(`the ${organ} is not in this game`);
    o.hp = 2;
  };
  const place = (E: Engine, g: Game, c: Raw): Inv => E.makeInvader(g, c) as unknown as Inv;
  const CONTACT_LEN = port.ROUTES.contact.len;
  const TRACT_CARDS = [
    'Gonorrhoea',
    'Chlamydia',
    'Trichomoniasis',
    'Human papillomavirus',
    'Genital herpes',
    'Syphilis',
  ];

  it('is in a game only when the pool names it, with its integrity, branch and resident', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: FULL });
      expect(g['organList'], name).toEqual([...BODY_TODAY, 'skin', 'gut', 'tract']);
      expect((g['organs'] as unknown as Record<string, unknown>)['tract'], name).toMatchObject({
        hp: 3,
        max: 3,
      });
      expect((g['residents'] as unknown as Record<string, unknown>)['tract'], name).toBeTruthy();
      expect(
        fresh(E, {})['organList'],
        `${name}: THE TRACT IS IN A GAME NO POOL NAMED IT IN`,
      ).not.toContain('tract');
      expect(fresh(E, { pool: TRACT_ONLY })['organList'], name).toEqual([...BODY_TODAY, 'tract']);
    }
    expect(port.ORGANS.tract.branch).toBe(3);
  });

  it('a sexually transmitted card lands on the tract when it is in play, and walks its route when it is not', () => {
    for (const dz of TRACT_CARDS)
      for (const [name, E] of ENGINES) {
        expect(
          place(E, fresh(E, { pool: FULL }), card(dz)),
          `${name}: ${dz.toUpperCase()} PASSED THROUGH THE BLOOD WITH THE TRACT IN PLAY`,
        ).toMatchObject({ zone: 'branch', organ: 'tract', step: 3 });
        expect(place(E, fresh(E, {}), card(dz)), `${name}: ${dz}`).toMatchObject({
          zone: 'route',
          step: CONTACT_LEN,
        });
      }
  });

  it('a Contact card for the Skin still goes to the Skin with the tract in play', () => {
    for (const [name, E] of ENGINES)
      expect(place(E, fresh(E, { pool: FULL }), card('Impetigo')), name).toMatchObject({
        zone: 'branch',
        organ: 'skin',
        step: 3,
      });
  });

  it('while the tract is damaged, germs by Contact start one step further in, and no other', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: TRACT_ONLY });
      hurt(g, 'tract');
      expect(
        place(E, g, card('Gonorrhoea')),
        `${name}: A DAMAGED TRACT LET NOTHING IN FURTHER`,
      ).toMatchObject({ zone: 'branch', organ: 'tract', step: 2 });
      expect(place(E, g, card('Influenza')), name).toMatchObject({
        step: port.ROUTES.nose.len,
      });
    }
  });

  function play(
    E: Engine,
    seed: number,
    diff: string,
    broken: string[],
    pool: Raw = FULL,
  ): { states: string[]; log: string } {
    installRng(seed);
    try {
      const g = fresh(E, { pool }, diff);
      for (const o of broken) hurt(g, o);
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < 4 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          expect(E.applyAction(g, { action } as never)).toMatchObject({ ok: true });
          states.push(JSON.stringify(normalise(g)));
        }
      return { states, log: JSON.stringify(g['log']) };
    } finally {
      restoreRng();
    }
  }
  const TRACT_EXTRA = 'The inflamed tract lets one more infection in.';
  const GUT_EXTRA = 'The damaged gut lets one more infection in.';
  const SEEDS30 = Array.from({ length: 30 }, (_, i) => i + 1);

  it('on Hard a damaged tract lets one more infection in, on a roll, and says so; never on Normal or Easy', () => {
    const P = port as unknown as Engine;
    const hard = SEEDS30.filter((s) =>
      play(P, s, 'hard', ['tract'], TRACT_ONLY).log.includes(TRACT_EXTRA),
    );
    expect(hard.length, 'A DAMAGED TRACT NEVER LET ONE MORE IN ON HARD').toBeGreaterThan(0);
    expect(hard.length).toBeLessThan(SEEDS30.length);
    for (const s of SEEDS30)
      expect(
        play(P, s, 'hard', ['tract'], TRACT_ONLY).log,
        'THE TRACT SPOKE AS THE GUT',
      ).not.toContain(GUT_EXTRA);
    for (const diff of ['normal', 'training'])
      for (const s of SEEDS30.slice(0, 10))
        expect(play(P, s, diff, ['tract'], TRACT_ONLY).log, diff).not.toContain(TRACT_EXTRA);
  });

  it('the two engines hold the same game with the tract after every action of it, byte for byte', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS)
        for (const broken of [[], ['tract'], ['skin', 'tract'], ['gut', 'tract']]) {
          const [a, b] = ENGINES.map(([, E]) => play(E, seed, diff, broken));
          expect(a?.states.length).toBeGreaterThan(3);
          expect(a?.states, `${diff}, seed ${String(seed)}, broken ${broken.join('+')}`).toEqual(
            b?.states,
          );
        }
  });

  it('CONTROL: the original, untouched, has no tract, and Gonorrhoea walks its route', () => {
    const g = fresh(ORIGINAL, { pool: FULL });
    expect(g['organList']).not.toContain('tract');
    expect(place(ORIGINAL, g, card('Gonorrhoea'))).toMatchObject({
      zone: 'route',
      step: CONTACT_LEN,
    });
  });
});

describe('Q26 (docs/LOOK_PLAN.md section 59): the lymph nodes as places', () => {
  // In a game whose pool brings the mechanic lymphNodes, the crossing of every way in that has one is
  // a node: 2 health, room for 2, its own macrophage. Plague, Glandular fever, HIV and the filarial
  // worm settle in the node of their way in while it has room; what lives there wears it down a
  // point every 2 turns; a wrecked node spills it out; a full, wrecked or worm-blocked node lets
  // nothing cross; an empty node recovers as an organ does, never on Hard. Nothing of it reaches a
  // game without the nodes. Both engines agree byte for byte.
  const ALL_DISEASES = port.DECK_MASTER.map((c) => c.dz);
  const ORGANS_TODAY = [...BODY_TODAY];
  const NODES = { diseases: ALL_DISEASES, organs: ORGANS_TODAY, mechanics: ['lymphNodes'] };
  const NO_NODES = { diseases: ALL_DISEASES, organs: ORGANS_TODAY, mechanics: [] };
  const card = (dz: string): Raw => {
    const c = port.DECK_MASTER.find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  type Node = { hp: number; max: number; clear: number; clock: number; ate: boolean };
  type Inv = Raw & { id: string; zone: string; lane: string; step: number; inNode?: boolean };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const nodes = (g: Game): Record<string, Node> => g['nodes'] as unknown as Record<string, Node>;
  const invs = (g: Game): Inv[] => g['invaders'] as unknown as Inv[];
  /** Makes the card's invader as a draw does, and puts it in the body. */
  const add = (E: Engine, g: Game, dz: string): Inv => {
    const iv = E.makeInvader(g, card(dz)) as unknown as Inv;
    invs(g).push(iv);
    return iv;
  };
  /** A cell stood at the crossing of a way in, in the command phase. */
  const standAt = (g: Game, lane: string): void => {
    g['phase'] = 'command' as never;
    Object.assign((g['cells'] as unknown as Record<string, Raw>)['macrophage'] as Raw, {
      zone: 'route',
      lane,
      organ: null,
      step: LYMPH_STEP,
    });
  };

  it('a game has a node at every crossing only when its pool brings them', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: NODES });
      expect(Object.keys(nodes(g)), name).toEqual(['nose', 'gut', 'contact', 'wound', 'bite']);
      for (const n of Object.values(nodes(g)))
        expect(n, name).toEqual({ hp: 2, max: 2, clear: 0, clock: 2, ate: false });
      expect((E.viewState(g) as Raw)['nodes'], name).toEqual(nodes(g));
      for (const cfg of [{}, { pool: NO_NODES }]) {
        const h = fresh(E, cfg);
        expect(h['nodes'], `${name}: A GAME WITHOUT THE NODES HAS THEM`).toBeUndefined();
        expect(Object.keys(E.viewState(h) as Raw), name).not.toContain('nodes');
      }
    }
  });

  it('the node diseases settle in the node of their way in; nothing else does', () => {
    const at: Record<string, string> = {
      Plague: 'bite',
      'Glandular fever': 'nose',
      HIV: 'contact',
      Filariasis: 'bite',
    };
    for (const [dz, lane] of Object.entries(at))
      for (const [name, E] of ENGINES) {
        const g = fresh(E, { pool: NODES });
        expect(
          add(E, g, dz),
          `${name}: ${dz.toUpperCase()} DID NOT SETTLE IN ITS NODE`,
        ).toMatchObject({
          zone: 'route',
          lane,
          step: LYMPH_STEP,
          inNode: true,
        });
        expect(JSON.stringify(g['log']), name).toContain('settled in the lymph node');
        const h = fresh(E, { pool: NO_NODES });
        expect(add(E, h, dz).inNode, `${name}: ${dz} SETTLED WITH NO NODES`).toBeUndefined();
      }
    for (const [name, E] of ENGINES)
      expect(add(E, fresh(E, { pool: NODES }), 'Influenza').inNode, name).toBeUndefined();
  });

  it('Filariasis is drawn into its node, and the turn goes on: it has no organ to burrow into', () => {
    // Until 26 December 2026 the draw named the organ a worm burrows into for every worm, and a worm
    // that settles in a node has none: the draw threw, in both engines, and the game stopped.
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: NODES, written: [['Filariasis']] });
      expect(
        () => E.applyAction(g, { action: 'draw' }),
        `${name}: DRAWING FILARIASIS STOPPED THE GAME`,
      ).not.toThrow();
      expect(
        invs(g).map((iv) => iv['disease']),
        name,
      ).toEqual(['Filariasis']);
      expect(invs(g)[0]?.inNode, name).toBe(true);
      expect(JSON.stringify(g['log']), name).not.toContain('burrowing');
    }
  });

  it('a node holds two; a full or wrecked node turns the next away, and it goes on as it always did', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: NODES });
      add(E, g, 'Plague');
      add(E, g, 'Plague');
      expect(add(E, g, 'Plague'), `${name}: A FULL NODE TOOK A THIRD`).toMatchObject({
        zone: 'route',
        step: port.ROUTES.bite.len,
      });
      const h = fresh(E, { pool: NODES });
      (nodes(h)['bite'] as Node).hp = 0;
      expect(add(E, h, 'Plague').inNode, `${name}: A WRECKED NODE TOOK ONE`).toBeUndefined();
    }
  });

  it('nothing crosses through a full or worm-blocked node; the other crossings stay open', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: NODES });
      standAt(g, 'wound');
      const lymph = (): number =>
        E.moveDestinations(g, 'macrophage').filter((d) => (d as unknown as Raw)['lymph']).length;
      expect(lymph(), name).toBeGreaterThan(0);
      add(E, g, 'Plague');
      expect(lymph(), `${name}: ONE GERM CLOSED THE NODE`).toBeGreaterThan(0);
      add(E, g, 'Plague');
      expect(lymph(), `${name}: A FULL NODE LET A CELL ACROSS`).toBe(0);
      expect(E.applyAction(g, { action: 'hop', cell: 'macrophage' } as never), name).toMatchObject({
        ok: false,
        error: 'That lymph node is swollen shut: nothing can cross through it until it clears.',
      });
      const h = fresh(E, { pool: NODES });
      add(E, h, 'Filariasis');
      standAt(h, 'wound');
      expect(E.applyAction(h, { action: 'hop', cell: 'macrophage' } as never), name).toMatchObject({
        ok: false,
      });
      standAt(h, 'nose');
      expect(
        E.applyAction(h, { action: 'hop', cell: 'macrophage' } as never),
        `${name}: THE WORM CLOSED EVERY CROSSING IN THE BODY`,
      ).toMatchObject({ ok: true });
    }
  });

  it('what lives in a node wears it down every 2 turns, and a wrecked node spills it out to march', () => {
    for (const [name, E] of ENGINES) {
      installRng(7);
      try {
        const g = fresh(E, { pool: NODES });
        const iv = add(E, g, 'HIV');
        g['phase'] = 'command' as never;
        E.resolveSpread(g);
        expect(nodes(g)['contact'], name).toMatchObject({ hp: 2, clock: 1 });
        expect(iv.step, `${name}: A GERM IN A NODE MARCHED`).toBe(LYMPH_STEP);
        E.resolveSpread(g);
        expect(nodes(g)['contact'], `${name}: THE NODE WAS NOT WORN DOWN`).toMatchObject({
          hp: 1,
          clock: 2,
        });
        E.resolveSpread(g);
        E.resolveSpread(g);
        expect(nodes(g)['contact']?.hp, name).toBe(0);
        const spilled = invs(g).filter((x) => x.disease === 'HIV');
        expect(spilled.length, name).toBeGreaterThan(0);
        for (const x of spilled)
          expect(x.inNode, `${name}: A WRECKED NODE KEPT ITS GERMS`).toBeUndefined();
        expect(JSON.stringify(g['log']), name).toContain('is wrecked');
      } finally {
        restoreRng();
      }
    }
  });

  it("a node's own macrophage eats a coated bacterium in its node, free, once a turn; never a hidden virus", () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: NODES });
      g['phase'] = 'command' as never;
      const plague = add(E, g, 'Plague');
      plague['tagged'] = true;
      const second = add(E, g, 'Plague');
      second['tagged'] = true;
      const ap = g['ap'];
      expect(
        E.applyAction(g, { action: 'nodeengulf', lane: 'bite', invaderId: plague.id } as never),
        name,
      ).toMatchObject({ ok: true });
      expect(
        invs(g).some((x) => x.id === plague.id),
        `${name}: IT ATE NOTHING`,
      ).toBe(false);
      expect(g['ap'], `${name}: IT COST AN ACTION POINT`).toBe(ap);
      expect(
        E.applyAction(g, { action: 'nodeengulf', lane: 'bite' } as never),
        `${name}: IT ATE TWICE IN A TURN`,
      ).toMatchObject({ ok: false });
      add(E, g, 'HIV');
      expect(
        E.applyAction(g, { action: 'nodeengulf', lane: 'contact' } as never),
        `${name}: IT ATE A HIDDEN VIRUS`,
      ).toMatchObject({
        ok: false,
        error: 'Nothing it can engulf in this lymph node: it eats a virus or a coated bacterium.',
      });
      const h = fresh(E, {});
      h['phase'] = 'command' as never;
      expect(E.applyAction(h, { action: 'nodeengulf', lane: 'bite' } as never), name).toMatchObject(
        {
          ok: false,
          error: 'There is no lymph node there.',
        },
      );
    }
  });

  it('an empty wrecked node recovers after 2 clear turns on Normal, and never on Hard', () => {
    for (const [name, E] of ENGINES)
      for (const diff of ['normal', 'hard']) {
        installRng(3);
        try {
          const g = fresh(E, { pool: NODES }, diff);
          (nodes(g)['gut'] as Node).hp = 0;
          g['phase'] = 'command' as never;
          E.resolveSpread(g);
          E.resolveSpread(g);
          expect(nodes(g)['gut']?.hp, `${name}, ${diff}`).toBe(diff === 'hard' ? 0 : 1);
        } finally {
          restoreRng();
        }
      }
  });

  function play(E: Engine, seed: number, diff: string): string[] {
    installRng(seed);
    try {
      const g = fresh(E, { pool: NODES }, diff);
      for (const dz of ['Plague', 'Glandular fever', 'HIV', 'Filariasis', 'Plague', 'Plague'])
        add(E, g, dz);
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < 6 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'nodeengulf', 'endCommand']) {
          E.applyAction(g, { action, lane: 'bite' } as never);
          states.push(JSON.stringify(normalise(g)), JSON.stringify(E.viewState(g)));
        }
      return states;
    } finally {
      restoreRng();
    }
  }

  it('the two engines hold the same game with the nodes after every action of it, byte for byte', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => play(E, seed, diff));
        expect(a?.length).toBeGreaterThan(10);
        expect(a, `${diff}, seed ${String(seed)}`).toEqual(b);
      }
  });

  it('CONTROL: the original, untouched, has no nodes, and Plague walks its route', () => {
    const g = fresh(ORIGINAL, { pool: NODES });
    expect(g['nodes']).toBeUndefined();
    expect(ORIGINAL.makeInvader(g, card('Plague'))).toMatchObject({
      zone: 'route',
      step: port.ROUTES.bite.len,
    });
  });
});

describe("Q27 (docs/LOOK_PLAN.md section 60): the body's own flora", () => {
  // In a game whose pool brings the mechanic ownFlora, a card that lives harmlessly on the body
  // comes through no door: it gets out of its home, onto the branch of a surface organ it heads for,
  // or into the blood. A damaged home lets one of its own germs out on a roll of 1, while the
  // onslaught lasts. One that reaches the tract uncoated climbs on toward the kidneys. Nothing of it
  // reaches a game without the mechanic. Both engines agree byte for byte.
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract'];
  const FLORA = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: ['ownFlora'] };
  const NO_FLORA = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const ECOLI = 'Urinary infection (E. coli)';
  const card = (dz: string): Raw => {
    const c = [...port.DECK_MASTER, ...DECK_MORE].find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  type Inv = Raw & { id: string; zone: string; organ: string | null; step: number; flora?: string };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const invs = (g: Game): Inv[] => g['invaders'] as unknown as Inv[];
  const add = (E: Engine, g: Game, dz: string): Inv => {
    const iv = E.makeInvader(g, card(dz)) as unknown as Inv;
    invs(g).push(iv);
    return iv;
  };
  const organs = (g: Game): Record<string, { hp: number; max: number }> =>
    g['organs'] as unknown as Record<string, { hp: number; max: number }>;

  it('an own germ gets out of its home: onto the tract it heads for, or into the blood', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: FLORA });
      expect(g['flora'], name).toBe(true);
      expect(add(E, g, ECOLI), `${name}: E. COLI CAME THROUGH A DOOR`).toMatchObject({
        flora: 'gut',
        zone: 'branch',
        organ: 'tract',
        step: port.branchLen('tract'),
      });
      for (const [dz, home] of [
        ['Klebsiella pneumonia', 'gut'],
        ['Line infection (Staph epidermidis)', 'skin'],
        ['Endocarditis from mouth bacteria', 'mouth'],
        ['Endocarditis', 'skin'],
        ['Candida', 'gut'],
      ] as const)
        expect(add(E, g, dz), `${name}: ${dz}`).toMatchObject({
          flora: home,
          zone: 'hub',
          step: 0,
        });
      expect(JSON.stringify(g['log']), name).not.toContain('got out of place');
    }
  });

  it('nothing of it reaches a game without the mechanic', () => {
    for (const [name, E] of ENGINES)
      for (const cfg of [{}, { pool: NO_FLORA }]) {
        const g = fresh(E, cfg);
        expect(g['flora'], `${name}: A GAME WITHOUT THE MECHANIC HAS IT`).toBeUndefined();
        const iv = add(E, g, 'Endocarditis');
        expect(iv.flora, name).toBeUndefined();
        expect(iv.zone, name).toBe('route');
      }
  });

  it('the draw says an own germ got out of place, and came through no door', () => {
    for (const [name, E] of ENGINES) {
      installRng(3);
      try {
        const g = fresh(E, { pool: FLORA, written: [['Klebsiella pneumonia']] });
        E.applyAction(g, { action: 'draw' } as never);
        const log = JSON.stringify(g['log']);
        expect(log, name).toContain('<b>Klebsiella pneumonia</b> got out of place.');
        expect(log, name).not.toContain('Klebsiella pneumonia</b> entered via');
      } finally {
        restoreRng();
      }
    }
  });

  it('an own germ that reaches the tract uncoated climbs toward the kidneys; a coated one is spent', () => {
    for (const coated of [false, true])
      for (const [name, E] of ENGINES) {
        installRng(5);
        try {
          const g = fresh(E, { pool: FLORA });
          const iv = add(E, g, ECOLI);
          Object.assign(iv, { step: 1, tagged: coated });
          g['phase'] = 'command' as never;
          E.resolveSpread(g);
          // A bacterium may divide before it marches, so the tract may take two hits.
          expect(organs(g)['tract']?.hp, name).toBeLessThan(3);
          const left = invs(g).find((x) => x.id === iv.id);
          if (coated) expect(left, `${name}: A COATED GERM CLIMBED`).toBeUndefined();
          else {
            expect(left, `${name}: THE GERM DID NOT CLIMB`).toMatchObject({
              zone: 'branch',
              organ: 'kidneys',
            });
            expect(JSON.stringify(g['log']), name).toContain('climbed from the');
          }
        } finally {
          restoreRng();
        }
      }
  });

  it('a damaged home lets one of its own germs out on a roll of 1, and only then', () => {
    for (const [name, E] of ENGINES) {
      let out = 0;
      let rolls = 0;
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
        installRng(seed);
        try {
          const g = fresh(E, { pool: FLORA });
          (organs(g)['gut'] as { hp: number }).hp = 2;
          g['phase'] = 'command' as never;
          const before = invs(g).length;
          const frames = E.resolveSpread(g) as unknown as {
            label: string;
            dice: { label: string; face: number; hit: boolean }[] | null;
          }[];
          const own = frames.find((f) => f.label === 'Own germs get out');
          expect(
            own,
            `${name}, seed ${String(seed)}: THE DAMAGED GUT ROLLED NOTHING`,
          ).toBeDefined();
          const die = own?.dice?.[0];
          rolls += 1;
          const let_ = invs(g).filter((x) => x.flora === 'gut').length;
          if (die?.face === 1) {
            out += 1;
            expect(let_, name).toBe(1);
            expect(JSON.stringify(g['log']), name).toContain('let one of its own germs out');
          } else expect(invs(g).length, name).toBe(before);
        } finally {
          restoreRng();
        }
      }
      expect(rolls, name).toBe(20);
      expect(out, `${name}: TWENTY ROLLS AND NOT ONE A 1`).toBeGreaterThan(0);
    }
  });

  function play(E: Engine, seed: number, diff: string): string[] {
    installRng(seed);
    try {
      const g = fresh(E, { pool: FLORA }, diff);
      (organs(g)['gut'] as { hp: number }).hp = 2;
      (organs(g)['skin'] as { hp: number }).hp = 2;
      for (const dz of [ECOLI, 'Endocarditis', 'Candida', ECOLI]) add(E, g, dz);
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < 8 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          E.applyAction(g, { action } as never);
          states.push(JSON.stringify(normalise(g)), JSON.stringify(E.viewState(g)));
        }
      return states;
    } finally {
      restoreRng();
    }
  }

  it("the two engines hold the same game with the body's own flora after every action of it, byte for byte", () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => play(E, seed, diff));
        expect(a?.length).toBeGreaterThan(10);
        expect(a, `${diff}, seed ${String(seed)}`).toEqual(b);
      }
  });

  it('CONTROL: the original, untouched, has no flora, and Endocarditis walks its route', () => {
    const g = fresh(ORIGINAL, { pool: FLORA });
    expect(g['flora']).toBeUndefined();
    expect(ORIGINAL.makeInvader(g, card('Endocarditis'))).toMatchObject({ zone: 'route' });
  });
});

describe('Q28 (docs/LOOK_PLAN.md section 62): the Eyes', () => {
  // An organ fed straight from Contact, a Bite and a Wound, and no barrier: damaged, the Eyes do not
  // let a germ in further, but a new infection arrives unseen, face down, until one of your cells
  // stands where it is. Inflammation there scars them: a granule blast or a NET on their branch costs
  // them 1. Trachoma, Conjunctivitis and Toxoplasmosis go to them where they are in play, with three
  // cards of their own. Nothing of it reaches a game without the Eyes. Both engines agree.
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const WITH_EYES = {
    diseases: ALL_DISEASES,
    organs: [...BODY_TODAY, 'skin', 'eyes'],
    mechanics: [],
  };
  const NO_EYES = { diseases: ALL_DISEASES, organs: [...BODY_TODAY, 'skin'], mechanics: [] };
  const card = (dz: string): Raw => {
    const c = [...port.DECK_MASTER, ...DECK_MORE].find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  type Inv = Raw & {
    id: string;
    disease: string;
    zone: string;
    lane: string | null;
    organ: string | null;
    step: number;
    unseen?: boolean;
    tagged?: boolean;
  };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const invs = (g: Game): Inv[] => g['invaders'] as unknown as Inv[];
  const add = (E: Engine, g: Game, dz: string): Inv => {
    const iv = E.makeInvader(g, card(dz)) as unknown as Inv;
    invs(g).push(iv);
    return iv;
  };
  const organs = (g: Game): Record<string, { hp: number; max: number }> =>
    g['organs'] as unknown as Record<string, { hp: number; max: number }>;
  const cells = (g: Game): Record<string, Raw> => g['cells'] as unknown as Record<string, Raw>;
  const LEN = port.branchLen('eyes');

  it('the eye diseases land on the Eyes, by Contact, a Bite or a Wound', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: WITH_EYES });
      expect(organs(g)['eyes'], name).toMatchObject({ hp: 2, max: 2 });
      for (const dz of ['Trachoma', 'Conjunctivitis', 'Fungal keratitis', 'Acanthamoeba keratitis'])
        expect(add(E, g, dz), `${name}: ${dz} DID NOT LAND ON THE EYES`).toMatchObject({
          zone: 'branch',
          organ: 'eyes',
          step: LEN,
        });
      // A worm starts by difficulty, as every worm does: halfway along its branch on Normal.
      expect(add(E, g, 'River blindness'), name).toMatchObject({ zone: 'branch', organ: 'eyes' });
    }
  });

  it('without the Eyes, Trachoma goes to its stand-in, as it always has', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: NO_EYES });
      expect(organs(g)['eyes'], name).toBeUndefined();
      // It comes in by its way in and heads for the brain, its stand-in, as it always has.
      expect(add(E, g, 'Trachoma'), name).toMatchObject({ zone: 'route', lane: 'contact' });
    }
  });

  it('damaged Eyes are no barrier: a germ by Contact starts where it would', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: WITH_EYES });
      (organs(g)['eyes'] as { hp: number }).hp = 1;
      expect(add(E, g, 'Conjunctivitis').step, `${name}: DAMAGED EYES LET A GERM IN FURTHER`).toBe(
        LEN,
      );
      expect(add(E, g, 'Ringworm').step, name).toBe(port.branchLen('skin'));
    }
  });

  function drawWith(E: Engine, eyesHp: number, remembered: boolean): Game {
    installRng(4);
    try {
      const g = fresh(E, { pool: WITH_EYES, written: [['Influenza']] });
      (organs(g)['eyes'] as { hp: number }).hp = eyesHp;
      if (remembered) (g['memory'] as unknown as Record<string, boolean>)['Influenza'] = true;
      E.applyAction(g, { action: 'draw' } as never);
      return g;
    } finally {
      restoreRng();
    }
  }

  it('with the Eyes damaged, a new infection arrives unseen, and its card and line say so', () => {
    for (const [name, E] of ENGINES) {
      const g = drawWith(E, 1, false);
      const iv = invs(g).find((x) => x.disease === 'Influenza');
      expect(iv?.unseen, `${name}: AN INFECTION WAS SEEN WITH DAMAGED EYES`).toBe(true);
      expect((g['drawn'] as unknown as Raw)['unseen'], name).toBe(true);
      const log = JSON.stringify(g['log']);
      expect(log, name).toContain('An unseen infection entered.');
      expect(log, name).not.toContain('<b>Influenza</b> entered via');
    }
  });

  it('whole Eyes see it, and so does memory, which needs no eyes', () => {
    for (const [name, E] of ENGINES)
      for (const [hp, remembered] of [
        [2, false],
        [1, true],
      ] as const) {
        const g = drawWith(E, hp, remembered);
        const iv = invs(g).find((x) => x.disease === 'Influenza');
        expect(iv?.unseen, name).toBeUndefined();
        expect((g['drawn'] as unknown as Raw)['unseen'], name).toBeUndefined();
      }
  });

  it('a cell that stands with an unseen infection sees it', () => {
    for (const [name, E] of ENGINES) {
      const g = drawWith(E, 1, false);
      const iv = invs(g).find((x) => x.disease === 'Influenza') as Inv;
      expect(iv.unseen, name).toBe(true);
      Object.assign(cells(g)['neutrophil'] as Raw, {
        zone: iv.zone,
        lane: iv.lane,
        organ: iv.organ,
        step: iv.step,
        alive: true,
      });
      E.applyAction(g, { action: 'activate' } as never);
      expect(iv.unseen, `${name}: A CELL STOOD WITH IT AND DID NOT SEE IT`).toBeUndefined();
      expect(JSON.stringify(g['log']), name).toContain(
        'Up close, your cells can see it: <b>Influenza</b>.',
      );
    }
  });

  it('every cell that can walk sees it, not only the two that can be spent', () => {
    for (const [name, E] of ENGINES)
      for (const k of ['macrophage', 'neutrophil', 'tcell', 'helper', 'nk', 'eosinophil']) {
        const g = drawWith(E, 1, false);
        g['phase'] = 'command' as never;
        const iv = invs(g)[0] as Inv;
        Object.assign(cells(g)[k] as Raw, {
          zone: iv.zone,
          lane: iv.lane,
          organ: iv.organ,
          step: iv.step,
        });
        E.applyAction(g, { action: 'produce', family: 'EXB' } as never);
        expect(iv.unseen, `${name}: THE ${k} STOOD WITH IT AND DID NOT SEE IT`).toBeUndefined();
      }
  });

  it('an infection met only unseen cannot be vaccinated against until a cell has seen it', () => {
    for (const [name, E] of ENGINES) {
      const g = drawWith(E, 1, false);
      const seen = g['seen'] as unknown as Record<string, boolean>;
      // Met, so it may come back; not identified, so nobody can make a vaccine against it.
      expect(seen['Influenza'], `${name}: AN UNSEEN INFECTION WAS COUNTED AS SEEN`).toBe(false);
      g['phase'] = 'command' as never;
      g['ap'] = 6 as never;
      const refused = E.applyAction(g, {
        action: 'vaccinate',
        disease: 'Influenza',
        ap: 1,
      } as never) as { ok: boolean };
      expect(refused.ok, `${name}: A VACCINE WAS MADE AGAINST WHAT NOBODY COULD TELL`).toBe(false);
      const iv = invs(g).find((x) => x.disease === 'Influenza') as Inv;
      Object.assign(cells(g)['neutrophil'] as Raw, {
        zone: iv.zone,
        lane: iv.lane,
        organ: iv.organ,
        step: iv.step,
        alive: true,
      });
      E.applyAction(g, { action: 'activate' } as never);
      expect(seen['Influenza'], `${name}: SEEN UP CLOSE AND STILL NOT KNOWN`).toBe(true);
    }
  });

  it('a NET cast on the Eyes scars them; a granule blast there does too', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: WITH_EYES });
      g['phase'] = 'command' as never;
      g['ap'] = 6 as never;
      const f = add(E, g, 'Fungal keratitis');
      Object.assign(cells(g)['neutrophil'] as Raw, {
        zone: 'branch',
        lane: null,
        organ: 'eyes',
        step: f.step,
        alive: true,
      });
      expect(E.applyAction(g, { action: 'net', cell: 'neutrophil' } as never), name).toEqual({
        ok: true,
      });
      expect(organs(g)['eyes']?.hp, `${name}: A NET IN THE EYES LEFT THEM WHOLE`).toBe(1);
      expect(JSON.stringify(g['log']), name).toContain('Inflammation scarred the <b>Eyes</b>');

      const h = fresh(E, { pool: WITH_EYES });
      h['phase'] = 'command' as never;
      h['ap'] = 6 as never;
      const a = add(E, h, 'Acanthamoeba keratitis');
      Object.assign(a, { step: 1, tagged: true });
      Object.assign(cells(h)['eosinophil'] as Raw, {
        zone: 'branch',
        lane: null,
        organ: 'eyes',
        step: 1,
        alive: true,
      });
      expect(
        E.applyAction(h, { action: 'degranulate', invaderId: a.id } as never),
        name,
      ).toMatchObject({ ok: true });
      expect(organs(h)['eyes']?.hp, `${name}: A GRANULE BLAST IN THE EYES LEFT THEM WHOLE`).toBe(1);
    }
  });

  it('a NET on the Skin costs it nothing, as before', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: WITH_EYES });
      g['phase'] = 'command' as never;
      g['ap'] = 6 as never;
      const r = add(E, g, 'Ringworm');
      Object.assign(cells(g)['neutrophil'] as Raw, {
        zone: 'branch',
        lane: null,
        organ: 'skin',
        step: r.step,
        alive: true,
      });
      expect(E.applyAction(g, { action: 'net', cell: 'neutrophil' } as never), name).toEqual({
        ok: true,
      });
      expect(organs(g)['skin']?.hp, name).toBe(3);
    }
  });

  function play(E: Engine, seed: number, diff: string): string[] {
    installRng(seed);
    try {
      const g = fresh(E, { pool: WITH_EYES }, diff);
      (organs(g)['eyes'] as { hp: number }).hp = 1;
      for (const dz of ['Trachoma', 'Conjunctivitis', 'River blindness', 'Fungal keratitis'])
        add(E, g, dz);
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < 8 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          E.applyAction(g, { action } as never);
          states.push(JSON.stringify(normalise(g)), JSON.stringify(E.viewState(g)));
        }
      return states;
    } finally {
      restoreRng();
    }
  }

  it('the two engines hold the same game with the Eyes after every action of it, byte for byte', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => play(E, seed, diff));
        expect(a?.length).toBeGreaterThan(3);
        expect(a, `${diff}, seed ${String(seed)}`).toEqual(b);
      }
  });

  it('CONTROL: the original, untouched, has no Eyes, and Trachoma goes to its stand-in', () => {
    const g = fresh(ORIGINAL, { pool: WITH_EYES });
    expect(organs(g)['eyes']).toBeUndefined();
    expect(ORIGINAL.makeInvader(g, card('Trachoma'))).toMatchObject({ zone: 'route', organ: null });
  });
});

describe('Q29 (docs/LOOK_PLAN.md section 63): bones and joints', () => {
  // An organ of a kind of its own, structure, fed from the blood and straight from a Wound, and no
  // barrier: damaged, it lets no germ in further. It costs only time: it recovers after 4 clear
  // turns, not 2, and on Hard compensates after as many. Chikungunya, Lyme disease and Brucellosis
  // go to it where it is in play, with three cards of its own. Both engines agree.
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const WITH_BONES = { diseases: ALL_DISEASES, organs: [...BODY_TODAY, 'bones'], mechanics: [] };
  const QUIET = { diseases: ['Influenza'], organs: [...BODY_TODAY, 'bones'], mechanics: [] };
  const card = (dz: string): Raw => {
    const c = [...port.DECK_MASTER, ...DECK_MORE].find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  type Inv = Raw & { zone: string; lane: string | null; organ: string | null; step: number };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const place = (E: Engine, g: Game, dz: string): Inv =>
    E.makeInvader(g, card(dz)) as unknown as Inv;
  const organs = (g: Game): Record<string, { hp: number; max: number; compensated?: boolean }> =>
    g['organs'] as unknown as Record<string, { hp: number; max: number; compensated?: boolean }>;
  const LEN = port.branchLen('bones');

  it('a bone disease by a Wound lands on bones and joints; by the blood, it walks the blood', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: WITH_BONES });
      expect(organs(g)['bones'], name).toMatchObject({ hp: 3, max: 3 });
      for (const dz of ['Osteomyelitis', 'Mycetoma'])
        expect(place(E, g, dz), `${name}: ${dz} DID NOT LAND ON THE BONES`).toMatchObject({
          zone: 'branch',
          organ: 'bones',
          step: LEN,
        });
      expect(place(E, g, 'Septic arthritis'), name).toMatchObject({ zone: 'route', lane: 'blood' });
      expect(place(E, g, 'Chikungunya'), name).toMatchObject({ zone: 'route', lane: 'bite' });
    }
  });

  it('from the blood, the joint diseases go to their real organs, and without the bones as before', () => {
    const g = fresh(port as unknown as Engine, { pool: WITH_BONES });
    const reach = (game: Game, dz: string): string[] => {
      const iv = place(port as unknown as Engine, game, dz);
      const seen = new Set<string>();
      for (let i = 0; i < 80; i += 1) seen.add(internal.rollOrgan(game as never, iv as never));
      return [...seen].sort();
    };
    expect(reach(g, 'Chikungunya'), 'CHIKUNGUNYA DID NOT GO TO THE JOINTS').toEqual(['bones']);
    expect(reach(g, 'Lyme disease')).toEqual(['bones', 'brain', 'heart']);
    expect(reach(g, 'Brucellosis')).toEqual(['bones', 'liver', 'spleen']);
    expect(reach(g, 'Septic arthritis')).toEqual(['bones']);
    const today = fresh(port as unknown as Engine, {});
    expect(reach(today, 'Chikungunya')).toEqual(['heart', 'liver']);
  });

  it('damaged bones and joints are no barrier: a germ by a Wound starts where it would', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: WITH_BONES });
      (organs(g)['bones'] as { hp: number }).hp = 1;
      expect(place(E, g, 'Osteomyelitis').step, `${name}: DAMAGED BONES LET A GERM IN`).toBe(LEN);
      expect(place(E, g, 'Tetanus'), name).toMatchObject({ zone: 'route', step: 5 });
    }
  });

  function heal(E: Engine, diff: string): { bones: number[]; lungs: number[]; comp: boolean } {
    installRng(7);
    try {
      const g = fresh(E, { pool: QUIET }, diff);
      (organs(g)['bones'] as { hp: number }).hp = 2;
      (organs(g)['lungs'] as { hp: number }).hp = 2;
      const bones: number[] = [];
      const lungs: number[] = [];
      for (let t = 0; t < 4; t += 1) {
        g['invaders'] = [] as never;
        for (const action of ['draw', 'beginCommand']) E.applyAction(g, { action } as never);
        g['invaders'] = [] as never;
        E.applyAction(g, { action: 'endCommand' } as never);
        bones.push(organs(g)['bones']?.hp ?? -1);
        lungs.push(organs(g)['lungs']?.hp ?? -1);
      }
      return { bones, lungs, comp: !!organs(g)['bones']?.compensated };
    } finally {
      restoreRng();
    }
  }

  it('bones and joints heal after 4 clear turns, where the lungs heal after 2', () => {
    for (const [name, E] of ENGINES) {
      const r = heal(E, 'normal');
      expect(r.lungs, name).toEqual([2, 3, 3, 3]);
      expect(r.bones, `${name}: BONE HEALED AS FAST AS THE LUNGS`).toEqual([2, 2, 2, 3]);
    }
  });

  it('on Hard they never heal, and compensate after 4 clear turns', () => {
    for (const [name, E] of ENGINES) {
      const r = heal(E, 'hard');
      expect(r.bones, name).toEqual([2, 2, 2, 2]);
      expect(r.comp, `${name}: BONES DID NOT COMPENSATE`).toBe(true);
    }
  });

  function play(E: Engine, seed: number, diff: string): string[] {
    installRng(seed);
    try {
      const g = fresh(E, { pool: WITH_BONES }, diff);
      (organs(g)['bones'] as { hp: number }).hp = 2;
      for (const dz of ['Osteomyelitis', 'Mycetoma', 'Septic arthritis', 'Chikungunya'])
        (g['invaders'] as unknown as Raw[]).push(E.makeInvader(g, card(dz)) as unknown as Raw);
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < 8 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          E.applyAction(g, { action } as never);
          states.push(JSON.stringify(normalise(g)), JSON.stringify(E.viewState(g)));
        }
      return states;
    } finally {
      restoreRng();
    }
  }

  it('the two engines hold the same game with bones and joints after every action, byte for byte', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => play(E, seed, diff));
        expect(a?.length).toBeGreaterThan(3);
        expect(a, `${diff}, seed ${String(seed)}`).toEqual(b);
      }
  });

  it('CONTROL: the original, untouched, has no bones and joints', () => {
    const g = fresh(ORIGINAL, { pool: WITH_BONES });
    expect(organs(g)['bones']).toBeUndefined();
    expect(ORIGINAL.makeInvader(g, card('Osteomyelitis'))).toMatchObject({ zone: 'route' });
  });
});

describe('Q30 (docs/LOOK_PLAN.md section 64): from mother to baby', () => {
  // In a game whose pool brings the mechanic newborn, the body is a newborn. Every antibody store
  // starts full with its mother's antibodies, and her cards arrive on the first turns, one a turn:
  // across the placenta into the blood, or during birth by Contact, onto the Eyes or the Skin where
  // they go there. Three cards come only from her, and are never dealt or come back. Nothing of it
  // reaches a game without the mechanic. Both engines agree byte for byte.
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'eyes', 'bones'];
  const NEWBORN = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: ['newborn'] };
  const ADULT = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const NO_EYES = { diseases: ALL_DISEASES, organs: [...BODY_TODAY], mechanics: ['newborn'] };
  const HERS_ONLY = ['Group B strep sepsis', 'Neonatal herpes', 'Newborn eye infection'];
  const FAMS = ['ENV', 'NAK', 'EXB', 'ICB', 'TOX', 'EUK'];
  const card = (dz: string): Raw => {
    const c = [...port.DECK_MASTER, ...DECK_MORE].find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  type Inv = Raw & { zone: string; lane: string | null; organ: string | null; step: number };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const from = (E: Engine, g: Game, dz: string, route: string): Inv =>
    (E.makeInvader as (g: Game, c: Raw, m: string) => unknown)(g, card(dz), route) as Inv;

  it('a newborn carries its mother’s antibodies: every store starts full', () => {
    for (const [name, E] of ENGINES)
      for (const diff of ['training', 'normal', 'hard']) {
        const g = fresh(E, { pool: NEWBORN }, diff);
        expect(g['newborn'], name).toBe(true);
        const ab = g['ab'] as unknown as Record<string, number>;
        for (const f of FAMS)
          expect(ab[f], `${name}, ${diff}: THE ${f} STORE IS NOT FULL`).toBe(
            port.capFam(g as never, f as never),
          );
        expect(JSON.stringify(g['log']), name).toContain('carries its mother');
      }
  });

  it('her cards arrive on the first turns, one a turn, each by her route', () => {
    for (const [name, E] of ENGINES)
      for (const seed of SEEDS) {
        installRng(seed);
        try {
          const g = fresh(E, { pool: NEWBORN });
          const written = g['written'] as unknown as string[][];
          expect(written, name).toHaveLength(3);
          expect(g['mother'], name).toBe(3);
          for (let t = 0; t < 3; t += 1) {
            const before = new Set((g['invaders'] as unknown as Inv[]).map((x) => x['id']));
            E.applyAction(g, { action: 'draw' } as never);
            const arrived = (g['invaders'] as unknown as Inv[]).filter(
              (x) => !before.has(x['id']) && !x['novel'],
            );
            expect(
              arrived.map((x) => x['disease']),
              name,
            ).toEqual(written[t]);
            expect(arrived[0]?.['mother'], `${name}: SHE DID NOT PASS IT ON`).toBeTruthy();
            expect(JSON.stringify(g['log']), name).toContain('passed from the mother to the baby');
            for (const action of ['beginCommand', 'endCommand'])
              E.applyAction(g, { action } as never);
            if (g['lost']) break;
          }
          if (!g['lost'])
            expect(
              g['mother'],
              `${name}, seed ${String(seed)}: THE MOTHER'S TURNS DID NOT END`,
            ).toBeUndefined();
        } finally {
          restoreRng();
        }
      }
  });

  it('across the placenta it is in the blood; during birth it lands on the Eyes or the Skin', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: NEWBORN });
      expect(from(E, g, 'Rubella', 'placenta'), name).toMatchObject({
        lane: 'blood',
        zone: 'hub',
        step: 0,
        mother: 'placenta',
      });
      expect(
        from(E, g, 'Gonorrhoea', 'birth'),
        `${name}: GONORRHOEA MISSED THE EYES`,
      ).toMatchObject({
        lane: 'contact',
        zone: 'branch',
        organ: 'eyes',
        step: port.branchLen('eyes'),
      });
      expect(from(E, g, 'Neonatal herpes', 'birth'), name).toMatchObject({ organ: 'skin' });
      expect(from(E, g, 'Hepatitis B', 'birth'), name).toMatchObject({
        lane: 'contact',
        zone: 'route',
      });
      const blind = fresh(E, { pool: NO_EYES });
      expect(from(E, blind, 'Gonorrhoea', 'birth'), name).toMatchObject({
        lane: 'contact',
        zone: 'route',
      });
    }
  });

  it('a germ from the mother heads for where it goes in a newborn', () => {
    const g = fresh(port as unknown as Engine, { pool: NEWBORN });
    const iv = from(port as unknown as Engine, g, 'Rubella', 'placenta');
    const seen = new Set<string>();
    for (let i = 0; i < 80; i += 1) seen.add(internal.rollOrgan(g as never, iv as never));
    expect([...seen].sort(), 'RUBELLA WENT WHERE IT GOES IN AN ADULT').toEqual([
      'brain',
      'eyes',
      'heart',
    ]);
  });

  it('her own cards are never dealt, and nothing of it reaches a game without the mechanic', () => {
    for (const [name, E] of ENGINES) {
      for (const cfg of [{ pool: NEWBORN }, { pool: ADULT }]) {
        const g = fresh(E, cfg);
        const deck = (g['deck'] as unknown as Raw[]).map((c) => c['dz']);
        for (const dz of HERS_ONLY) expect(deck, `${name}: ${dz} IS IN THE DECK`).not.toContain(dz);
      }
      for (const cfg of [{}, { pool: ADULT }]) {
        const g = fresh(E, cfg);
        expect(g['newborn'], `${name}: AN ADULT IS A NEWBORN`).toBeUndefined();
        expect(g['written'], name).toBeUndefined();
        expect((g['ab'] as unknown as Record<string, number>)['EXB'], name).toBe(0);
      }
    }
  });

  it('a game handed turns of its own keeps them', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: NEWBORN, written: [['Influenza']] });
      expect(g['written'], name).toEqual([['Influenza']]);
      expect(g['mother'], name).toBeUndefined();
    }
  });

  function play(E: Engine, seed: number, diff: string): string[] {
    installRng(seed);
    try {
      const g = fresh(E, { pool: NEWBORN }, diff);
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < 8 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          E.applyAction(g, { action } as never);
          states.push(JSON.stringify(normalise(g)), JSON.stringify(E.viewState(g)));
        }
      return states;
    } finally {
      restoreRng();
    }
  }

  it('the two engines hold the same newborn after every action, byte for byte', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => play(E, seed, diff));
        expect(a?.length).toBeGreaterThan(3);
        expect(a, `${diff}, seed ${String(seed)}`).toEqual(b);
      }
  });

  it('CONTROL: the original, untouched, has no newborn', () => {
    const g = fresh(ORIGINAL, { pool: NEWBORN });
    expect(g['newborn']).toBeUndefined();
    expect((g['ab'] as unknown as Record<string, number>)['EXB']).toBe(0);
  });
});

describe('Q31 (docs/LOOK_PLAN.md section 65): the weakened body', () => {
  // In a game whose pool brings the mechanic weakened, the body starts with one or two long-term
  // conditions drawn at random. Each weakens the part of the immune system it really weakens, for
  // the whole game, and deals its opportunists a second time. Nothing of it reaches a game without
  // the mechanic. Both engines agree byte for byte.
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract', 'eyes', 'bones'];
  const WEAK = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: ['weakened'] };
  const FULL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const IDS = Object.keys(CONDITIONS.list);
  type Cond = (typeof CONDITIONS.list)[string];
  const cond = (k: string): Cond => {
    const c = CONDITIONS.list[k];
    if (!c) throw new Error(`there is no condition "${k}": this test is aimed at nothing`);
    return c;
  };
  const card = (dz: string): Raw => {
    const c = [...port.DECK_MASTER, ...DECK_MORE].find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  const fresh = (E: Engine, cfg: Raw, diff = 'hard'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  /** A full body with one condition laid on by hand, as the draw would leave it. */
  const withCondition = (E: Engine, k: string, diff = 'hard'): Game => {
    const g = fresh(E, { pool: FULL }, diff);
    g['conditions'] = [k] as never;
    return g;
  };
  const fn = (E: Engine, name: string): ((...a: unknown[]) => unknown) =>
    (E as unknown as Record<string, (...a: unknown[]) => unknown>)[name] as (
      ...a: unknown[]
    ) => unknown;

  it('a weakened body starts with one or two conditions, each said, its opportunists dealt again', () => {
    for (const [name, E] of ENGINES)
      for (const diff of ['training', 'normal', 'hard'])
        for (const seed of SEEDS) {
          installRng(seed);
          try {
            const base = fresh(E, { pool: FULL }, diff);
            const g = fresh(E, { pool: WEAK }, diff);
            const conds = g['conditions'] as unknown as string[];
            const where = `${name}, ${diff}, seed ${String(seed)}`;
            expect(
              conds.length,
              `${where}: A WEAKENED BODY STARTS WITH NO CONDITION`,
            ).toBeGreaterThan(0);
            expect(conds.length, where).toBeLessThanOrEqual(CONDITIONS.most);
            expect(new Set(conds).size, where).toBe(conds.length);
            for (const k of conds) expect(IDS, where).toContain(k);
            const less = conds.reduce((n, k) => n + (cond(k).apLess ?? 0), 0);
            expect(g['apMax'], `${where}: THE ACTION POINTS WERE NOT LOWERED`).toBe(
              Math.max(1, (base['apMax'] as number) - less),
            );
            const extra = conds.flatMap((k) => cond(k).opportunists);
            expect(
              (g['deck'] as unknown as Raw[]).length,
              `${where}: AN OPPORTUNIST IS MISSING`,
            ).toBe((base['deck'] as unknown as Raw[]).length + extra.length);
            const log = JSON.stringify(g['log']);
            for (const k of conds) expect(log, where).toContain(cond(k).tell);
            const spleen = (g['organs'] as unknown as Record<string, Raw>)['spleen'];
            if (conds.includes('noSpleen'))
              expect(spleen, `${where}: THE SPLEEN WORKS`).toMatchObject({ chronic: true });
            else expect(spleen?.['chronic'], where).toBeUndefined();
          } finally {
            restoreRng();
          }
        }
  });

  it('malnutrition: each store holds one fewer; transplant medicines: each Produce makes one fewer', () => {
    for (const [name, E] of ENGINES) {
      const capFam = fn(E, 'capFam');
      const rateFor = fn(E, 'rateFor');
      const base = fresh(E, { pool: FULL }, 'training');
      const thin = withCondition(E, 'malnutrition', 'training');
      expect(capFam(thin, 'EXB'), `${name}: A STORE HOLDS AS MUCH`).toBe(
        (capFam(base, 'EXB') as number) - 1,
      );
      const drugged = withCondition(E, 'transplant', 'training');
      expect(rateFor(drugged), `${name}: A PRODUCE MAKES AS MANY`).toBe(
        Math.max(1, (rateFor(base) as number) - 1),
      );
    }
  });

  it('advanced HIV: no help from the Helper T-Cell, and the Killer T-Cell reaches one step less', () => {
    for (const [name, E] of ENGINES) {
      const hivActive = fn(E, 'hivActive');
      const snipeTargets = fn(E, 'snipeTargets');
      for (const [k, active, reaches] of [
        ['diabetes', false, true],
        ['hiv', true, false],
      ] as const) {
        const g = withCondition(E, k);
        expect(hivActive(g), `${name}, ${k}`).toBe(active);
        const iv = (E.makeInvader as unknown as (g: Game, c: Raw) => Raw)(g, card('Hepatitis B'));
        Object.assign(iv, { zone: 'route', lane: 'contact', step: 2 });
        (g['invaders'] as unknown as Raw[]).push(iv);
        const ids = (snipeTargets(g) as Raw[]).map((x) => x['id']);
        expect(ids.includes(iv['id']), `${name}, ${k}: THE KILLER T-CELL'S REACH`).toBe(reaches);
      }
    }
  });

  it('chemotherapy: the Neutrophil is spent twice as long after a NET', () => {
    for (const [name, E] of ENGINES) {
      const ready = fn(E, 'neutrophilReadyTurn');
      const spend = (g: Game): unknown => {
        const n = (g['cells'] as unknown as Record<string, Raw>)['neutrophil'];
        if (n) Object.assign(n, { alive: false, spentAt: g['turn'] });
        return ready(g);
      };
      const turn = fresh(E, { pool: FULL })['turn'] as number;
      const plain = (spend(fresh(E, { pool: FULL })) as number) - turn;
      const chemo = (spend(withCondition(E, 'chemotherapy')) as number) - turn;
      expect(plain, name).toBeGreaterThan(0);
      expect(chemo, `${name}: THE NEUTROPHIL CAME BACK AS SOON`).toBe(plain * 2);
    }
  });

  it('transplant medicines and old age: no memory forms, and a vaccine will not take', () => {
    for (const [name, E] of ENGINES)
      for (const k of ['transplant', 'oldAge']) {
        const g = withCondition(E, k, 'normal');
        (g['seen'] as unknown as Record<string, boolean>)['Influenza'] = true;
        g['phase'] = 'command';
        g['ap'] = 5;
        const r = E.applyAction(g, {
          action: 'vaccinate',
          disease: 'Influenza',
        } as never) as unknown as Raw;
        expect(r['ok'], `${name}, ${k}: A VACCINE TOOK`).toBe(false);
        expect(String(r['msg'] ?? r['error'] ?? JSON.stringify(r)), name).toContain(
          'cannot form memory',
        );
      }
  });

  it('diabetes: a germ through the skin starts a step further in; no working spleen never recovers', () => {
    for (const [name, E] of ENGINES) {
      const make = E.makeInvader as unknown as (g: Game, c: Raw) => Raw;
      const plain = make(fresh(E, { pool: FULL }), card('Tetanus'));
      const sweet = make(withCondition(E, 'diabetes'), card('Tetanus'));
      expect(sweet['step'], `${name}: DIABETES LET IT IN NO FURTHER`).toBe(
        Math.max(1, (plain['step'] as number) - 1),
      );
      installRng(1);
      try {
        const g = fresh(E, { pool: WEAK }, 'normal');
        const spleen = (g['organs'] as unknown as Record<string, Raw>)['spleen'];
        if (!(g['conditions'] as unknown as string[]).includes('noSpleen') || !spleen) {
          Object.assign(spleen ?? {}, { hp: (spleen?.['max'] as number) - 1, chronic: true });
        }
        const hp = spleen?.['hp'];
        for (let t = 0; t < 8 && !g['lost'] && !g['won']; t += 1)
          for (const action of ['draw', 'beginCommand', 'endCommand'])
            E.applyAction(g, { action } as never);
        expect(spleen?.['hp'], `${name}: THE SPLEEN RECOVERED`).toBeLessThanOrEqual(hp as number);
      } finally {
        restoreRng();
      }
    }
  });

  it('nothing of it reaches a game without the mechanic', () => {
    for (const [name, E] of ENGINES)
      for (const cfg of [{}, { pool: FULL }]) {
        const g = fresh(E, cfg);
        expect(g['conditions'], `${name}: A BODY WITHOUT THE MECHANIC IS WEAKENED`).toBeUndefined();
      }
  });

  function play(E: Engine, seed: number, diff: string, k?: string): string[] {
    installRng(seed);
    try {
      const g = k ? withCondition(E, k, diff) : fresh(E, { pool: WEAK }, diff);
      const states = [JSON.stringify(normalise(g))];
      for (let t = 0; t < 8 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand']) {
          E.applyAction(g, { action } as never);
          states.push(JSON.stringify(normalise(g)), JSON.stringify(E.viewState(g)));
        }
      return states;
    } finally {
      restoreRng();
    }
  }

  it('the two engines hold the same weakened body after every action, byte for byte', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => play(E, seed, diff));
        expect(a?.length).toBeGreaterThan(3);
        expect(a, `${diff}, seed ${String(seed)}`).toEqual(b);
      }
    for (const k of IDS) {
      const [a, b] = ENGINES.map(([, E]) => play(E, 2, 'hard', k));
      expect(a, k).toEqual(b);
    }
  });

  it('CONTROL: the original, untouched, has no weakened body', () => {
    const g = fresh(ORIGINAL, { pool: WEAK });
    expect(g['conditions']).toBeUndefined();
  });
});

describe('Q32 (docs/LOOK_PLAN.md section 66): the food and water pack', () => {
  // Twenty cards in DECK_MORE, each one of today's kinds by one of today's ways in, to organs of
  // the whole body. A game made of a pool that names them deals them, and each arrives when it is
  // written; a game handed no pool deals none (Q23's test holds that for every card a pack
  // brings). Both engines agree byte for byte.
  const FOOD = PACKS.find((p) => p.id === 'food')?.brings.diseases ?? [];
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract', 'eyes', 'bones'];
  const FULL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const deckOf = (g: Game): string[] => (g['deck'] as { dz: string }[]).map((c) => c.dz);

  it('is twenty cards, each a card the engine has', () => {
    expect(FOOD).toHaveLength(20);
    for (const dz of FOOD)
      expect(
        DECK_MORE.map((c) => c.dz),
        dz,
      ).toContain(dz);
  });

  it('a whole body deals every one of them, in both engines alike', () => {
    for (const [name, E] of ENGINES) {
      const deck = deckOf(fresh(E, { pool: FULL }));
      for (const dz of FOOD) {
        const what = name === 'the port' ? 'THE PORT' : 'THE ORIGINAL';
        expect(deck, `${what} DOES NOT DEAL ${dz}`).toContain(dz);
      }
    }
  });

  it('each arrives when it is written on a whole body, the same in both engines', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const dz of FOOD) {
        const [a, b] = ENGINES.map(([name, E]) => {
          installRng(7);
          try {
            const g = fresh(E, { pool: FULL, written: [[dz]] }, diff);
            E.applyAction(g, { action: 'draw' } as never);
            expect(
              (g['invaders'] as { disease: string }[]).map((i) => i.disease),
              `${name}, ${diff}: ${dz} DID NOT ARRIVE`,
            ).toContain(dz);
            return JSON.stringify(normalise(g));
          } finally {
            restoreRng();
          }
        });
        expect(a, `${diff}: ${dz}`).toEqual(b);
      }
  });
});

describe('Q33 (docs/LOOK_PLAN.md section 67): the ticks and mosquitoes pack', () => {
  // Twenty cards in DECK_MORE, every one by a bite, to organs of the whole body: Q32's test, for
  // the second pack. Both engines agree byte for byte.
  const BITES = PACKS.find((p) => p.id === 'bites')?.brings.diseases ?? [];
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract', 'eyes', 'bones'];
  const FULL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const deckOf = (g: Game): string[] => (g['deck'] as { dz: string }[]).map((c) => c.dz);

  it('is twenty cards, each a card the engine has and each by a bite', () => {
    expect(BITES).toHaveLength(20);
    for (const dz of BITES) expect(DECK_MORE.find((c) => c.dz === dz)?.lane, dz).toBe('bite');
    for (const dz of BITES)
      expect(
        DECK_MORE.map((c) => c.dz),
        dz,
      ).toContain(dz);
  });

  it('a whole body deals every one of them, in both engines alike', () => {
    for (const [name, E] of ENGINES) {
      const deck = deckOf(fresh(E, { pool: FULL }));
      for (const dz of BITES) {
        const what = name === 'the port' ? 'THE PORT' : 'THE ORIGINAL';
        expect(deck, `${what} DOES NOT DEAL ${dz}`).toContain(dz);
      }
    }
  });

  it('each arrives when it is written on a whole body, the same in both engines', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const dz of BITES) {
        const [a, b] = ENGINES.map(([name, E]) => {
          installRng(7);
          try {
            const g = fresh(E, { pool: FULL, written: [[dz]] }, diff);
            E.applyAction(g, { action: 'draw' } as never);
            expect(
              (g['invaders'] as { disease: string }[]).map((i) => i.disease),
              `${name}, ${diff}: ${dz} DID NOT ARRIVE`,
            ).toContain(dz);
            return JSON.stringify(normalise(g));
          } finally {
            restoreRng();
          }
        });
        expect(a, `${diff}: ${dz}`).toEqual(b);
      }
  });
});

describe('Q34 to Q36 (docs/LOOK_PLAN.md sections 68 to 70): the breathing, skin and touch, and haemorrhagic fevers packs', () => {
  // Three more packs of cards that need no new rule, each made as Q33's was: in the content and as
  // three edits to the original. Both engines agree byte for byte.
  const PACKS_HERE = [
    ['Q34', 'breathing', 20],
    ['Q35', 'touch', 20],
    ['Q36', 'haemorrhagic', 19],
  ] as const;
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract', 'eyes', 'bones'];
  const FULL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const deckOf = (g: Game): string[] => (g['deck'] as { dz: string }[]).map((c) => c.dz);

  for (const [queue, id, n] of PACKS_HERE) {
    const CARDS = PACKS.find((p) => p.id === id)?.brings.diseases ?? [];

    it(`${queue}: the ${id} pack is ${n} cards, each a card the engine has`, () => {
      expect(CARDS).toHaveLength(n);
      for (const dz of CARDS)
        expect(
          DECK_MORE.map((c) => c.dz),
          dz,
        ).toContain(dz);
    });

    it(`${queue}: a whole body deals every one of them, in both engines alike`, () => {
      for (const [name, E] of ENGINES) {
        const deck = deckOf(fresh(E, { pool: FULL }));
        for (const dz of CARDS) {
          const what = name === 'the port' ? 'THE PORT' : 'THE ORIGINAL';
          expect(deck, `${what} DOES NOT DEAL ${dz}`).toContain(dz);
        }
      }
    });

    it(`${queue}: each arrives when it is written on a whole body, the same in both engines`, () => {
      for (const diff of ['training', 'normal', 'hard'])
        for (const dz of CARDS) {
          const [a, b] = ENGINES.map(([name, E]) => {
            installRng(7);
            try {
              const g = fresh(E, { pool: FULL, written: [[dz]] }, diff);
              E.applyAction(g, { action: 'draw' } as never);
              expect(
                (g['invaders'] as { disease: string }[]).map((i) => i.disease),
                `${name}, ${diff}: ${dz} DID NOT ARRIVE`,
              ).toContain(dz);
              return JSON.stringify(normalise(g));
            } finally {
              restoreRng();
            }
          });
          expect(a, `${diff}: ${dz}`).toEqual(b);
        }
    });
  }
});

describe('Q37 and Q38 (docs/LOOK_PLAN.md sections 71 and 72): the sexual and urinary pack, and the locked hospital pack', () => {
  // The last two of the themed packs, made as Q33's was: in the content and as three edits to the
  // original. The hospital pack is locked and played only by the weakened body, whose conditions
  // deal its opportunists a second time: three more edits to the original. Both engines agree byte
  // for byte.
  const PACKS_HERE = [
    ['Q37', 'sexual', 15],
    ['Q38', 'hospital', 15],
  ] as const;
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract', 'eyes', 'bones'];
  const FULL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const deckOf = (g: Game): string[] => (g['deck'] as { dz: string }[]).map((c) => c.dz);
  const CARDS_HOSPITAL: readonly string[] =
    PACKS.find((p) => p.id === 'hospital')?.brings.diseases ?? [];

  for (const [queue, id, n] of PACKS_HERE) {
    const CARDS = PACKS.find((p) => p.id === id)?.brings.diseases ?? [];

    it(`${queue}: the ${id} pack is ${n} cards, each a card the engine has`, () => {
      expect(CARDS).toHaveLength(n);
      for (const dz of CARDS)
        expect(
          DECK_MORE.map((c) => c.dz),
          dz,
        ).toContain(dz);
    });

    it(`${queue}: a whole body deals every one of them, in both engines alike`, () => {
      for (const [name, E] of ENGINES) {
        const deck = deckOf(fresh(E, { pool: FULL }));
        for (const dz of CARDS) {
          const what = name === 'the port' ? 'THE PORT' : 'THE ORIGINAL';
          expect(deck, `${what} DOES NOT DEAL ${dz}`).toContain(dz);
        }
      }
    });

    it(`${queue}: each arrives when it is written on a whole body, the same in both engines`, () => {
      for (const diff of ['training', 'normal', 'hard'])
        for (const dz of CARDS) {
          const [a, b] = ENGINES.map(([name, E]) => {
            installRng(7);
            try {
              const g = fresh(E, { pool: FULL, written: [[dz]] }, diff);
              E.applyAction(g, { action: 'draw' } as never);
              expect(
                (g['invaders'] as { disease: string }[]).map((i) => i.disease),
                `${name}, ${diff}: ${dz} DID NOT ARRIVE`,
              ).toContain(dz);
              return JSON.stringify(normalise(g));
            } finally {
              restoreRng();
            }
          });
          expect(a, `${diff}: ${dz}`).toEqual(b);
        }
    });
  }
  it('Q38: the hospital pack is locked, and only the weakened body plays it', () => {
    expect(PACKS.find((p) => p.id === 'hospital')?.access).toBe('locked');
    const playing = MODES.filter((m) => m.packs.includes('hospital')).map((m) => m.id);
    expect(playing, 'A MODE BUT THE WEAKENED BODY PLAYS THE HOSPITAL PACK').toEqual(['weakened']);
    expect(MODES.find((m) => m.id === 'sexual')).toBeUndefined();
    for (const id of ['fullBody', 'newborn', 'weakened'])
      expect(MODES.find((m) => m.id === id)?.packs, id).toContain('sexual');
  });

  it('Q38: every hospital card is an opportunist a condition deals a second time', () => {
    const CARDS = PACKS.find((p) => p.id === 'hospital')?.brings.diseases ?? [];
    const dealt = new Set(Object.values(CONDITIONS.list).flatMap((c) => c.opportunists));
    const none = ['Acinetobacter infection', 'Mycobacterium abscessus infection'];
    for (const dz of CARDS)
      if (!none.includes(dz)) expect(dealt.has(dz), `NO CONDITION DEALS ${dz}`).toBe(true);
  });

  it('Q38: a condition deals its new opportunists a second time, in both engines alike', () => {
    const WEAK = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: ['weakened'] };
    const count = (g: Game, dz: string): number => deckOf(g).filter((x) => x === dz).length;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
      const [a, b] = ENGINES.map(([name, E]) => {
        installRng(seed);
        try {
          const g = fresh(E, { pool: WEAK }, 'hard');
          const conds = g['conditions'] as unknown as string[];
          const times = (dz: string): number =>
            conds.filter((k) => CONDITIONS.list[k]?.opportunists.includes(dz)).length;
          for (const dz of CARDS_HOSPITAL)
            if (times(dz) > 0)
              expect(count(g, dz), `${name}, seed ${String(seed)}: ${dz} NOT DEALT AGAIN`).toBe(
                1 + times(dz),
              );
          return JSON.stringify(normalise(g));
        } finally {
          restoreRng();
        }
      });
      expect(a, `seed ${String(seed)}`).toEqual(b);
    }
  });
});

describe('Q39 (docs/LOOK_PLAN.md section 74): conditions the body picks up in play', () => {
  // In a game whose pool brings the mechanic acquired, what is in play can weaken the body for the
  // rest of the game: HIV left uncontrolled becomes advanced HIV, measles wipes out half of what the
  // body remembers, and a Spleen that fails leaves the body without one, which does not end the
  // game. Nothing of it reaches a game without the mechanic. Both engines agree byte for byte.
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract', 'eyes', 'bones'];
  const ACQ = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: ['acquired'] };
  const FULL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const card = (dz: string): Raw => {
    const c = [...port.DECK_MASTER, ...DECK_MORE].find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  const fresh = (E: Engine, cfg: Raw, diff = 'training'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const conds = (g: Game): string[] => (g['conditions'] as unknown as string[] | undefined) ?? [];
  const organs = (g: Game): Record<string, Raw> => g['organs'] as unknown as Record<string, Raw>;
  const deckOf = (g: Game): string[] =>
    (g['deck'] as unknown as Raw[]).map((c) => c['dz'] as string);
  /** HIV in the blood, as a newborn's mother passes it on, so that it starts in the body. */
  const hivInBlood = (E: Engine, g: Game): Raw =>
    (E.makeInvader as (g: Game, c: Raw, m: string) => unknown)(g, card('HIV'), 'placenta') as Raw;

  /** Keeps an HIV in the blood each spread, as uncontrolled HIV would be, and plays the turns. */
  function hivTurns(E: Engine, g: Game, turns: number): void {
    for (let t = 0; t < turns; t += 1) {
      for (const action of ['draw', 'beginCommand']) E.applyAction(g, { action } as never);
      const ivs = g['invaders'] as unknown as Raw[];
      if (!ivs.some((iv) => iv['killsHelper'] && iv['zone'] !== 'route'))
        ivs.push(hivInBlood(E, g));
      E.applyAction(g, { action: 'endCommand' } as never);
    }
  }

  it('the mechanic gives the body a record; nothing of it reaches a game without the mechanic', () => {
    for (const [name, E] of ENGINES) {
      expect(fresh(E, { pool: ACQ })['acquired'], `${name}: NO RECORD`).toMatchObject({
        hivTurns: 0,
      });
      for (const cfg of [{}, { pool: FULL }])
        expect(fresh(E, cfg)['acquired'], `${name}: A RECORD WITHOUT THE MECHANIC`).toBeUndefined();
    }
  });

  it('HIV left in the blood for four spreads becomes advanced HIV, with its opportunists', () => {
    for (const [name, E] of ENGINES)
      for (const seed of SEEDS) {
        installRng(seed);
        try {
          const g = fresh(E, { pool: ACQ });
          const opp = (g['acquired'] as unknown as { deals: Record<string, string[]> }).deals[
            'hiv'
          ];
          expect(opp?.length, `${name}: ADVANCED HIV DEALS NOTHING`).toBeGreaterThan(0);
          hivTurns(E, g, ACQUIRED.hivAfter - 1);
          const where = `${name}, seed ${String(seed)}`;
          expect(conds(g), `${where}: TOO SOON`).not.toContain('hiv');
          const before = deckOf(g).length;
          hivTurns(E, g, 1);
          if (g['lost']) continue;
          expect(conds(g), `${where}: UNCONTROLLED HIV DID NOT ADVANCE`).toContain('hiv');
          expect(JSON.stringify(g['log']), where).toContain(CONDITIONS.list['hiv']?.name);
          expect(
            deckOf(g).length,
            `${where}: ITS OPPORTUNISTS WERE NOT DEALT`,
          ).toBeGreaterThanOrEqual(before + (opp?.length ?? 0) - 2);
        } finally {
          restoreRng();
        }
      }
  });

  it('measles that reaches an organ wipes out half of what the body remembers, rounded up', () => {
    for (const [name, E] of ENGINES) {
      installRng(3);
      try {
        const g = fresh(E, { pool: ACQ });
        const known = ['Cholera', 'Typhoid', 'Influenza', 'Tetanus'];
        g['memory'] = Object.fromEntries(known.map((k) => [k, true])) as never;
        for (const action of ['draw', 'beginCommand']) E.applyAction(g, { action } as never);
        const iv = E.makeInvader(g, card('Measles')) as unknown as Raw;
        Object.assign(iv, { zone: 'branch', organ: 'lungs', step: 0 });
        (g['invaders'] as unknown as Raw[]).push(iv);
        E.applyAction(g, { action: 'endCommand' } as never);
        const log = JSON.stringify(g['log']);
        expect(log, `${name}: MEASLES NEVER REACHED THE LUNGS`).toContain(
          '<b>Measles</b> infected',
        );
        const left = known.filter((k) => (g['memory'] as unknown as Raw)[k]);
        expect(left.length, `${name}: MEASLES DID NOT WIPE OUT HALF OF THE MEMORY`).toBe(2);
        expect(log, name).toContain('wiped out part of your immune memory');
      } finally {
        restoreRng();
      }
    }
  });

  it('a Spleen that fails leaves the body without one, and the game goes on', () => {
    for (const [name, E] of ENGINES) {
      installRng(2);
      try {
        const g = fresh(E, { pool: ACQ });
        const before = deckOf(g).length;
        for (const action of ['draw', 'beginCommand']) E.applyAction(g, { action } as never);
        const spleen = organs(g)['spleen'] as Raw;
        spleen['hp'] = 0;
        E.applyAction(g, { action: 'endCommand' } as never);
        expect(g['lost'], `${name}: A FAILED SPLEEN ENDED THE GAME`).toBeFalsy();
        expect(conds(g), `${name}: NO CONDITION WAS PICKED UP`).toContain('noSpleen');
        expect(organs(g)['spleen'], name).toMatchObject({ chronic: true });
        expect(deckOf(g).length, name).toBeGreaterThan(before - 3);
      } finally {
        restoreRng();
      }
    }
  });

  it('the two engines agree after every action, byte for byte', () => {
    for (const seed of SEEDS) {
      const [a, b] = ENGINES.map(([, E]) => {
        installRng(seed);
        try {
          const g = fresh(E, { pool: ACQ }, 'hard');
          const states: string[] = [];
          for (let t = 0; t < 8 && !g['lost'] && !g['won']; t += 1)
            for (const action of ['draw', 'beginCommand', 'endCommand']) {
              if (action === 'endCommand') {
                const ivs = g['invaders'] as unknown as Raw[];
                if (t % 2 === 0) ivs.push(hivInBlood(E, g));
                if (t === 3) (organs(g)['spleen'] as Raw)['hp'] = 0;
              }
              E.applyAction(g, { action } as never);
              states.push(JSON.stringify(normalise(g)), JSON.stringify(E.viewState(g)));
            }
          return states;
        } finally {
          restoreRng();
        }
      });
      expect(a?.length).toBeGreaterThan(3);
      expect(a, `seed ${String(seed)}`).toEqual(b);
    }
  });

  it('CONTROL: the original, untouched, picks up nothing in play', () => {
    expect(fresh(ORIGINAL, { pool: ACQ })['acquired']).toBeUndefined();
  });
});

describe('Q40 and Q41 (docs/LOOK_PLAN.md sections 75 and 76): the rare pack, and the locked opportunists pack', () => {
  // The cards that need no new part of the body, made as Q37's and Q38's were: in the content and
  // as three edits to the original for each. The opportunists pack is locked and played only by the
  // weakened body. Both engines agree byte for byte.
  const PACKS_HERE = [
    ['Q40', 'rare', 33],
    // Queue Q46 added two opportunists of the Muscles, so the whole body here has them too.
    ['Q41', 'opportunists', 12],
  ] as const;
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract', 'eyes', 'bones', 'muscles'];
  const FULL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const deckOf = (g: Game): string[] => (g['deck'] as { dz: string }[]).map((c) => c.dz);

  for (const [queue, id, n] of PACKS_HERE) {
    const CARDS = PACKS.find((p) => p.id === id)?.brings.diseases ?? [];

    it(`${queue}: the ${id} pack is ${n} cards, each a card the engine has`, () => {
      expect(CARDS).toHaveLength(n);
      for (const dz of CARDS)
        expect(
          DECK_MORE.map((c) => c.dz),
          dz,
        ).toContain(dz);
    });

    it(`${queue}: a whole body deals every one of them, in both engines alike`, () => {
      for (const [name, E] of ENGINES) {
        const deck = deckOf(fresh(E, { pool: FULL }));
        for (const dz of CARDS) {
          const what = name === 'the port' ? 'THE PORT' : 'THE ORIGINAL';
          expect(deck, `${what} DOES NOT DEAL ${dz}`).toContain(dz);
        }
      }
    });

    it(`${queue}: each arrives when it is written on a whole body, the same in both engines`, () => {
      for (const diff of ['training', 'normal', 'hard'])
        for (const dz of CARDS) {
          const [a, b] = ENGINES.map(([name, E]) => {
            installRng(7);
            try {
              const g = fresh(E, { pool: FULL, written: [[dz]] }, diff);
              E.applyAction(g, { action: 'draw' } as never);
              expect(
                (g['invaders'] as { disease: string }[]).map((i) => i.disease),
                `${name}, ${diff}: ${dz} DID NOT ARRIVE`,
              ).toContain(dz);
              return JSON.stringify(normalise(g));
            } finally {
              restoreRng();
            }
          });
          expect(a, `${diff}: ${dz}`).toEqual(b);
        }
    });
  }

  it('Q40: the rare pack is free, and every whole body plays it', () => {
    expect(PACKS.find((p) => p.id === 'rare')?.access).toBe('free');
    const playing = MODES.filter((m) => m.packs.includes('rare')).map((m) => m.id);
    expect(playing, 'THE RARE PACK IS NOT PLAYED BY EVERY WHOLE BODY, OR BY ANOTHER MODE').toEqual([
      'fullBody',
      'newborn',
      'weakened',
    ]);
  });

  it('Q41: the opportunists pack is locked, and only the weakened body plays it', () => {
    expect(PACKS.find((p) => p.id === 'opportunists')?.access).toBe('locked');
    const playing = MODES.filter((m) => m.packs.includes('opportunists')).map((m) => m.id);
    expect(playing, 'A MODE BUT THE WEAKENED BODY PLAYS THE OPPORTUNISTS PACK').toEqual([
      'weakened',
    ]);
  });
});

describe('Q42 to Q44 (docs/LOOK_PLAN.md sections 77 to 79): the mouth and teeth, the ears, and lice and fleas', () => {
  // Two organs and a mechanic, each in a pack of its own and played only by the whole body. An
  // uncoated bacterium that reaches the Ears settles there and moves on to the brain if it is left;
  // losing the Ears never ends the game. A louse or flea that reaches the Skin settles there and
  // passes on what it carries with a bite. Both engines agree byte for byte.
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract', 'eyes', 'bones', 'mouth', 'ears'];
  const POOL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: ['vectors'] };
  const NO_VECTORS = { ...POOL, mechanics: [] };
  const card = (dz: string): Raw => {
    const c = [...port.DECK_MASTER, ...DECK_MORE].find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  const fresh = (E: Engine, cfg: Raw, diff = 'training'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const invaders = (g: Game): Raw[] => g['invaders'] as unknown as Raw[];
  const organs = (g: Game): Record<string, Raw> => g['organs'] as unknown as Record<string, Raw>;
  const log = (g: Game): string => JSON.stringify(g['log']);
  /** Puts a card on an organ's branch, one step from it, so that it arrives in the next spread. */
  function nearly(E: Engine, g: Game, dz: string, organ: string): Raw {
    const iv = E.makeInvader(g, card(dz)) as unknown as Raw;
    Object.assign(iv, { zone: 'branch', organ, step: 1 });
    delete iv['unseen'];
    invaders(g).push(iv);
    return iv;
  }
  /** Plays a turn with nothing done in it. */
  function turn(E: Engine, g: Game): void {
    for (const action of ['draw', 'beginCommand', 'endCommand'])
      E.applyAction(g, { action } as never);
  }

  for (const [queue, id, n] of [
    ['Q42', 'mouth', 6],
    ['Q43', 'ears', 4],
    ['Q44', 'lice', 4],
  ] as const) {
    it(`${queue}: the ${id} pack's ${n} cards are dealt by a whole body, in both engines alike`, () => {
      const CARDS = PACKS.find((p) => p.id === id)?.brings.diseases ?? [];
      expect(CARDS).toHaveLength(n);
      for (const dz of CARDS) {
        const [a, b] = ENGINES.map(([name, E]) => {
          installRng(7);
          try {
            const g = fresh(E, { pool: POOL, written: [[dz]] }, 'normal');
            E.applyAction(g, { action: 'draw' } as never);
            expect(
              invaders(g).map((i) => i['disease']),
              `${name}: ${dz} DID NOT ARRIVE`,
            ).toContain(dz);
            return JSON.stringify(normalise(g));
          } finally {
            restoreRng();
          }
        });
        expect(a, dz).toEqual(b);
      }
    });
  }

  it('Q42: a mouth card lands on the mouth, which is in play only where its pack is', () => {
    for (const [name, E] of ENGINES) {
      installRng(3);
      try {
        const g = fresh(E, { pool: POOL });
        const iv = E.makeInvader(g, card('Tooth decay')) as unknown as Raw;
        expect(iv['organ'], `${name}: TOOTH DECAY DID NOT LAND ON THE MOUTH`).toBe('mouth');
        expect(fresh(E, {})['organs'], name).not.toHaveProperty('mouth');
      } finally {
        restoreRng();
      }
    }
  });

  it('Q43: an uncoated bacterium settles in the Ears, and moves on to the brain if it is left', () => {
    const runs = ENGINES.map(([name, E]) => {
      installRng(5);
      try {
        const g = fresh(E, { pool: POOL });
        for (const action of ['draw', 'beginCommand']) E.applyAction(g, { action } as never);
        const iv = nearly(E, g, 'Middle ear infection', 'ears');
        E.applyAction(g, { action: 'endCommand' } as never);
        expect(log(g), `${name}: IT DID NOT SETTLE`).toContain(
          '<b>Middle ear infection</b> settled in the Ears',
        );
        const kept = invaders(g).find((x) => x['id'] === iv['id']);
        expect(kept?.['settled'], `${name}: IT WAS SPENT ON THE EARS`).toBe(3);
        for (let t = 0; t < 3; t += 1) turn(E, g);
        expect(log(g), `${name}: IT NEVER SPREAD TO THE BRAIN`).toContain(
          '<b>Middle ear infection</b> spread from the Ears to the <b>Brain</b>',
        );
        return JSON.stringify(normalise(g));
      } finally {
        restoreRng();
      }
    });
    expect(runs[0]).toEqual(runs[1]);
  });

  it('Q43: a coated bacterium in the Ears is spent there, as anywhere', () => {
    for (const [name, E] of ENGINES) {
      installRng(5);
      try {
        const g = fresh(E, { pool: POOL });
        for (const action of ['draw', 'beginCommand']) E.applyAction(g, { action } as never);
        const iv = nearly(E, g, 'Middle ear infection', 'ears');
        iv['tagged'] = true;
        E.applyAction(g, { action: 'endCommand' } as never);
        expect(log(g), `${name}: A COATED ONE SETTLED`).not.toContain('settled in the Ears');
        expect(
          invaders(g).some((x) => x['id'] === iv['id']),
          name,
        ).toBe(false);
      } finally {
        restoreRng();
      }
    }
  });

  it('Q43: losing the Ears never ends the game', () => {
    for (const [name, E] of ENGINES) {
      installRng(4);
      try {
        const g = fresh(E, { pool: POOL });
        const ears = organs(g)['ears'] as Raw;
        ears['hp'] = 0;
        ears['failed'] = true;
        turn(E, g);
        expect(g['lost'], `${name}: LOSING THE EARS ENDED THE GAME`).toBeFalsy();
      } finally {
        restoreRng();
      }
    }
  });

  it('Q44: a louse that reaches the Skin settles there, and passes on what it carries', () => {
    const runs = ENGINES.map(([name, E]) => {
      installRng(9);
      try {
        const g = fresh(E, { pool: POOL });
        for (const action of ['draw', 'beginCommand']) E.applyAction(g, { action } as never);
        const skin = organs(g)['skin'] as Raw;
        const hp = skin['hp'];
        const iv = nearly(E, g, 'Body lice', 'skin');
        E.applyAction(g, { action: 'endCommand' } as never);
        expect(log(g), `${name}: THE LICE DID NOT SETTLE`).toContain(
          '<b>Body lice</b> settled on the Skin',
        );
        expect(skin['hp'], `${name}: SETTLING HURT THE SKIN`).toBe(hp);
        expect(invaders(g).find((x) => x['id'] === iv['id'])?.['lodged'], name).toBe(true);
        for (let t = 0; t < 3; t += 1) turn(E, g);
        expect(log(g), `${name}: THE LICE PASSED NOTHING ON`).toMatch(
          /<b>Body lice<\/b> passed on <b>(Epidemic typhus|Trench fever|Louse-borne relapsing fever)<\/b> with a bite/,
        );
        expect(
          invaders(g).some((x) => x['carrier'] === 'Body lice'),
          `${name}: A PASSED-ON GERM DOES NOT SAY WHAT CARRIED IT`,
        ).toBe(true);
        return JSON.stringify(normalise(g));
      } finally {
        restoreRng();
      }
    });
    expect(runs[0]).toEqual(runs[1]);
  });

  it('Q44: without the mechanic, a louse that reaches the Skin hits it as any card does', () => {
    for (const [name, E] of ENGINES) {
      installRng(9);
      try {
        const g = fresh(E, { pool: NO_VECTORS });
        expect(g['vectors'], name).toBeUndefined();
        for (const action of ['draw', 'beginCommand']) E.applyAction(g, { action } as never);
        nearly(E, g, 'Body lice', 'skin');
        E.applyAction(g, { action: 'endCommand' } as never);
        expect(log(g), `${name}: IT SETTLED WITHOUT THE MECHANIC`).not.toContain('settled on the');
        expect(log(g), name).toContain('<b>Body lice</b> infected');
      } finally {
        restoreRng();
      }
    }
  });

  it('Q42 to Q44: the mouth and ears packs are locked, lice free, and only whole bodies play them', () => {
    expect(PACKS.find((p) => p.id === 'mouth')?.access).toBe('locked');
    expect(PACKS.find((p) => p.id === 'ears')?.access).toBe('locked');
    expect(PACKS.find((p) => p.id === 'lice')?.access).toBe('free');
    for (const id of ['mouth', 'ears', 'lice'])
      expect(
        MODES.filter((m) => m.packs.includes(id)).map((m) => m.id),
        id,
      ).toEqual(['fullBody', 'newborn', 'weakened']);
  });
});

describe('Q45 (docs/LOOK_PLAN.md section 80): the cards the parts already built can hold', () => {
  // Forty-one named diseases that go to the mouth, the eyes, the skin, the gut, the tract or the
  // bones and joints, made as Q40's were: in the content and as edits to the original. Four of them
  // live on the body and come from its own flora. Both engines agree byte for byte.
  const CARDS = PACKS.find((p) => p.id === 'extra')?.brings.diseases ?? [];
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [...BODY_TODAY, 'skin', 'gut', 'tract', 'eyes', 'bones', 'mouth'];
  const FULL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: ['ownFlora'] };
  const fresh = (E: Engine, cfg: Raw, diff = 'normal'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const deckOf = (g: Game): string[] => (g['deck'] as { dz: string }[]).map((c) => c.dz);

  it('Q45: the extra pack is 41 cards, each a card the engine has', () => {
    expect(CARDS).toHaveLength(41);
    for (const dz of CARDS)
      expect(
        DECK_MORE.map((c) => c.dz),
        dz,
      ).toContain(dz);
  });

  it('Q45: a whole body deals every one of them, in both engines alike', () => {
    for (const [name, E] of ENGINES) {
      const deck = deckOf(fresh(E, { pool: FULL }));
      for (const dz of CARDS) {
        const what = name === 'the port' ? 'THE PORT' : 'THE ORIGINAL';
        expect(deck, `${what} DOES NOT DEAL ${dz}`).toContain(dz);
      }
    }
  });

  it('Q45: each arrives when it is written on a whole body, the same in both engines', () => {
    for (const diff of ['training', 'normal', 'hard'])
      for (const dz of CARDS) {
        const [a, b] = ENGINES.map(([name, E]) => {
          installRng(7);
          try {
            const g = fresh(E, { pool: FULL, written: [[dz]] }, diff);
            E.applyAction(g, { action: 'draw' } as never);
            expect(
              (g['invaders'] as { disease: string }[]).map((i) => i.disease),
              `${name}, ${diff}: ${dz} DID NOT ARRIVE`,
            ).toContain(dz);
            return JSON.stringify(normalise(g));
          } finally {
            restoreRng();
          }
        });
        expect(a, `${diff}: ${dz}`).toEqual(b);
      }
  });

  it('Q45: the four that live on the body come from their home, through no door', () => {
    for (const [dz, home] of [
      ['Lemierre syndrome', 'mouth'],
      ['Strep anginosus abscess', 'mouth'],
      ['Kingella kingae infection', 'mouth'],
      ['Pityriasis versicolor', 'skin'],
    ] as const) {
      installRng(7);
      try {
        const g = fresh(port as unknown as Engine, { pool: FULL, written: [[dz]] });
        (port as unknown as Engine).applyAction(g, { action: 'draw' } as never);
        const iv = (g['invaders'] as { disease: string; flora?: string }[]).find(
          (i) => i.disease === dz,
        );
        expect(iv?.flora, `${dz} DID NOT COME FROM THE ${home.toUpperCase()}`).toBe(home);
      } finally {
        restoreRng();
      }
    }
  });

  it('Q45: the extra pack is free, and every whole body plays it', () => {
    expect(PACKS.find((p) => p.id === 'extra')?.access).toBe('free');
    expect(MODES.filter((m) => m.packs.includes('extra')).map((m) => m.id)).toEqual([
      'fullBody',
      'newborn',
      'weakened',
    ]);
  });
});

describe('Q46 (docs/LOOK_PLAN.md section 81): the Muscles', () => {
  // An organ of the body's structure, fed from the blood and a Wound, whose loss never ends the
  // game. Muscle that is damaged spills myoglobin, which the kidneys must clear, so each time the
  // muscles are damaged the kidneys are hurt too on a roll of 1 or 2. Both engines agree byte for
  // byte.
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [
    ...BODY_TODAY,
    'skin',
    'gut',
    'tract',
    'eyes',
    'bones',
    'mouth',
    'ears',
    'muscles',
  ];
  const POOL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const NO_MUSCLES = { ...POOL, organs: ORGANS_FULL.filter((o) => o !== 'muscles') };
  const card = (dz: string): Raw => {
    const c = [...port.DECK_MASTER, ...DECK_MORE].find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  const fresh = (E: Engine, cfg: Raw, diff = 'training'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const invaders = (g: Game): Raw[] => g['invaders'] as unknown as Raw[];
  const organs = (g: Game): Record<string, Raw> => g['organs'] as unknown as Record<string, Raw>;
  const log = (g: Game): string => JSON.stringify(g['log']);
  const deckOf = (g: Game): string[] => (g['deck'] as { dz: string }[]).map((c) => c.dz);
  const CARDS = PACKS.find((p) => p.id === 'muscles')?.brings.diseases ?? [];

  it('Q46: the muscles pack is three cards, locked, and every whole body plays it', () => {
    expect(CARDS).toEqual([
      'Trichinosis',
      'Tropical pyomyositis',
      'Clostridium sordellii infection',
    ]);
    expect(PACKS.find((p) => p.id === 'muscles')?.access).toBe('locked');
    expect(MODES.filter((m) => m.packs.includes('muscles')).map((m) => m.id)).toEqual([
      'fullBody',
      'newborn',
      'weakened',
    ]);
    for (const [name, E] of ENGINES) {
      const deck = deckOf(fresh(E, { pool: POOL }, 'normal'));
      for (const dz of CARDS) expect(deck, `${name} DOES NOT DEAL ${dz}`).toContain(dz);
    }
  });

  it('Q46: each time the muscles are damaged the kidneys may be hurt too, on a 1 or 2', () => {
    let hurt = 0;
    let spared = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const runs = ENGINES.map(([name, E]) => {
        installRng(seed);
        try {
          const g = fresh(E, { pool: POOL });
          for (const action of ['draw', 'beginCommand']) E.applyAction(g, { action } as never);
          const iv = E.makeInvader(g, card('Tropical pyomyositis')) as unknown as Raw;
          Object.assign(iv, { zone: 'branch', organ: 'muscles', step: 1 });
          invaders(g).push(iv);
          const kidneys = organs(g)['kidneys'] as Raw;
          const before = kidneys['hp'] as number;
          const muscles = (organs(g)['muscles'] as Raw)['hp'] as number;
          E.applyAction(g, { action: 'endCommand' } as never);
          const after = kidneys['hp'] as number;
          if ((organs(g)['muscles'] as Raw)['hp'] === muscles) return null;
          const line = log(g).includes('The damaged Muscles also hurt the <b>Kidneys</b>');
          if (!line)
            expect(
              after,
              `${name}, seed ${seed}: THE KIDNEYS FELL WITH NO WORD OF THE MUSCLES`,
            ).toBe(before);
          else
            expect(
              after,
              `${name}, seed ${seed}: THE LOG SAYS SO, THE KIDNEYS DID NOT FALL`,
            ).toBeLessThan(before);
          if (line) hurt += 1;
          else spared += 1;
          return JSON.stringify(normalise(g));
        } finally {
          restoreRng();
        }
      });
      expect(runs[0], `seed ${seed}`).toEqual(runs[1]);
    }
    expect(hurt, 'THE KIDNEYS WERE NEVER HURT BY THE MUSCLES').toBeGreaterThan(0);
    expect(spared, 'THE KIDNEYS WERE HURT EVERY TIME').toBeGreaterThan(0);
  });

  it('Q46: losing the muscles never ends the game', () => {
    for (const [name, E] of ENGINES) {
      installRng(4);
      try {
        const g = fresh(E, { pool: POOL });
        const m = organs(g)['muscles'] as Raw;
        m['hp'] = 0;
        m['failed'] = true;
        for (const action of ['draw', 'beginCommand', 'endCommand'])
          E.applyAction(g, { action } as never);
        expect(g['lost'], `${name}: LOSING THE MUSCLES ENDED THE GAME`).toBeFalsy();
      } finally {
        restoreRng();
      }
    }
  });

  it('Q46: gas gangrene goes to the muscles where they are in play, and elsewhere where not', () => {
    for (const [name, E] of ENGINES) {
      const seen = new Set<string>();
      const without = new Set<string>();
      for (let seed = 1; seed <= 30; seed += 1) {
        installRng(seed);
        try {
          seen.add(
            (E.makeInvader(fresh(E, { pool: POOL }), card('Gas gangrene')) as unknown as Raw)[
              'organ'
            ] as string,
          );
          without.add(
            (E.makeInvader(fresh(E, { pool: NO_MUSCLES }), card('Gas gangrene')) as unknown as Raw)[
              'organ'
            ] as string,
          );
        } finally {
          restoreRng();
        }
      }
      // A Wound card lands on the muscles, its door's own organ, as Typhoid lands on the gut.
      expect([...seen], `${name}: WITH THE MUSCLES`).toEqual(['muscles']);
      expect(without.has('muscles'), `${name}: WITHOUT THE MUSCLES`).toBe(false);
    }
  });
});

describe('Q47 (docs/LOOK_PLAN.md section 82): the throat and sinuses', () => {
  // A barrier fed straight from the Nose, as the Gut is from the Gut: a germ by the Nose that heads
  // for it lands on it; while it is damaged, germs by the Nose start one step further in, and on
  // Hard one more infection may arrive. Its loss ends the game. Both engines agree byte for byte.
  const ALL_DISEASES = [...port.DECK_MASTER, ...DECK_MORE].filter((c) => !c.novel).map((c) => c.dz);
  const ORGANS_FULL = [
    ...BODY_TODAY,
    'skin',
    'gut',
    'tract',
    'eyes',
    'bones',
    'mouth',
    'ears',
    'muscles',
    'throat',
  ];
  const POOL = { diseases: ALL_DISEASES, organs: ORGANS_FULL, mechanics: [] };
  const NO_THROAT = { ...POOL, organs: ORGANS_FULL.filter((o) => o !== 'throat') };
  const THROAT_ONLY = { ...POOL, organs: [...BODY_TODAY, 'throat'] };
  const MOUTH_ONLY = { ...POOL, organs: [...BODY_TODAY, 'mouth'] };
  const card = (dz: string): Raw => {
    const c = [...port.DECK_MASTER, ...DECK_MORE].find((x) => x.dz === dz);
    if (!c) throw new Error(`there is no card "${dz}": this test is aimed at nothing`);
    return { ...c };
  };
  const fresh = (E: Engine, cfg: Raw, diff = 'training'): Game =>
    E.newGame({ difficulty: diff, ...cfg }) as Game;
  const organs = (g: Game): Record<string, Raw> => g['organs'] as unknown as Record<string, Raw>;
  const hurt = (g: Game, organ: string): void => {
    const o = organs(g)[organ];
    if (!o) throw new Error(`the ${organ} is not in this game`);
    o['hp'] = (o['max'] as number) - 1;
  };
  const place = (E: Engine, g: Game, c: Raw): Raw => E.makeInvader(g, c) as unknown as Raw;
  const deckOf = (g: Game): string[] => (g['deck'] as { dz: string }[]).map((c) => c.dz);
  const CARDS = PACKS.find((p) => p.id === 'throat')?.brings.diseases ?? [];
  const NOSE_LEN = port.ROUTES.nose.len;

  it('Q47: the throat pack is four cards, locked, and every whole body plays it', () => {
    expect(CARDS).toEqual([
      'Halzoun',
      'Arcanobacterium sore throat',
      'Lagochilascariasis',
      'Throat fluke infection',
    ]);
    expect(PACKS.find((p) => p.id === 'throat')?.access).toBe('locked');
    expect(MODES.filter((m) => m.packs.includes('throat')).map((m) => m.id)).toEqual([
      'fullBody',
      'newborn',
      'weakened',
    ]);
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: POOL }, 'normal');
      expect(g['organList'], name).toContain('throat');
      const deck = deckOf(g);
      for (const dz of CARDS) expect(deck, `${name} DOES NOT DEAL ${dz}`).toContain(dz);
    }
  });

  it('Q47: a Nose card for the throat lands on it, and walks the Nose without it', () => {
    for (const [name, E] of ENGINES)
      for (const dz of ['Arcanobacterium sore throat', 'Strep throat', 'Croup', 'Common cold']) {
        expect(
          place(E, fresh(E, { pool: POOL }), card(dz)),
          `${name}: ${dz.toUpperCase()} DID NOT LAND ON THE THROAT`,
        ).toMatchObject({ zone: 'branch', organ: 'throat', step: 2 });
        expect(place(E, fresh(E, { pool: NO_THROAT }), card(dz)), `${name}: ${dz}`).toMatchObject({
          zone: 'route',
          step: NOSE_LEN,
        });
      }
  });

  it('Q47: while the throat is damaged, germs by the Nose start one step further in, and no other', () => {
    for (const [name, E] of ENGINES) {
      const g = fresh(E, { pool: THROAT_ONLY });
      hurt(g, 'throat');
      expect(
        place(E, g, card('Influenza')),
        `${name}: A DAMAGED THROAT LET NOTHING IN FURTHER`,
      ).toMatchObject({ zone: 'route', step: NOSE_LEN - 1 });
      expect(place(E, g, card('Cholera')), name).toMatchObject({ step: port.ROUTES.gut.len });
    }
  });

  function play(
    E: Engine,
    seed: number,
    pool: Raw,
    broken: string,
  ): { log: string; state: string } {
    installRng(seed);
    try {
      const g = fresh(E, { pool }, 'hard');
      hurt(g, broken);
      for (let t = 0; t < 4 && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand'])
          E.applyAction(g, { action } as never);
      return { log: JSON.stringify(g['log']), state: JSON.stringify(normalise(g)) };
    } finally {
      restoreRng();
    }
  }

  it('Q47: on Hard a damaged throat or mouth lets one more in and names itself, never the tract', () => {
    const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);
    for (const [broken, pool, said] of [
      ['throat', THROAT_ONLY, 'The sore throat lets one more infection in.'],
      ['mouth', MOUTH_ONLY, 'The sore mouth lets one more infection in.'],
    ] as const) {
      let n = 0;
      for (const seed of SEEDS) {
        const [a, b] = ENGINES.map(([, E]) => play(E, seed, pool, broken));
        expect(a?.log, `A DAMAGED ${broken.toUpperCase()} WAS SAID TO BE THE TRACT`).not.toContain(
          'The inflamed tract',
        );
        expect(a?.state, `${broken}, seed ${String(seed)}`).toEqual(b?.state);
        if (a?.log.includes(said)) n += 1;
      }
      expect(n, `A DAMAGED ${broken.toUpperCase()} NEVER LET ONE MORE IN ON HARD`).toBeGreaterThan(
        0,
      );
    }
  });

  it('Q47: losing the throat ends the game', () => {
    for (const [name, E] of ENGINES) {
      installRng(4);
      try {
        const g = fresh(E, { pool: POOL });
        const o = organs(g)['throat'] as Raw;
        o['hp'] = 0;
        o['failed'] = true;
        for (const action of ['draw', 'beginCommand', 'endCommand'])
          E.applyAction(g, { action } as never);
        expect(g['lost'], `${name}: LOSING THE THROAT DID NOT END THE GAME`).toBeTruthy();
      } finally {
        restoreRng();
      }
    }
  });
});

describe('Q48 (docs/LOOK_PLAN.md section 86): an outbreak', () => {
  // A scenario's outbreak: its disease's chance of arriving turn by turn, the chance of an ordinary
  // draw, the turn it is named and the turn it stops arriving, and its last turn. Until it is named
  // it arrives as an unknown infection. Both engines agree byte for byte.
  const OUTBREAK = {
    arrivals: [{ dz: 'Nipah', chance: [0, 0.6, 0.6, 0.6, 0.3, 0.3] }],
    background: 0.2,
    events: [
      { turn: 3, kind: 'reveal', dz: 'Nipah' },
      { turn: 6, kind: 'stop', dz: 'Nipah' },
    ],
    lastTurn: 8,
  };
  const CFG = { difficulty: 'training', written: [['Nipah']], outbreak: OUTBREAK };
  type Line = { t: number; msg: string };

  function play(E: Engine, seed: number, turns: number): Game {
    installRng(seed);
    try {
      const g = E.newGame(CFG) as Game;
      for (let t = 0; t < turns && !g['lost'] && !g['won']; t += 1)
        for (const action of ['draw', 'beginCommand', 'endCommand'])
          E.applyAction(g, { action } as never);
      return g;
    } finally {
      restoreRng();
    }
  }
  const lines = (g: Game): Line[] => (g['log'] as Line[]).slice().reverse();

  it('Q48: an outbreak plays alike in both engines, ends on its own turn, with no crisis and no Pathogen X', () => {
    for (const seed of Array.from({ length: 30 }, (_, i) => i + 1)) {
      const [a, b] = ENGINES.map(([, E]) => play(E, seed, 8));
      expect(JSON.stringify(normalise(a as Game)), `seed ${String(seed)}`).toEqual(
        JSON.stringify(normalise(b as Game)),
      );
    }
    for (const [name, E] of ENGINES) {
      installRng(3);
      try {
        const g = E.newGame(CFG) as Game;
        expect(g['maxTurn'], `${name}: THE OUTBREAK DID NOT END ON ITS OWN TURN`).toBe(8);
        expect(
          Object.keys((g['events'] ?? {}) as object),
          `${name}: AN OUTBREAK HAD A CRISIS`,
        ).toEqual([]);
        expect(g['novelTurn'], `${name}: AN OUTBREAK HAD PATHOGEN X`).toBeUndefined();
        expect(
          (g['deck'] as { dz: string }[]).map((c) => c.dz),
          name,
        ).not.toContain('Nipah');
      } finally {
        restoreRng();
      }
    }
  });

  it('Q48: it arrives unknown until it is named, and arrives no more once it is stopped', () => {
    let lateArrivals = 0;
    for (const [name, E] of ENGINES)
      for (const seed of Array.from({ length: 30 }, (_, i) => i + 1)) {
        const g = play(E, seed, 8);
        const log = lines(g);
        const first = log.find((l) => l.t === 1 && /infection entered/i.test(l.msg));
        expect(
          first?.msg,
          `${name}, seed ${String(seed)}: TURN 1 WAS NOT AN UNKNOWN INFECTION`,
        ).toBe('An unknown infection entered. Nobody yet knows what it is.');
        expect(
          log.some(
            (l) => l.t === 3 && l.msg === 'The infection has been identified: <b>Nipah</b>.',
          ),
          `${name}: NIPAH WAS NEVER NAMED`,
        ).toBe(true);
        expect(
          log.some((l) => l.t >= 3 && l.msg.startsWith('An unknown infection entered')),
          `${name}, seed ${String(seed)}: AN UNKNOWN INFECTION CAME AFTER IT WAS NAMED`,
        ).toBe(false);
        expect(
          log.some((l) => l.t >= 6 && l.msg.includes('<b>Nipah</b> entered')),
          `${name}, seed ${String(seed)}: NIPAH ARRIVED AFTER IT WAS STOPPED`,
        ).toBe(false);
        lateArrivals += log.filter(
          (l) => l.t >= 2 && l.t < 6 && /Nipah<\/b> entered|unknown infection entered/.test(l.msg),
        ).length;
      }
    expect(lateArrivals, 'NIPAH NEVER ARRIVED BY ITS CHANCES').toBeGreaterThan(0);
  });

  it('Q48: an outbreak is refused when it is no outbreak', () => {
    const bad = [
      { ...OUTBREAK, arrivals: [{ dz: 'No such disease', chance: [0.5] }], events: [] },
      { ...OUTBREAK, arrivals: [{ dz: 'Nipah', chance: [1.5] }] },
      {
        ...OUTBREAK,
        arrivals: [
          { dz: 'Nipah', chance: [0.7] },
          { dz: 'Cholera', chance: [0.7] },
        ],
      },
      { ...OUTBREAK, events: [{ turn: 3, kind: 'reveal', dz: 'Cholera' }] },
      { ...OUTBREAK, background: -1 },
    ];
    for (const [name, E] of ENGINES)
      for (const o of bad)
        expect(() => E.newGame({ difficulty: 'training', outbreak: o }), name).toThrow(/newGame/);
  });
});

describe('Q49 (docs/LOOK_PLAN.md section 87): a disease new to the body, in an outbreak', () => {
  // An outbreak's disease may be new to the body: no antibody fits it until the B-Cells find the
  // matching clone, a step a turn, and it still hides inside cells as a virus does. And it may have
  // no vaccine. Both engines agree byte for byte.
  const OUTBREAK = {
    arrivals: [{ dz: 'Nipah', chance: [0, 0.6, 0.6, 0.6, 0.3], novel: true, noVaccine: true }],
    background: 0.2,
    events: [
      { turn: 3, kind: 'reveal', dz: 'Nipah' },
      { turn: 6, kind: 'stop', dz: 'Nipah' },
    ],
    lastTurn: 8,
  };
  const CFG = { difficulty: 'hard', written: [['Nipah']], outbreak: OUTBREAK };
  type Out = { ok: boolean; error?: string };

  function play(E: Engine, seed: number, turns: number): { g: Game; said: string[] } {
    installRng(seed);
    const said: string[] = [];
    try {
      const g = E.newGame(CFG) as Game;
      for (let t = 0; t < turns && !g['lost'] && !g['won']; t += 1) {
        E.applyAction(g, { action: 'draw' } as never);
        E.applyAction(g, { action: 'beginCommand' } as never);
        for (const a of [
          { action: 'clonalSelection' },
          { action: 'clonalSelection' },
          { action: 'vaccinate', disease: 'Nipah' },
        ]) {
          const r = E.applyAction(g, a as never) as Out;
          if (!r.ok && r.error) said.push(r.error);
        }
        E.applyAction(g, { action: 'endCommand' } as never);
      }
      return { g, said };
    } finally {
      restoreRng();
    }
  }

  it('Q49: it plays alike in both engines', () => {
    for (const seed of Array.from({ length: 30 }, (_, i) => i + 1)) {
      const [a, b] = ENGINES.map(([, E]) => play(E, seed, 8));
      expect(JSON.stringify(normalise(a?.g as Game)), `seed ${String(seed)}`).toEqual(
        JSON.stringify(normalise(b?.g as Game)),
      );
      expect(a?.said, `seed ${String(seed)}`).toEqual(b?.said);
    }
  });

  it('Q49: it arrives new to the body, its clone is found a step a turn, and there is no vaccine', () => {
    for (const [name, E] of ENGINES) {
      installRng(5);
      try {
        const g = E.newGame(CFG) as Game;
        E.applyAction(g, { action: 'draw' } as never);
        const nipah = (g['invaders'] as { disease: string; novel?: boolean }[]).find(
          (iv) => iv.disease === 'Nipah',
        );
        expect(nipah?.novel, `${name}: NIPAH DID NOT ARRIVE NEW TO THE BODY`).toBe(true);
      } finally {
        restoreRng();
      }
      const { g, said } = play(E, 5, 3);
      expect(said, `${name}: THE CLONE SEARCH WENT TWO STEPS IN ONE TURN`).toContain(
        'Your B-Cells have searched this turn. The search goes on next turn.',
      );
      expect(g['cloneFound'], `${name}: THE CLONE WAS NOT FOUND IN THREE TURNS`).toBe(true);
      expect(said, `${name}: A VACCINE WAS MADE AGAINST NIPAH`).toContain(
        'There is no vaccine against Nipah yet.',
      );
      expect((g['vaccine'] as Record<string, number>)['Nipah'] ?? 0, name).toBe(0);
      const early = play(E, 5, 2).g;
      expect(early['cloneFound'], `${name}: THE CLONE WAS FOUND IN TWO TURNS`).toBe(false);
    }
  });

  it('Q49: it still hides inside cells, as a virus does', () => {
    for (const [name, E] of ENGINES) {
      let hid = 0;
      for (const seed of Array.from({ length: 30 }, (_, i) => i + 1)) {
        const { g } = play(E, seed, 6);
        hid += (g['invaders'] as { disease: string; type: string }[]).filter(
          (iv) => iv.disease === 'Nipah' && iv.type === 'hidden',
        ).length;
      }
      expect(hid, `${name}: NIPAH NEVER HID INSIDE A CELL`).toBeGreaterThan(0);
    }
  });

  it('Q49: an outbreak with no disease new to the body searches as before', () => {
    // The standard game's clone search (Pathogen X) is untouched: two steps in one turn are allowed.
    for (const [name, E] of ENGINES) {
      installRng(2);
      try {
        const g = E.newGame({ difficulty: 'hard' }) as Game;
        g['novelSeen'] = true;
        E.applyAction(g, { action: 'draw' } as never);
        E.applyAction(g, { action: 'beginCommand' } as never);
        const a = E.applyAction(g, { action: 'clonalSelection' } as never) as Out;
        const b = E.applyAction(g, { action: 'clonalSelection' } as never) as Out;
        expect([a.ok, b.ok], `${name}: THE STANDARD GAME'S SEARCH WAS SLOWED`).toEqual([
          true,
          true,
        ]);
      } finally {
        restoreRng();
      }
    }
  });
});

describe('Q50 (docs/LOOK_PLAN.md section 88): an outbreak the player responds to', () => {
  // The outbreak's disease arrives on top of the turn's other infections, at a set step, already
  // inside cells, and nobody knows what it is until the player's doctors name it. The player may
  // guess its name, send samples to the lab, protect the hospital and trace contacts. The Killer
  // T-Cell waits for the matching clone, as the antibodies do. Both engines agree byte for byte.
  const RESPONSE = {
    dz: 'Nipah',
    answer: 'nipah',
    suspects: ['nipah', 'je', 'herpes', 'malaria'],
    nameBy: 5,
    cost: { guess: 1, lab: 2, protect: 2, trace: 3 },
    protectTimes: 0.5,
    traceAfter: 2,
  };
  const OUTBREAK = {
    arrivals: [
      {
        dz: 'Nipah',
        chance: [1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
        novel: true,
        noVaccine: true,
        onTop: true,
        at: { organ: 'brain', step: 2 },
        insideCells: true,
      },
    ],
    background: 0.15,
    events: [],
    lastTurn: 8,
    response: RESPONSE,
  };
  const CFG = { difficulty: 'hard', outbreak: OUTBREAK };
  type Out = { ok: boolean; error?: string };
  type Iv = { disease: string; type: string; zone: string; organ?: string; step: number };
  type Act = Record<string, unknown>;

  function play(
    E: Engine,
    seed: number,
    turns: number,
    plan: (turn: number) => Act[],
  ): { g: Game; said: string[] } {
    installRng(seed);
    const said: string[] = [];
    try {
      const g = E.newGame(CFG) as Game;
      for (let t = 0; t < turns && !g['lost'] && !g['won']; t += 1) {
        E.applyAction(g, { action: 'draw' } as never);
        E.applyAction(g, { action: 'beginCommand' } as never);
        for (const a of plan(g['turn'] as number)) {
          const r = E.applyAction(g, a as never) as Out;
          if (!r.ok && r.error) said.push(r.error);
        }
        E.applyAction(g, { action: 'endCommand' } as never);
      }
      return { g, said };
    } finally {
      restoreRng();
    }
  }
  const response = (g: Game): Record<string, unknown> =>
    (g['outbreak'] as { response: Record<string, unknown> }).response;
  const BUSY = (turn: number): Act[] =>
    turn === 1
      ? [
          { action: 'outbreakProtect' },
          { action: 'outbreakGuess', suspect: 'je' },
          { action: 'outbreakGuess', suspect: 'herpes' },
        ]
      : turn === 2
        ? [
            { action: 'outbreakGuess', suspect: 'je' },
            { action: 'outbreakGuess', suspect: 'nipah' },
          ]
        : turn === 3
          ? [{ action: 'outbreakTrace' }]
          : turn === 4
            ? [{ action: 'outbreakProtect' }, { action: 'outbreakLab' }]
            : [];

  it('Q50: it plays alike in both engines', () => {
    for (const seed of Array.from({ length: 30 }, (_, i) => i + 1))
      for (const plan of [
        BUSY,
        (): Act[] => [],
        (t: number): Act[] => (t === 1 ? [{ action: 'outbreakLab' }] : []),
      ]) {
        const [a, b] = ENGINES.map(([, E]) => play(E, seed, 8, plan));
        expect(JSON.stringify(normalise(a?.g as Game)), `seed ${String(seed)}`).toEqual(
          JSON.stringify(normalise(b?.g as Game)),
        );
        expect(a?.said, `seed ${String(seed)}`).toEqual(b?.said);
      }
  });

  it('Q50: it arrives on top, near the brain, inside cells, unknown; and cells cannot name it', () => {
    for (const [name, E] of ENGINES) {
      installRng(4);
      try {
        const g = E.newGame(CFG) as Game;
        E.applyAction(g, { action: 'draw' } as never);
        const nipah = (g['invaders'] as (Iv & { unknown?: boolean })[]).filter(
          (iv) => iv.disease === 'Nipah',
        );
        expect(nipah.length, `${name}: NIPAH DID NOT ARRIVE ON TURN 1`).toBe(1);
        expect(
          [nipah[0]?.zone, nipah[0]?.organ, nipah[0]?.step, nipah[0]?.type, nipah[0]?.unknown],
          `${name}: NIPAH DID NOT ARRIVE INSIDE CELLS, UNKNOWN, TWO STEPS FROM THE BRAIN`,
        ).toEqual(['branch', 'brain', 2, 'hidden', true]);
        expect(
          (g['invaders'] as Iv[]).length,
          `${name}: NIPAH TOOK THE TURN'S OWN INFECTION'S PLACE`,
        ).toBeGreaterThanOrEqual(1);
      } finally {
        restoreRng();
      }
      // With nothing done, it is named on turn 5 and not before, whatever stands beside it.
      for (const seed of [1, 2, 3]) {
        const { g } = play(E, seed, 4, () => []);
        expect(response(g)['named'], `${name}: IT WAS NAMED BEFORE TURN 5`).toBe(false);
        const later = play(E, seed, 5, () => []).g;
        if (later['lost']) continue;
        expect(response(later)['named'], `${name}: IT WAS NOT NAMED ON TURN 5`).toBe(true);
      }
    }
  });

  it('Q50: a guess, the lab, protecting the hospital and tracing contacts', () => {
    // A seed whose body lives to turn 5 with nothing done for it but the doctors' work, found on
    // the original as ruled, so that a fault put in the port is reported for what it is.
    const port = ENGINES[1]?.[1] as Engine;
    const seed =
      Array.from({ length: 60 }, (_, i) => i + 1).find((s) => !play(port, s, 8, BUSY).g['lost']) ??
      0;
    expect(seed, 'NO SEED LIVES TO THE END').toBeGreaterThan(0);
    for (const [name, E] of ENGINES) {
      const { g, said } = play(E, seed, 4, BUSY);
      const r = response(g);
      expect(said, `${name}: THE HOSPITAL WAS PROTECTED BEFORE THE GERM WAS NAMED`).toContain(
        'Name the germ first.',
      );
      expect(said, `${name}: TWO GUESSES WERE MADE IN ONE TURN`).toContain(
        'You have guessed this turn. You may guess again next turn.',
      );
      expect(said, `${name}: A SUSPECT RULED OUT WAS GUESSED AGAIN`).toContain(
        'That is not one of the suspects.',
      );
      expect(r['ruledOut'], `${name}: A WRONG GUESS DID NOT RULE IT OUT`).toEqual(['je']);
      expect(r['named'], `${name}: A RIGHT GUESS DID NOT NAME IT`).toBe(true);
      expect(r['traceStop'], `${name}: TRACING DID NOT STOP IT TWO TURNS ON`).toBe(5);
      expect(r['protected'], name).toBe(true);
      expect(said, `${name}: THE LAB WAS SENT FOR A GERM ALREADY NAMED`).toContain(
        'That has been done already.',
      );
      const traced = play(E, seed, 8, BUSY).g;
      const log = (traced['log'] as unknown as { t: number; msg: string }[]).slice().reverse();
      expect(
        log.some((l) => l.t >= 5 && /Nipah<\/b> entered|unknown infection entered/.test(l.msg)),
        `${name}: NIPAH ARRIVED AFTER ITS CONTACTS WERE TRACED`,
      ).toBe(false);
      expect(
        response(traced)['prevented'],
        `${name}: NOTHING WAS SAID TO BE SPARED`,
      ).toBeGreaterThan(0);
      // Protecting the hospital alone, with no tracing, still spares some: its chance is cut.
      const guarded = play(E, seed, 5, (t) =>
        t === 1
          ? [{ action: 'outbreakGuess', suspect: 'nipah' }, { action: 'outbreakProtect' }]
          : [],
      ).g;
      expect(
        response(guarded)['prevented'],
        `${name}: PROTECTING THE HOSPITAL SPARED NOBODY`,
      ).toBeGreaterThan(0);
      // The lab names it at the next turn's draw.
      const lab = play(E, seed, 2, (t) => (t === 1 ? [{ action: 'outbreakLab' }] : [])).g;
      expect(response(lab)['named'], `${name}: THE LAB'S ANSWER DID NOT COME NEXT TURN`).toBe(true);
    }
  });

  it('Q50: the Killer T-Cell cannot strike it until its clone is found; the NK Cell can', () => {
    for (const [name, E] of ENGINES) {
      installRng(4);
      try {
        const g = E.newGame(CFG) as Game;
        E.applyAction(g, { action: 'draw' } as never);
        const q = (E as unknown as { snipeTargets: (g: Game) => Iv[] }).snipeTargets;
        const tcell = (g['cells'] as unknown as Record<string, Record<string, unknown>>)['tcell'];
        if (tcell) Object.assign(tcell, { zone: 'branch', organ: 'brain', step: 2, alive: true });
        expect(
          q(g).some((iv) => iv.disease === 'Nipah'),
          `${name}: THE KILLER T-CELL STRUCK A GERM NEW TO THE BODY BEFORE ITS CLONE WAS FOUND`,
        ).toBe(false);
        g['cloneFound'] = true;
        expect(
          q(g).some((iv) => iv.disease === 'Nipah'),
          `${name}: THE CLONE FOUND DID NOT HELP`,
        ).toBe(true);
      } finally {
        restoreRng();
      }
    }
  });

  it('Q50: an outbreak response is refused when it is no response', () => {
    const bad = [
      { ...OUTBREAK, response: { ...RESPONSE, dz: 'Cholera' } },
      { ...OUTBREAK, response: { ...RESPONSE, answer: 'measles' } },
      { ...OUTBREAK, response: { ...RESPONSE, nameBy: 0 } },
      { ...OUTBREAK, response: { ...RESPONSE, cost: { ...RESPONSE.cost, lab: -1 } } },
      { ...OUTBREAK, arrivals: [{ ...OUTBREAK.arrivals[0], at: { organ: 'brain', step: 9 } }] },
    ];
    for (const [name, E] of ENGINES)
      for (const o of bad)
        expect(() => E.newGame({ difficulty: 'hard', outbreak: o }), name).toThrow(/newGame/);
  });
});
