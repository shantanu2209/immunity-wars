/**
 * THE USAGE COUNTS ON THE SERVER, held to what they promise (docs/LOOK_PLAN.md §43): an increment
 * becomes one more in a weekly total, and nothing else that arrived with it is kept anywhere.
 *
 * Both halves throughout. What must be refused has, beside it, what must be counted; and a relay
 * that keeps no counts must answer as it did before there were any.
 */
import { USAGE_KEYS, decodeUsageTotals, encodeUsage } from '@immunity-wars/protocol';
import { afterEach, describe, expect, it } from 'vitest';

import { Tally, Throttle, weekOf, type TotalsStore } from './counts.js';
import { COUNT_PATH, listen, type Relay } from './node.js';

const at = (iso: string): number => Date.parse(`${iso}T12:00:00Z`);

/** A store in memory that says what was written to it. */
function memory(
  initial: string | null = null,
): TotalsStore & { text: string | null; writes: number } {
  const store = {
    text: initial,
    writes: 0,
    read: (): string | null => store.text,
    write: (text: string): void => {
      store.text = text;
      store.writes += 1;
    },
  };
  return store;
}

describe('the only clock the totals have', () => {
  it('is the week, by the ISO calendar', () => {
    expect(weekOf(at('2026-12-03'))).toBe('2026-W49');
    expect(weekOf(at('2026-01-01'))).toBe('2026-W01');
    // 1 January 2027 is a Friday: it belongs to the last week of 2026, which has 53.
    expect(weekOf(at('2027-01-01'))).toBe('2026-W53');
    expect(weekOf(at('2024-12-30'))).toBe('2025-W01');
    // Monday to Sunday is one week.
    expect(weekOf(at('2026-11-30'))).toBe('2026-W49');
    expect(weekOf(at('2026-12-06'))).toBe('2026-W49');
    expect(weekOf(at('2026-12-07'))).toBe('2026-W50');
  });
});

describe('the tally', () => {
  it('adds one to a key for the week it is, and starts a new week when the week turns', () => {
    let now = at('2026-12-03');
    const tally = new Tally({ now: () => now });
    tally.add('optin');
    tally.add('lesson.chapter.1');
    tally.add('lesson.chapter.1');
    now = at('2026-12-08');
    tally.add('optin');
    expect(tally.totals()).toEqual({
      '2026-W49': { optin: 1, 'lesson.chapter.1': 2 },
      '2026-W50': { optin: 1 },
    });
  });

  it('writes only when something changed, and reads its own file back', () => {
    const store = memory();
    const tally = new Tally({ now: () => at('2026-12-03'), store });
    expect(tally.save()).toBe(false);
    tally.add('game.nth.1');
    expect(tally.save()).toBe(true);
    expect(tally.save()).toBe(false);
    expect(store.writes).toBe(1);

    const again = new Tally({ now: () => at('2026-12-04'), store });
    again.add('game.nth.1');
    expect(again.totals()).toEqual({ '2026-W49': { 'game.nth.1': 2 } });
  });

  // Controls: pnpm ci:selftest counts-file-holds-only-totals (a time written beside the totals)
  // and counts-are-weekly (the totals kept by the day).
  it('writes a file that holds weekly totals and nothing else', () => {
    const store = memory();
    let now = at('2026-12-03');
    const tally = new Tally({ now: () => now, store });
    for (const key of USAGE_KEYS) tally.add(key);
    now = at('2026-12-10');
    tally.add('optin');
    tally.save();

    const file = JSON.parse(store.text ?? '') as Record<string, unknown>;
    expect(Object.keys(file).sort(), 'THE FILE HOLDS MORE THAN ITS TOTALS').toEqual(['v', 'weeks']);
    const weeks = file['weeks'] as Record<string, Record<string, unknown>>;
    for (const [week, counts] of Object.entries(weeks)) {
      expect(week, `THE TOTALS ARE KEPT BY SOMETHING FINER THAN A WEEK: ${week}`).toMatch(
        /^\d{4}-W\d{2}$/,
      );
      for (const [key, n] of Object.entries(counts)) {
        expect(USAGE_KEYS as readonly string[], `NOT A COUNT: ${key}`).toContain(key);
        expect(Number.isInteger(n), `NOT A WHOLE NUMBER: ${key}`).toBe(true);
      }
    }
    // And it is the very shape the protocol reads, so what is written is what is read.
    expect(decodeUsageTotals(store.text ?? '')).toEqual(tally.totals());
  });

  // Control: pnpm ci:selftest counts-unreadable-file-is-left.
  it('leaves a file it cannot read as it is, and goes on counting in memory', () => {
    const said: string[] = [];
    const store = memory('{"totals so far": "in a shape from some other day"}');
    const tally = new Tally({
      now: () => at('2026-12-03'),
      store,
      report: (problem) => said.push(problem),
    });
    tally.add('optin');
    expect(tally.save(), 'A FILE THAT COULD NOT BE READ WAS WRITTEN OVER').toBe(false);
    expect(store.writes).toBe(0);
    expect(store.text).toContain('totals so far');
    expect(tally.totals()).toEqual({ '2026-W49': { optin: 1 } });
    expect(said).toHaveLength(1);
  });
});

