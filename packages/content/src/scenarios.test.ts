/**
 * THE SCENARIOS, AS A FILE (docs/LOOK_PLAN.md section 52, the second foundation).
 *
 * A scenario is a set start, set arrivals, its dice and its stars, played in a mode of kind
 * scenario. Each rule the file is held to when the content loads is made to fire here, and the
 * real file is required to pass. Where a placed invader may stand is the engine's to refuse:
 * `tests/session/src/scenarios.test.ts` makes every scenario in the real engine.
 */
import { describe, expect, it } from 'vitest';

import { MODES, SCENARIOS } from './index.js';
import scenariosJson from './scenarios/scenarios.json';
import { scenariosSchema } from './schema.js';

type Raw = typeof scenariosJson;
const sample = scenariosJson.SCENARIOS[0] as Raw['SCENARIOS'][number];
const withOne = (change: Record<string, unknown>): unknown => ({
  ...scenariosJson,
  SCENARIOS: [{ ...sample, ...change }],
});
const messages = (raw: unknown): string[] => {
  const r = scenariosSchema().safeParse(raw);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe('the scenarios file', () => {
  it('loads, and every scenario is played in a mode of kind scenario', () => {
    expect(SCENARIOS.length).toBeGreaterThan(0);
    for (const s of SCENARIOS) expect(MODES.find((m) => m.id === s.mode)?.kind).toBe('scenario');
    expect(messages(scenariosJson)).toEqual([]);
  });

  it('refuses a scenario played in a mode that is not a scenario mode', () => {
    expect(messages(withOne({ mode: 'standard' }))).toEqual([
      'scenario "sample" is played in "standard", which is no scenario mode',
    ]);
    expect(messages(withOne({ mode: 'nowhere' }))).toEqual([
      'scenario "sample" is played in "nowhere", which is no scenario mode',
    ]);
  });

  it('refuses a card the deck does not have, placed or written', () => {
    expect(messages(withOne({ placed: [{ dz: 'No such disease' }] }))).toEqual([
      'no card is named "No such disease"',
    ]);
    expect(messages(withOne({ written: [['No such disease']] }))).toEqual([
      'no card is named "No such disease"',
    ]);
  });

  it('refuses a scenario that sets nothing, and two of one name', () => {
    expect(messages(withOne({ placed: [], written: [] }))).toEqual([
      'scenario "sample" sets nothing: it would be the standard game',
    ]);
    expect(
      messages({ ...scenariosJson, SCENARIOS: [sample, sample] }).filter((m) =>
        m.startsWith('two scenarios'),
      ),
    ).toEqual(['two scenarios are named "sample"']);
  });

  it('refuses no stars and more than three', () => {
    expect(messages(withOne({ stars: [] })).length).toBeGreaterThan(0);
    expect(
      messages(
        withOne({ stars: [{ kind: 'won' }, { kind: 'won' }, { kind: 'won' }, { kind: 'won' }] }),
      ).length,
    ).toBeGreaterThan(0);
  });
});
