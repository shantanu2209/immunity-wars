/**
 * THE USAGE COUNTS, ON THE DEVICE (docs/LOOK_PLAN.md §43; asked for on 3 and 4 December 2026).
 *
 * The game asks once whether it may count a few things: a chapter of the lesson finished, a game
 * finished, and that the player said yes. A player who says yes has each of those sent to the
 * game's server as one increment, a key from a fixed list and nothing else
 * (`@immunity-wars/protocol`, `usage.ts`). A player who says no, or is never asked, has nothing sent.
 *
 * WHAT THIS DEVICE KEEPS, in its own key, for the reason `played.ts` gives:
 *
 *   - the answer: not asked yet, yes, or no;
 *   - whether its yes has been counted, so that turning the switch off and on is not two players;
 *   - how many chapters have been tallied, and how many games it has finished since counting
 *     began. The second is NEVER SENT: only which of four bands a finished game falls in is;
 *   - the increments waiting to be sent, each a key and how many.
 *
 * No identifier is made, kept or sent, here or anywhere: there is nothing in this record that tells
 * this device from another with the same history.
 *
 * BEFORE THE PLAYER HAS ANSWERED, the tally waits on the device and nothing is sent. Yes sends it,
 * so the chapters done before the question are counted among those who said yes. No drops it.
 *
 * AFTER NO, nothing is tallied. Only the count of finished games goes on, on the device, so that a
 * later yes puts the next game in its true band.
 *
 * Zod at the read, because a stored value is a trust boundary. Anything missing or malformed reads
 * as never asked with nothing tallied: the harmless direction, since never asked sends nothing.
 */
import {
  USAGE_CHAPTERS,
  USAGE_KEYS,
  chapterKey,
  gameKey,
  isUsageKey,
  nthKey,
  usageLevel,
  type UsageKey,
} from '@immunity-wars/protocol';
import { z } from 'zod';

import type { KeyValueStore } from './settings';

export const USAGE_KEY = 'immunity-wars.usage';

export const USAGE_CHOICES = ['unasked', 'yes', 'no'] as const;
export type UsageChoice = (typeof USAGE_CHOICES)[number];

/** The most of one key that waits to be sent. A device offline for a year does not send a flood. */
export const PENDING_CAP = 50;

const RecordSchema = z.object({
  v: z.literal(1),
  choice: z.enum(USAGE_CHOICES),
  joined: z.boolean(),
  chapters: z.number().int().nonnegative(),
  finished: z.number().int().nonnegative(),
  pending: z.record(z.string(), z.number().int().positive()),
});

export interface UsageRecord {
  readonly v: 1;
  readonly choice: UsageChoice;
  /** Whether this device's yes has been tallied. */
  readonly joined: boolean;
  /** How many chapters of the lesson have been tallied. */
  readonly chapters: number;
  /** How many games this device has finished since counting began. Never sent. */
  readonly finished: number;
  /** What waits to be sent: only keys from the protocol's list. */
  readonly pending: Readonly<Partial<Record<UsageKey, number>>>;
}

export const NEVER_ASKED: UsageRecord = {
  v: 1,
  choice: 'unasked',
  joined: false,
  chapters: 0,
  finished: 0,
  pending: {},
};

/** Reads the record. Any failure at all reads as never asked, with nothing tallied. */
export function readUsage(store: KeyValueStore | null): UsageRecord {
  if (store === null) return NEVER_ASKED;
  try {
    const raw = store.getItem(USAGE_KEY);
    if (raw === null) return NEVER_ASKED;
    const r = RecordSchema.safeParse(JSON.parse(raw));
    if (!r.success) return NEVER_ASKED;
    // Only keys on today's list are carried: a stored key is not trusted to be one.
    const pending: Partial<Record<UsageKey, number>> = {};
    for (const [key, n] of Object.entries(r.data.pending)) {
      if (isUsageKey(key)) pending[key] = Math.min(n, PENDING_CAP);
    }
    return { ...r.data, pending };
  } catch {
    return NEVER_ASKED;
  }
}

/** Writes the record. Returns false if the write failed; the tally is then this session's only. */
export function writeUsage(store: KeyValueStore | null, record: UsageRecord): boolean {
  if (store === null) return false;
  try {
    store.setItem(USAGE_KEY, JSON.stringify(RecordSchema.parse(record)));
    return true;
  } catch {
    return false;
  }
}

const more = (
  pending: UsageRecord['pending'],
  key: UsageKey,
): Partial<Record<UsageKey, number>> => ({
  ...pending,
  [key]: Math.min((pending[key] ?? 0) + 1, PENDING_CAP),
});

/**
 * The lesson has `most` chapters done on this device. Each one not yet tallied is tallied once,
 * unless the player has said no. Replaying a chapter tallies nothing: it is the first time that
 * counts.
 */
export function noteChapters(record: UsageRecord, most: number): UsageRecord {
  if (record.choice === 'no') return record;
  const upTo = Math.min(Math.floor(most), USAGE_CHAPTERS);
  if (upTo <= record.chapters) return record;
  let pending = record.pending;
  for (let c = record.chapters + 1; c <= upTo; c += 1) {
    const key = chapterKey(c);
    if (key !== null) pending = more(pending, key);
  }
  return { ...record, chapters: upTo, pending };
}

/** What a finished game is known by. */
export interface FinishedGame {
  readonly together: boolean;
  /** The difficulty's key in the code: `training`, `normal` or `hard`. */
  readonly difficulty: string;
  readonly won: boolean;
}

/**
 * A game has been finished on this device. The device's own count goes up whatever the answer was.
 * Unless the player has said no, the game is tallied, and so is the band its number falls in.
 */
