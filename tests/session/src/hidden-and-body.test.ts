/**
 * WHAT THE FULL BODY'S SCREENS ARE TOLD (ruled 22 December 2026, the full-body board on UAT).
 *
 * Three things the session hands the play screen in the hidden modes, read as the play screen
 * reads them: an infection that arrived unseen, with the Eyes damaged (queue Q28), is the unknown
 * pathogen everywhere the screens look, and its name is nowhere in what they are given; a weakened
 * body's long-term conditions (Q31) are chips of the top bar, one each; and a newborn's infection
 * from its mother (Q30) says so on its card. A game without them, today's, is told none of it.
 */

import { describe, expect, it } from 'vitest';

import { DECK_MASTER, MODES } from '@immunity-wars/content';
import * as engine from '@immunity-wars/engine';
import { LocalSession, MemoryStorage, poolFor } from '@immunity-wars/session';
import { hideUnseen } from '@immunity-wars/session-core';
import { buildNodeModel, effectChips, placeName, planningModel } from '@immunity-wars/ui';

type Raw = Record<string, unknown>;

const mode = (id: string): { packs: readonly string[] } => {
  const m = (MODES as readonly { id: string; packs: readonly string[] }[]).find((x) => x.id === id);
  if (!m) throw new Error(`there is no "${id}" mode: this test is aimed at nothing`);
  return m;
};

const card = (dz: string): Raw => {
  const c = (DECK_MASTER as readonly { dz: string }[]).find((x) => x.dz === dz);
  if (!c) throw new Error(`there is no card "${dz}"`);
  return { ...c };
};

/** A full-body game whose damaged Eyes let Influenza in unseen, beside a Cholera seen plainly. */
function unseenGame(): Raw {
  const g = engine.newGame({
    difficulty: 'normal',
    pool: poolFor(mode('fullBody').packs),
    written: [['Influenza']],
  }) as unknown as Raw;
  (g['organs'] as Record<string, { hp: number }>)['eyes']!.hp = 1;
  engine.applyAction(g as never, { action: 'draw' } as never);
  const flu = (g['invaders'] as Raw[]).find((iv) => iv['disease'] === 'Influenza');
  if (flu?.['unseen'] !== true)
    throw new Error('Influenza did not arrive unseen: aimed at nothing');
  const cholera = engine.makeInvader(g as never, card('Cholera') as never) as unknown as Raw;
  (g['invaders'] as Raw[]).push(cholera);
  // A line about it as the engine writes one, in a turn after it came in.
  (g['log'] as Raw[]).unshift({
    t: 2,
    msg: '<b>Influenza</b> infected the <b>Lungs</b>.',
    kind: '',
  });
  return g;
}

const resume = (g: Raw): LocalSession =>
  LocalSession.resume(JSON.parse(JSON.stringify(g)), {
    storage: new MemoryStorage(),
    now: () => 0,
  });

