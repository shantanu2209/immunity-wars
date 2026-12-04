/**
 * THE USAGE COUNTS' VOCABULARY, held both ways (docs/LOOK_PLAN.md §43): every count on the list is
 * read back as itself, and a body that is anything more than one count is refused whole. A decoder
 * that refused everything would pass every refusal here, so the round trip stands beside them.
 */
import { describe, expect, it } from 'vitest';

import {
  USAGE_BODY_LIMIT,
  USAGE_CHAPTERS,
  USAGE_KEYS,
  chapterKey,
  decodeUsage,
  decodeUsageTotals,
  encodeUsage,
  encodeUsageTotals,
  gameKey,
  isUsageKey,
  nthBand,
  nthKey,
  usageLevel,
} from './index.js';

describe('one increment', () => {
  it('is read back as itself, for every count on the list', () => {
    expect(USAGE_KEYS.length).toBe(24);
    expect(new Set(USAGE_KEYS).size, 'A COUNT IS ON THE LIST TWICE').toBe(USAGE_KEYS.length);
    for (const key of USAGE_KEYS) {
      expect(decodeUsage(encodeUsage(key)), `THE COUNT ${key} IS NOT READ BACK`).toBe(key);
      expect(encodeUsage(key).length).toBeLessThanOrEqual(USAGE_BODY_LIMIT);
    }
  });

  // Control: pnpm ci:selftest usage-increment-is-only-a-key.
  it('is refused whole when it carries anything beside its key', () => {
    const carried = [
      '{"k":"optin","id":"device-7"}',
      '{"k":"optin","t":1764800000}',
      '{"k":"game.nth.1","n":14}',
      '{"k":"optin","v":"20261204"}',
    ].filter((body) => decodeUsage(body) !== null);
    expect(
      carried,
      `AN INCREMENT WAS ACCEPTED WITH SOMETHING BESIDE ITS KEY: ${carried.join(' ')}`,
    ).toEqual([]);
  });

  it('is refused when its key is not on the list, or it is not an increment at all', () => {
    for (const body of [
      '{"k":"lesson.chapter.8"}',
      '{"k":"lesson.chapter.0"}',
      '{"k":"OPTIN"}',
      '{"k":"game.finished.alone.training.won"}',
      '{"k":"game.nth.14"}',
      '{"k":"a name somebody typed"}',
      '{"k":7}',
      '{}',
      '["optin"]',
      '"optin"',
      'optin',
      '',
      `{"k":"optin"${' '.repeat(USAGE_BODY_LIMIT)}}`,
    ]) {
      expect(decodeUsage(body), `ACCEPTED: ${body.slice(0, 60)}`).toBeNull();
    }
  });
});

describe('the keys a device chooses', () => {
  it('has a count for each chapter of the lesson and for none beyond', () => {
    expect(USAGE_CHAPTERS).toBe(7);
    expect(chapterKey(1)).toBe('lesson.chapter.1');
    expect(chapterKey(7)).toBe('lesson.chapter.7');
    expect(chapterKey(0)).toBeNull();
    expect(chapterKey(8)).toBeNull();
    expect(chapterKey(1.5)).toBeNull();
  });

  it('names a finished game by how it was played, its difficulty and its end', () => {
    expect(gameKey('alone', 'easy', 'won')).toBe('game.finished.alone.easy.won');
    expect(isUsageKey(gameKey('together', 'hard', 'lost'))).toBe(true);
    // The code's key for the gentlest difficulty is `training`; the counts say Easy, as a player reads.
    expect(usageLevel('training')).toBe('easy');
    expect(usageLevel('normal')).toBe('normal');
    expect(usageLevel('hard')).toBe('hard');
    expect(usageLevel('easy')).toBeNull();
    expect(usageLevel('')).toBeNull();
  });

  // Control: pnpm ci:selftest usage-band-hides-the-number.
  it('says which band a game falls in, and never which game it was', () => {
    expect([1, 2, 3, 4, 9, 10, 500].map(nthBand)).toEqual([
      '1',
      '2-3',
      '2-3',
      '4-9',
      '4-9',
      '10+',
      '10+',
    ]);
    // Two games that differ only in their number, inside a band, send the very same increment.
    expect(
      encodeUsage(nthKey(5)),
      'TWO GAMES IN ONE BAND SEND DIFFERENT INCREMENTS: the number is on the wire',
    ).toBe(encodeUsage(nthKey(8)));
    expect(encodeUsage(nthKey(11))).toBe(encodeUsage(nthKey(300)));
    for (let n = 1; n <= 40; n += 1) {
      expect(isUsageKey(nthKey(n)), `GAME ${String(n)} HAS NO BAND`).toBe(true);
    }
  });
});

describe("the server's stored totals", () => {
  const weeks = { '2026-W49': { optin: 3, 'lesson.chapter.1': 2 }, '2026-W50': { optin: 1 } };

  it('are read back as they were written', () => {
    expect(decodeUsageTotals(encodeUsageTotals(weeks))).toEqual(weeks);
  });

  it('are refused whole when the file holds anything beside them', () => {
    const more = JSON.stringify({ v: 1, weeks, addresses: ['203.0.113.9'] });
    expect(decodeUsageTotals(more), 'A FILE WITH MORE THAN TOTALS WAS READ').toBeNull();
    expect(decodeUsageTotals(JSON.stringify({ v: 2, weeks }))).toBeNull();
    expect(decodeUsageTotals('not a file')).toBeNull();
    expect(decodeUsageTotals(JSON.stringify({ v: 1, weeks: { '2026-W49': { optin: -1 } } }))).toBe(
      null,
    );
  });

  it('carry no week that is not a week and no key that is not a count', () => {
    const stored = JSON.stringify({
      v: 1,
      weeks: {
        '2026-W49': { optin: 3, 'a name': 4, 'lesson.chapter.9': 1 },
        '2026-12-03': { optin: 9 },
        '2026-W50': { 'a name': 1 },
      },
    });
    expect(decodeUsageTotals(stored)).toEqual({ '2026-W49': { optin: 3 } });
  });
});