export function noteGame(record: UsageRecord, game: FinishedGame): UsageRecord {
  const finished = record.finished + 1;
  if (record.choice === 'no') return { ...record, finished };
  const level = usageLevel(game.difficulty);
  // A difficulty the counts do not know is not guessed at: the game is counted on the device only.
  if (level === null) return { ...record, finished };
  const mode = game.together ? 'together' : 'alone';
  const pending = more(
    more(record.pending, gameKey(mode, level, game.won ? 'won' : 'lost')),
    nthKey(finished),
  );
  return { ...record, finished, pending };
}

/**
 * The player's answer, from the question or from Settings.
 *
 * YES tallies the yes itself, once for this device however often the switch is turned, and every
 * chapter done so far that is not tallied yet.
 *
 * NO drops everything that was waiting. The chapters dropped are untallied again, so that a later
 * yes counts them; games dropped are not counted later.
 */
export function choose(
  record: UsageRecord,
  choice: 'yes' | 'no',
  chaptersDone: number,
): UsageRecord {
  if (choice === 'no') {
    // The lowest chapter still waiting, and every one above it, are untallied again.
    let chapters = record.chapters;
    for (let c = record.chapters; c >= 1; c -= 1) {
      const key = chapterKey(c);
      if (key !== null && (record.pending[key] ?? 0) > 0) chapters = c - 1;
    }
    return { ...record, choice: 'no', chapters, pending: {} };
  }
  const joined: UsageRecord = record.joined
    ? { ...record, choice: 'yes' }
    : { ...record, choice: 'yes', joined: true, pending: more(record.pending, 'optin') };
  return noteChapters(joined, chaptersDone);
}

/** The next increment to send, in the list's order: null unless the player has said yes. */
export function nextToSend(record: UsageRecord): UsageKey | null {
  if (record.choice !== 'yes') return null;
  return USAGE_KEYS.find((key) => (record.pending[key] ?? 0) > 0) ?? null;
}

/** One of `key` is no longer waiting: it was counted, or it was refused for good. */
export function settled(record: UsageRecord, key: UsageKey): UsageRecord {
  const left = (record.pending[key] ?? 0) - 1;
  const pending = { ...record.pending };
  if (left > 0) pending[key] = left;
  else delete pending[key];
  return { ...record, pending };
}

/**
 * What became of one increment: counted; refused for good (the server will never take it, so it is
 * dropped); or not now (no network, a server that is busy or not there), in which case it waits.
 */
export type SendOutcome = 'counted' | 'refused' | 'later';

/** How the server's answer is read. Anything not known to be final means "not now". */
export function outcomeOf(status: number): SendOutcome {
  if (status === 204) return 'counted';
  return status === 400 || status === 413 ? 'refused' : 'later';
}

/**
 * Where increments go, from where the relay is: `wss://host/relay` is `https://host/count`. Null
 * for an address that is not a socket's, so a build that names something else sends nothing.
 */
export function countUrlOf(relayUrl: string): string | null {
  const m = /^(ws|wss):\/\/([^/]+)(?:\/.*)?$/.exec(relayUrl);
  if (m === null) return null;
  return `${m[1] === 'wss' ? 'https' : 'http'}://${m[2] ?? ''}/count`;
}

/**
 * THE DEVICE'S COUNTS, WITH ITS STORE AND ITS SENDER. Every change is written before anything is
 * sent, so an app closed in the middle loses nothing; and one increment is sent at a time, each
 * settled before the next, so nothing is counted twice by a second sender starting behind the first.
 */
export class UsageCounts {
  #record: UsageRecord;
  readonly #store: KeyValueStore | null;
  readonly #send: (key: UsageKey) => Promise<SendOutcome>;
  #draining = false;
  #current: Promise<void> = Promise.resolve();

  constructor(store: KeyValueStore | null, send: (key: UsageKey) => Promise<SendOutcome>) {
    this.#store = store;
    this.#send = send;
    this.#record = readUsage(store);
  }

  get record(): UsageRecord {
    return this.#record;
  }

  get choice(): UsageChoice {
    return this.#record.choice;
  }

  #become(next: UsageRecord): void {
    if (next === this.#record) return;
    this.#record = next;
    writeUsage(this.#store, next);
  }

  chapters(most: number): void {
    this.#become(noteChapters(this.#record, most));
    void this.flush();
  }

  game(game: FinishedGame): void {
    this.#become(noteGame(this.#record, game));
    void this.flush();
  }

  choose(choice: 'yes' | 'no', chaptersDone: number): void {
    this.#become(choose(this.#record, choice, chaptersDone));
    void this.flush();
  }

  /**
   * Sends what is waiting, one at a time, until nothing is or the server says not now. A call made
   * while one is under way is handed that one: there is never a second sender, and whoever waits
   * on either waits until the sending has stopped.
   *
   * WHETHER ONE IS UNDER WAY IS A FLAG THE SENDING ITSELF CLEARS, the moment it stops, and not
   * something tidied up afterwards. The first version cleared it a moment later, and an increment
   * tallied in that moment was handed a sender that had already finished: it waited for the next
   * thing to happen before it was sent. The device's own test caught it.
   */
  flush(): Promise<void> {
    if (!this.#draining) this.#current = this.#drain();
    return this.#current;
  }

  async #drain(): Promise<void> {
    this.#draining = true;
    try {
      for (;;) {
        // Read afresh each time round: whatever was tallied while an increment was on its way is
        // sent by this same sender.
        const key = nextToSend(this.#record);
        if (key === null) return;
        const outcome = await this.#send(key);
        if (outcome === 'later') return;
        // The answer may have changed while the increment was on its way: a no drops what waits,
        // and there is then nothing of this key to settle.
        if ((this.#record.pending[key] ?? 0) > 0) this.#become(settled(this.#record, key));
      }
    } finally {
      this.#draining = false;
    }
  }
}
