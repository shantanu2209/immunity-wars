/**
 * THE USAGE COUNTS ON THE DEVICE, held to what the player is told (docs/LOOK_PLAN.md §43): nothing
 * is sent before a yes, nothing after a no, and what is sent is one key at a time from a fixed list.
 *
 * Both halves: beside everything that must not be sent stands the same history with a yes, in
 * which it must be.
 */
import { LESSON } from '@immunity-wars/content';
import { USAGE_CHAPTERS, isUsageKey, type UsageKey } from '@immunity-wars/protocol';
import { describe, expect, it } from 'vitest';

import type { KeyValueStore } from './settings';
import {
  NEVER_ASKED,
  PENDING_CAP,
  USAGE_KEY,
  UsageCounts,
  choose,
  countUrlOf,
  nextToSend,
  noteChapters,
  noteGame,
  outcomeOf,
  readUsage,
  writeUsage,
  type SendOutcome,
} from './usage';

function fakeStore(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

/** A sender that records what it was given and answers as told. */
function sender(answer: (key: UsageKey) => SendOutcome = () => 'counted'): {
  sent: UsageKey[];
  send: (key: UsageKey) => Promise<SendOutcome>;
} {
  const sent: UsageKey[] = [];
  return {
    sent,
    send: (key) => {
      sent.push(key);
      return Promise.resolve(answer(key));
    },
  };
}

const EASY_WIN = { together: false, difficulty: 'training', won: true } as const;

describe('the lesson and the counts', () => {
  it('have a count for every chapter the lesson has', () => {
    expect(
      LESSON.chapters.length,
      'THE LESSON HAS A CHAPTER THE COUNTS DO NOT KNOW: add its key to the protocol’s list',
    ).toBe(USAGE_CHAPTERS);
  });
});

describe('before the player has answered', () => {
  // Control: pnpm ci:selftest usage-nothing-sent-before-yes.
  it('sends nothing, whatever is played', async () => {
    const s = sender();
    const counts = new UsageCounts(fakeStore(), s.send);
    counts.chapters(3);
    counts.game(EASY_WIN);
    counts.game({ together: true, difficulty: 'hard', won: false });
    await counts.flush();
    expect(s.sent, `SENT BEFORE THE PLAYER SAID YES: ${s.sent.join(' ')}`).toEqual([]);
    expect(nextToSend(counts.record)).toBeNull();
  });

  it('keeps the tally on the device, and a yes sends it', async () => {
    const s = sender();
    const counts = new UsageCounts(fakeStore(), s.send);
    counts.chapters(2);
    counts.game(EASY_WIN);
    counts.choose('yes', 2);
    await counts.flush();
    expect(s.sent).toEqual([
      'optin',
      'lesson.chapter.1',
      'lesson.chapter.2',
      'game.finished.alone.easy.won',
      'game.nth.1',
    ]);
    expect(counts.record.pending).toEqual({});
  });
});

describe('after a no', () => {
  // Control: pnpm ci:selftest usage-a-no-drops-what-waits.
  it('drops what was waiting and tallies nothing more', async () => {
    const s = sender();
    const counts = new UsageCounts(fakeStore(), s.send);
    counts.chapters(2);
    counts.game(EASY_WIN);
    counts.choose('no', 2);
    counts.chapters(4);
    counts.game(EASY_WIN);
    await counts.flush();
    expect(s.sent, `SENT AFTER THE PLAYER SAID NO: ${s.sent.join(' ')}`).toEqual([]);
    expect(counts.record.pending, 'SOMETHING IS STILL WAITING AFTER A NO').toEqual({});
  });

  it('counts the chapters done, and the next game in its true band, if the player later says yes', async () => {
    const s = sender();
    const counts = new UsageCounts(fakeStore(), s.send);
    counts.chapters(2);
    counts.choose('no', 2);
    counts.chapters(3);
    counts.game(EASY_WIN);
    counts.game(EASY_WIN);
    counts.choose('yes', 3);
    counts.game({ together: false, difficulty: 'normal', won: false });
    await counts.flush();
    // The two games played under the no are not counted; the third is, as this device's third.
    expect(s.sent).toEqual([
      'optin',
      'lesson.chapter.1',
      'lesson.chapter.2',
      'lesson.chapter.3',
      'game.finished.alone.normal.lost',
      'game.nth.2-3',
    ]);
  });

  it('counts a device once, however often its switch is turned', async () => {
    const s = sender();
    const counts = new UsageCounts(fakeStore(), s.send);
    counts.choose('yes', 0);
    await counts.flush();
    counts.choose('no', 0);
    counts.choose('yes', 0);
    await counts.flush();
    expect(s.sent.filter((key) => key === 'optin')).toHaveLength(1);
  });
});

describe('what is tallied', () => {
  it('is each chapter the first time it is done, and never a chapter played again', () => {
    let r = choose(NEVER_ASKED, 'yes', 0);
    r = noteChapters(r, 1);
    r = noteChapters(r, 1);
    r = noteChapters(r, 3);
    r = noteChapters(r, 2);
    expect(r.pending).toEqual({
      optin: 1,
      'lesson.chapter.1': 1,
      'lesson.chapter.2': 1,
      'lesson.chapter.3': 1,
    });
    // No chapter beyond the lesson's own, whatever number arrives.
    expect(
      Object.keys(noteChapters(r, 99).pending).filter((k) => k.startsWith('lesson')),
    ).toHaveLength(USAGE_CHAPTERS);
  });

  it('is a game by how it was played, its difficulty and its end, and the band its number falls in', () => {
    let r = choose(NEVER_ASKED, 'yes', 0);
    r = noteGame(r, EASY_WIN);
    r = noteGame(r, { together: true, difficulty: 'hard', won: false });
    expect(r.finished).toBe(2);
    expect(r.pending).toEqual({
      optin: 1,
      'game.finished.alone.easy.won': 1,
      'game.finished.together.hard.lost': 1,
      'game.nth.1': 1,
      'game.nth.2-3': 1,
    });
  });

  it('is nothing for a difficulty the counts do not know, though the device still counts the game', () => {
    const r = noteGame(choose(NEVER_ASKED, 'yes', 0), {
      together: false,
      difficulty: 'nightmare',
      won: true,
    });
    expect(r.finished).toBe(1);
    expect(r.pending).toEqual({ optin: 1 });
  });

  // Control: pnpm ci:selftest usage-device-number-is-not-sent.
  it('never holds the number of games among what waits to be sent', () => {
    let r = choose(NEVER_ASKED, 'yes', 7);
    for (let i = 0; i < 14; i += 1) r = noteGame(r, EASY_WIN);
    const numbered = Object.keys(r.pending).filter((key) => /14/.test(key));
    expect(numbered, `THE DEVICE'S OWN NUMBER IS IN WHAT IT SENDS: ${numbered.join(' ')}`).toEqual(
      [],
    );
    for (const key of Object.keys(r.pending)) {
      expect(isUsageKey(key), `NOT A COUNT ON THE LIST: ${key}`).toBe(true);
    }
    expect(r.pending['game.nth.10+']).toBe(5);
  });

  it('never lets one key wait in more than a bounded number', () => {
    let r = choose(NEVER_ASKED, 'yes', 0);
    for (let i = 0; i < PENDING_CAP + 30; i += 1) r = noteGame(r, EASY_WIN);
    expect(r.pending['game.finished.alone.easy.won']).toBe(PENDING_CAP);
  });
});

describe('sending', () => {
  it('stops at the first increment the server will not take now, and keeps it', async () => {
    const s = sender((key) => (key === 'lesson.chapter.1' ? 'later' : 'counted'));
    const counts = new UsageCounts(fakeStore(), s.send);
    counts.choose('yes', 2);
    await counts.flush();
    expect(s.sent).toEqual(['optin', 'lesson.chapter.1']);
    expect(counts.record.pending).toEqual({ 'lesson.chapter.1': 1, 'lesson.chapter.2': 1 });
  });

  it('drops an increment the server refuses for good, and goes on', async () => {
    const s = sender((key) => (key === 'optin' ? 'refused' : 'counted'));
    const counts = new UsageCounts(fakeStore(), s.send);
    counts.choose('yes', 1);
    await counts.flush();
    expect(s.sent).toEqual(['optin', 'lesson.chapter.1']);
    expect(counts.record.pending).toEqual({});
  });

  it('reads the server’s answer: counted, refused for good, or not now', () => {
    expect(outcomeOf(204)).toBe('counted');
    expect([400, 413].map(outcomeOf)).toEqual(['refused', 'refused']);
    // Not there yet, busy, too fast, broken: each waits, because none says the increment is wrong.
    expect([200, 404, 426, 429, 500, 502].map(outcomeOf)).toEqual([
      'later',
      'later',
      'later',
      'later',
      'later',
      'later',
    ]);
  });

  it('is written to the device before it is sent, and survives the app closing', async () => {
    const store = fakeStore();
    const first = new UsageCounts(store, sender(() => 'later').send);
    first.choose('yes', 1);
    await first.flush();
    // The app is closed and opened: what waited is still waiting, and is sent.
    const s = sender();
    const again = new UsageCounts(store, s.send);
    await again.flush();
    expect(s.sent).toEqual(['optin', 'lesson.chapter.1']);
    expect(readUsage(store).pending).toEqual({});
  });
});

describe('the stored record', () => {
  it('round-trips', () => {
    const store = fakeStore();
    const r = noteGame(choose(NEVER_ASKED, 'yes', 2), EASY_WIN);
    expect(writeUsage(store, r)).toBe(true);
    expect(readUsage(store)).toEqual(r);
  });

  it('reads as never asked when it is missing, malformed or of another shape', () => {
    const store = fakeStore();
    expect(readUsage(store)).toEqual(NEVER_ASKED);
    expect(readUsage(null)).toEqual(NEVER_ASKED);
    for (const bad of ['not json', '{"v":2,"choice":"yes"}', '{"v":1,"choice":"always"}', '[]']) {
      store.map.set(USAGE_KEY, bad);
      expect(readUsage(store), `READ AS SOMETHING: ${bad}`).toEqual(NEVER_ASKED);
    }
  });

  it('carries no stored key that is not a count', () => {
    const store = fakeStore();
    store.map.set(
      USAGE_KEY,
      JSON.stringify({
        v: 1,
        choice: 'yes',
        joined: true,
        chapters: 1,
        finished: 0,
        pending: { optin: 1, 'a name somebody typed': 3 },
      }),
    );
    expect(readUsage(store).pending).toEqual({ optin: 1 });
  });
});

describe('where increments go', () => {
  it('is the count path beside the relay, by the same host', () => {
    expect(countUrlOf('wss://immunity-wars.flameofprometheus.com/relay')).toBe(
      'https://immunity-wars.flameofprometheus.com/count',
    );
    // The old name, which every Android app before store build code 5 still counts to.
    expect(countUrlOf('wss://immunity-wars.kartikchaudhary.com/relay')).toBe(
      'https://immunity-wars.kartikchaudhary.com/count',
    );
    expect(countUrlOf('ws://127.0.0.1:8787')).toBe('http://127.0.0.1:8787/count');
    expect(countUrlOf('https://example.invalid/relay')).toBeNull();
    expect(countUrlOf('')).toBeNull();
  });
});
