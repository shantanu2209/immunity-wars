/**
 * THE USAGE COUNTS, ON THE SERVER (docs/LOOK_PLAN.md §43; asked for on 3 and 4 December 2026).
 *
 * A device whose player has said yes sends one increment at a time: a key from the protocol's list
 * (`@immunity-wars/protocol`, `usage.ts`) and nothing else. This file adds one to that key's total
 * for the week, and that total is all the server ever holds.
 *
 * WHAT IS KEPT: for each week, for each key, a number. WHAT IS NOT, by construction:
 *
 *   - NO ROW PER REQUEST. An increment is added to a sum and is gone; nothing that arrived can be
 *     read back, so two increments cannot be tied to one device afterwards.
 *   - NO ADDRESS. The address a request came from is used for one thing, in memory: to stop one
 *     source from sending without limit (`Throttle`). It is never written and never logged, as the
 *     relay's own connection limit is not.
 *   - NO TIME FINER THAN THE WEEK. A day's total of 1, at this game's scale, could describe a child
 *     somebody knows. `weekOf` is the only clock the totals have.
 *
 * THE TOTALS CAN BE INFLATED by anyone who posts to the endpoint: it takes no secret, because a
 * secret in an app is not one. The throttle bounds how fast. They are counts of what phones said,
 * not proof of it, and are reported so.
 */
import {
  USAGE_KEYS,
  decodeUsageTotals,
  encodeUsageTotals,
  type UsageKey,
  type UsageTotals,
} from '@immunity-wars/protocol';

/** The ISO week a moment falls in, in UTC: `2026-W49`. The only clock the totals have. */
export function weekOf(ms: number): string {
  const d = new Date(ms);
  const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  // ISO: the week belongs to the year its Thursday falls in, and weeks begin on Monday.
  const weekday = day.getUTCDay() === 0 ? 7 : day.getUTCDay();
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((day.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${String(day.getUTCFullYear())}-W${String(week).padStart(2, '0')}`;
}

/** Where the totals are kept between restarts: one text, read whole and written whole. */
export interface TotalsStore {
  /** The stored text, or null when nothing has been stored yet. */
  read(): string | null;
  write(text: string): void;
}

export interface TallyOptions {
  readonly now: () => number;
  /** Null keeps the totals in memory only, which is what a development relay does. */
  readonly store?: TotalsStore | null;
  /** Told once when the stored totals cannot be read. Never given anything a request carried. */
  readonly report?: (problem: string) => void;
}

export class Tally {
  readonly #now: () => number;
  readonly #store: TotalsStore | null;
  readonly #weeks = new Map<string, Map<UsageKey, number>>();
  #dirty = false;
  /**
   * A stored file that could not be read is LEFT AS IT IS: counting goes on in memory, and nothing
   * is written over what is there, because what is there may be every total so far.
   */
  #writable = true;

  constructor(options: TallyOptions) {
    this.#now = options.now;
    this.#store = options.store ?? null;
    if (this.#store === null) return;
    let text: string | null;
    try {
      text = this.#store.read();
    } catch {
      this.#writable = false;
      options.report?.('the stored totals could not be opened; counting in memory only');
      return;
    }
    if (text === null) return;
    const stored = decodeUsageTotals(text);
    if (stored === null) {
      this.#writable = false;
      options.report?.('the stored totals are not in a shape this relay reads; left as they are');
      return;
    }
    for (const [week, counts] of Object.entries(stored)) {
      const kept = new Map<UsageKey, number>();
      for (const key of USAGE_KEYS) {
        const n = counts[key];
        if (n !== undefined) kept.set(key, n);
      }
      this.#weeks.set(week, kept);
    }
  }

  /** One more of `key`, in the week it is now. */
  add(key: UsageKey): void {
    const week = weekOf(this.#now());
    let counts = this.#weeks.get(week);
    if (counts === undefined) {
      counts = new Map();
      this.#weeks.set(week, counts);
    }
    counts.set(key, (counts.get(key) ?? 0) + 1);
    this.#dirty = true;
  }

  /** Every total, weeks in order and keys in the list's order. */
  totals(): UsageTotals {
    const out: Record<string, Partial<Record<UsageKey, number>>> = {};
    for (const week of [...this.#weeks.keys()].sort()) {
      const counts = this.#weeks.get(week);
      const row: Partial<Record<UsageKey, number>> = {};
      for (const key of USAGE_KEYS) {
        const n = counts?.get(key);
        if (n !== undefined) row[key] = n;
      }
      out[week] = row;
    }
    return out;
  }

  /** What is written: the totals and a version, and nothing else. */
  serialise(): string {
    return encodeUsageTotals(this.totals());
  }

  /** Writes the totals if they changed since the last write. Returns whether it wrote. */
  save(): boolean {
    if (this.#store === null || !this.#writable || !this.#dirty) return false;
    this.#store.write(this.serialise());
    this.#dirty = false;
    return true;
  }
}

/**
 * HOW FAST ONE SOURCE MAY SEND. A phone that plays sends a handful of increments in a session; a
 * classroom behind one address, a few hundred in an hour. Past the limit an increment is refused
 * and the device keeps it for later, so an honest phone loses nothing.
 *
 * The address is a key in this map for one window and is then forgotten. It is never written.
 */
export class Throttle {
  readonly #limit: number;
  readonly #windowMs: number;
  readonly #seen = new Map<string, { since: number; n: number }>();

  constructor(limit = 120, windowMs = 60_000) {
    this.#limit = limit;
    this.#windowMs = windowMs;
  }

  /** Whether `address` may send one more, now. Counts it when it may. */
  allow(address: string, now: number): boolean {
    const seen = this.#seen.get(address);
    if (seen === undefined || now - seen.since >= this.#windowMs) {
      this.#seen.set(address, { since: now, n: 1 });
      return true;
    }
    if (seen.n >= this.#limit) return false;
    seen.n += 1;
    return true;
  }

  /** Forgets every address whose window has passed. */
  sweep(now: number): void {
    for (const [address, seen] of this.#seen) {
      if (now - seen.since >= this.#windowMs) this.#seen.delete(address);
    }
  }

  /** How many addresses are held right now: what a test reads to see them forgotten. */
  get size(): number {
    return this.#seen.size;
  }
}
