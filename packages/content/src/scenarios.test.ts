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

  it('refuses no stars and more than three in a group', () => {
    expect(messages(withOne({ stars: [] })).length).toBeGreaterThan(0);
    expect(
      messages(
        withOne({ stars: [{ kind: 'won' }, { kind: 'won' }, { kind: 'won' }, { kind: 'won' }] }),
      ).length,
    ).toBeGreaterThan(0);
    expect(
      messages(
        withOne({
          stars: [
            { kind: 'won', group: 'patient' },
            { kind: 'won', group: 'patient' },
            { kind: 'won', group: 'patient' },
            { kind: 'won', group: 'town' },
          ],
        }),
      ),
      'THREE STARS FOR THE PATIENT AND ONE FOR THE TOWN WERE REFUSED',
    ).toEqual([]);
  });
});

describe('an outbreak scenario, as a file (queue Q48)', () => {
  const outbreak = {
    arrivals: [{ dz: 'Nipah', chance: [0.5, 0.5] }],
    background: 0.25,
    events: [{ turn: 3, kind: 'reveal', dz: 'Nipah' }],
  };

  it('an outbreak alone is enough for a scenario to set something', () => {
    expect(messages(withOne({ placed: [], written: [], outbreak }))).toEqual([]);
  });

  it('refuses an outbreak card the deck does not have, and one named twice', () => {
    expect(
      messages(
        withOne({
          outbreak: {
            ...outbreak,
            arrivals: [{ dz: 'No such disease', chance: [0.5] }],
            events: [],
          },
        }),
      ),
    ).toEqual(['no card is named "No such disease"']);
    const twice = { ...outbreak, arrivals: [outbreak.arrivals[0], outbreak.arrivals[0]] };
    expect(messages(withOne({ outbreak: twice }))).toContain(
      'scenario "sample" names a disease twice',
    );
  });

  it('refuses chances that add up past 1 on a turn', () => {
    const over = {
      ...outbreak,
      arrivals: [
        { dz: 'Nipah', chance: [0.75] },
        { dz: 'Cholera', chance: [0.5] },
      ],
    };
    expect(messages(withOne({ outbreak: over }))).toEqual(['the chances on turn 1 add up past 1']);
  });

  it("refuses an event about a disease that is not the outbreak's", () => {
    const off = { ...outbreak, events: [{ turn: 3, kind: 'stop', dz: 'Cholera' }] };
    expect(messages(withOne({ outbreak: off }))).toEqual([
      '"Cholera" is not one of the outbreak\'s',
    ]);
  });

  it('refuses a star about an organ the game does not have', () => {
    expect(messages(withOne({ stars: [{ kind: 'organNeverHurt', organ: 'nowhere' }] }))).toEqual([
      'no organ is named "nowhere"',
    ]);
    expect(messages(withOne({ stars: [{ kind: 'organNeverHurt', organ: 'brain' }] }))).toEqual([]);
  });

  it('refuses a scenario offered to players with no source for its figures', () => {
    expect(messages(withOne({ offered: true }))).toEqual([
      'scenario "sample" is offered with no source for its figures',
    ]);
    expect(
      messages(
        withOne({ offered: true, sources: [{ cite: 'A paper', url: 'https://example.org/' }] }),
      ),
    ).toEqual([]);
  });
});