describe('an infection that arrived unseen', () => {
  it('is not named anywhere the screens are given, and stands where it is', () => {
    const g = unseenGame();
    const view = resume(g).getView();
    const told = JSON.stringify(view);
    // The log line about it says the unknown pathogen.
    expect(told, 'THE LOG NAMED AN UNSEEN INFECTION').toContain(
      '<b>Unknown pathogen</b> infected the <b>Lungs</b>.',
    );
    expect(told, 'THE SCREENS WERE TOLD WHAT AN UNSEEN INFECTION IS').not.toContain('Influenza');
    // What a screen does know: where it is, and that it cannot be told.
    const flu = (g['invaders'] as Raw[]).find((iv) => iv['disease'] === 'Influenza') as Raw;
    const masked = (view.game['invaders'] as Raw[]).find((iv) => iv['id'] === flu['id']) as Raw;
    expect(masked).toMatchObject({
      zone: flu['zone'],
      step: flu['step'],
      novel: true,
      disease: '',
    });
    // The one seen plainly is named, as before.
    expect(told).toContain('Cholera');
    // The card drawn for it is face down.
    expect(view.game['drawn']).toMatchObject({ unseen: true, dz: '' });
  });

  it('is drawn on the board as the unknown piece', () => {
    const view = resume(unseenGame()).getView();
    const nodes = buildNodeModel(view.game, {}, view.queries.nodes ?? {});
    const json = JSON.stringify(nodes);
    expect(json).not.toContain('Influenza');
  });

  it('is named once a cell has seen it up close', () => {
    const g = unseenGame();
    const flu = (g['invaders'] as Raw[]).find((iv) => iv['disease'] === 'Influenza') as Raw;
    Object.assign((g['cells'] as Record<string, Raw>)['neutrophil']!, {
      zone: flu['zone'],
      lane: flu['lane'],
      organ: flu['organ'],
      step: flu['step'],
      alive: true,
    });
    g['phase'] = 'command';
    engine.applyAction(g as never, { action: 'activate' } as never);
    expect(JSON.stringify(resume(g).getView())).toContain('Influenza');
  });

  it('is hidden in a burst of the spread too', () => {
    const g = unseenGame();
    const frames = [{ viewState: engine.viewState(g as never), dice: null }];
    expect(JSON.stringify(hideUnseen(frames))).not.toContain('Influenza');
  });

  it('changes nothing in a game with nothing unseen: the same object comes back', () => {
    const g = engine.newGame({ difficulty: 'normal' }) as unknown as Raw;
    const view = engine.viewState(g as never);
    expect(hideUnseen(view)).toBe(view);
  });
});

describe("a weakened body's conditions", () => {
  it('are a chip each, for the whole game, saying what each does', () => {
    const g = engine.newGame({
      difficulty: 'hard',
      pool: poolFor(mode('weakened').packs),
    }) as unknown as Raw;
    const conditions = g['conditions'] as string[];
    expect(conditions.length, 'a weakened body started with no condition').toBeGreaterThan(0);
    const view = resume(g).getView();
    expect(view.queries.conditions).toEqual(conditions);
    const chips = effectChips(view).filter((c) => c.id.startsWith('condition:'));
    expect(
      chips.map((c) => c.id),
      "A WEAKENED BODY'S CONDITIONS ARE NOT IN THE TOP BAR",
    ).toEqual(conditions.map((k) => `condition:${k}`));
    for (const c of chips) expect(c.detail, `${c.id} SAYS NOTHING OF WHAT IT DOES`).toBeTruthy();
  });

  it('are not in a game without them', () => {
    const view = resume(engine.newGame({ difficulty: 'hard' }) as unknown as Raw).getView();
    expect(view.queries.conditions).toBeUndefined();
    expect(effectChips(view).some((c) => c.id.startsWith('condition:'))).toBe(false);
  });
});

describe('the gut, which is an organ and a way in', () => {
  it('is two places on the body: what stands in one is not counted at the other', () => {
    const g = engine.newGame({
      difficulty: 'normal',
      pool: poolFor(mode('fullBody').packs),
      written: [['Influenza']],
    }) as unknown as Raw;
    engine.applyAction(g as never, { action: 'draw' } as never);
    const cholera = engine.makeInvader(g as never, card('Cholera') as never) as unknown as Raw;
    Object.assign(cholera, { zone: 'branch', organ: 'gut', step: 1, lane: 'gut' });
    (g['invaders'] as Raw[]).push(cholera);
    const places = planningModel(resume(g).getView()).places;
    expect(new Set(places.map((p) => p.place)).size, 'TWO PLACES SHARE ONE ID').toBe(places.length);
    const at = (kind: string) => places.find((p) => p.kind === kind && p.name === 'gut');
    expect(at('entry')?.count, 'A GERM IN THE GUT IS COUNTED AT THE WAY IN').toBe(0);
    expect(at('organ')?.count).toBe(1);
    expect(placeName(at('organ')?.place ?? '')).toBe('Gut');
    expect(placeName(at('entry')?.place ?? '')).not.toBe('Gut');
  });
});