describe('how fast one source may send', () => {
  // Control: pnpm ci:selftest counts-throttle-refuses.
  it('lets a source send up to its limit in a window, and no more', () => {
    const throttle = new Throttle(3, 1000);
    expect(
      [0, 1, 2, 3, 4].map((ms) => throttle.allow('203.0.113.9', ms)),
      'A SOURCE SENT PAST ITS LIMIT',
    ).toEqual([true, true, true, false, false]);
    // Another source is not held up by it, and the first may send again once the window passes.
    expect(throttle.allow('198.51.100.1', 5)).toBe(true);
    expect(throttle.allow('203.0.113.9', 1000)).toBe(true);
  });

  it('forgets every address once its window has passed', () => {
    const throttle = new Throttle(3, 1000);
    throttle.allow('203.0.113.9', 0);
    throttle.allow('198.51.100.1', 600);
    throttle.sweep(1200);
    expect(throttle.size).toBe(1);
    throttle.sweep(1700);
    expect(throttle.size, 'AN ADDRESS IS HELD AFTER ITS WINDOW').toBe(0);
  });
});

describe('the relay, asked to count', () => {
  let relay: Relay | null = null;
  afterEach(async () => {
    await relay?.close();
    relay = null;
  });

  const post = (r: Relay, body: string, headers: Record<string, string> = {}): Promise<Response> =>
    fetch(`http://127.0.0.1:${String(r.port)}${COUNT_PATH}`, { method: 'POST', body, headers });

  it('counts an increment, and tells any origin that it did', async () => {
    relay = await listen({ port: 0, counts: {}, now: () => at('2026-12-03') });
    const res = await post(relay, encodeUsage('lesson.chapter.1'));
    expect(res.status).toBe(204);
    // The Android app is another origin, and must be able to tell counted from refused.
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(relay.counts?.totals()).toEqual({ '2026-W49': { 'lesson.chapter.1': 1 } });
  });

  it('refuses what is not one increment, and counts none of it', async () => {
    relay = await listen({ port: 0, counts: {}, now: () => at('2026-12-03') });
    const statuses: number[] = [];
    for (const body of [
      '{"k":"lesson.chapter.9"}',
      '{"k":"optin","id":"device-7"}',
      'optin',
      `{"k":"optin","pad":"${'x'.repeat(400)}"}`,
    ]) {
      statuses.push((await post(relay, body)).status);
    }
    expect(statuses).toEqual([400, 400, 400, 413]);
    const get = await fetch(`http://127.0.0.1:${String(relay.port)}${COUNT_PATH}`);
    expect(get.status).toBe(405);
    expect(relay.counts?.totals(), 'SOMETHING REFUSED WAS COUNTED').toEqual({});
  });

  // Controls: pnpm ci:selftest counts-keep-nothing-of-a-request (the address a count came from
  // written beside the totals) and counts-saved-when-the-relay-stops.
  it('keeps nothing of a request but one more in a total', async () => {
    const store = memory();
    relay = await listen({
      port: 0,
      trustProxy: true,
      counts: { store },
      now: () => at('2026-12-03'),
    });
    const res = await post(relay, encodeUsage('optin'), {
      'x-forwarded-for': '203.0.113.77',
      'user-agent': 'SM-S931B-told-apart',
      referer: 'https://example.invalid/from-here',
    });
    expect(res.status).toBe(204);
    await relay.close();
    relay = null;
    expect(store.text, 'THE TOTALS WERE NOT WRITTEN WHEN THE RELAY STOPPED').not.toBeNull();
    const kept = store.text ?? '';
    for (const carried of ['203.0.113.77', 'SM-S931B', 'example.invalid', '127.0.0.1']) {
      expect(kept, `THE STORED TOTALS HOLD SOMETHING A REQUEST CARRIED: ${carried}`).not.toContain(
        carried,
      );
    }
    expect(JSON.parse(kept)).toEqual({ v: 1, weeks: { '2026-W49': { optin: 1 } } });
  });

  it('refuses a source that sends faster than its limit, and counts only what it allowed', async () => {
    relay = await listen({ port: 0, counts: { perMinute: 2 }, now: () => at('2026-12-03') });
    const statuses: number[] = [];
    for (let i = 0; i < 4; i += 1) statuses.push((await post(relay, encodeUsage('optin'))).status);
    expect(statuses).toEqual([204, 204, 429, 429]);
    expect(relay.counts?.totals()).toEqual({ '2026-W49': { optin: 2 } });
  });

  it('answers every other path as a socket’s address, as it always has', async () => {
    relay = await listen({ port: 0, counts: {} });
    const res = await fetch(`http://127.0.0.1:${String(relay.port)}/relay`, { method: 'POST' });
    expect(res.status).toBe(426);
    expect((await fetch(`http://127.0.0.1:${String(relay.port)}/count/more`)).status).toBe(426);
  });

  // The other half: a relay told to keep no counts keeps none, and answers as before there were any.
  it('keeps no counts unless it is told to', async () => {
    relay = await listen({ port: 0 });
    expect(relay.counts).toBeNull();
    const res = await post(relay, encodeUsage('optin'));
    expect(res.status, 'A RELAY THAT KEEPS NO COUNTS ANSWERED AN INCREMENT').toBe(426);
  });
});
