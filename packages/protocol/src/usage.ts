/**
 * THE USAGE COUNTS' WHOLE VOCABULARY (docs/LOOK_PLAN.md §43; asked for on 3 and 4 December 2026).
 *
 * A device whose player has said yes tells the game's server that one thing happened: a chapter of
 * the lesson was finished for the first time, a game was finished, the player said yes. That is
 * all it can say, and this file is the list. The server adds one to a weekly total for that thing
 * and keeps nothing else.
 *
 * WHY IT IS BUILT THIS WAY. The players are children, and the hard rule is no personal data: no
 * accounts, no persistent identifiers, no analytics IDs (CLAUDE.md). So a count is designed so that
 * no record about one device ever exists, on the wire or on the server:
 *
 *   - ONE INCREMENT IS ONE KEY, and nothing else. No identifier, no time, no version, no second
 *     field to tell two requests from one device apart. `UsageIncrementSchema` is strict: a body
 *     with anything more is refused whole, not trimmed.
 *   - REPEAT PLAY HAS NO IDENTIFIER. The device knows how many games it has finished, and sends
 *     only which of four bands this one falls in (`nthBand`). The server never sees the number.
 *   - THE KEYS ARE A FIXED LIST. A key that is not on it is refused, so the totals cannot be made
 *     to carry text.
 *
 * It is not a message of the room's protocol: it does not travel on the relay's socket and carries
 * no version. It lives here because this package is where the client and the server agree on what
 * crosses the network, and both must read this one list.
 */
import { z } from 'zod';

/** How a game was played. */
export const USAGE_MODES = ['alone', 'together'] as const;
export type UsageMode = (typeof USAGE_MODES)[number];

/** The difficulty, by the word a player reads: the code's `training` is Easy (rules 4.1.1). */
export const USAGE_LEVELS = ['easy', 'normal', 'hard'] as const;
export type UsageLevel = (typeof USAGE_LEVELS)[number];

export const USAGE_ENDS = ['won', 'lost'] as const;
export type UsageEnd = (typeof USAGE_ENDS)[number];

/** Which game of this device's this one was, as a band: its first, its second or third, and so on. */
export const USAGE_BANDS = ['1', '2-3', '4-9', '10+'] as const;
export type UsageBand = (typeof USAGE_BANDS)[number];

/**
 * The lesson's chapters, each with a count for the first time a device finishes it. Written out,
 * not built: the list is the whole of what may be counted. The app's `usage.test.ts` holds the
 * lesson to it, so a lesson that gains a chapter fails there and is not silently uncounted.
 */
export const USAGE_CHAPTER_KEYS = [
  'lesson.chapter.1',
  'lesson.chapter.2',
  'lesson.chapter.3',
  'lesson.chapter.4',
  'lesson.chapter.5',
  'lesson.chapter.6',
  'lesson.chapter.7',
] as const;
export const USAGE_CHAPTERS = USAGE_CHAPTER_KEYS.length;

export type UsageKey =
  | 'optin'
  | (typeof USAGE_CHAPTER_KEYS)[number]
  | `game.finished.${UsageMode}.${UsageLevel}.${UsageEnd}`
  | `game.nth.${UsageBand}`;

/** Every count there is, in the order the totals are read in. */
export const USAGE_KEYS: readonly UsageKey[] = [
  'optin',
  ...USAGE_CHAPTER_KEYS,
  ...USAGE_MODES.flatMap((mode) =>
    USAGE_LEVELS.flatMap((level) =>
      USAGE_ENDS.map((end): UsageKey => `game.finished.${mode}.${level}.${end}`),
    ),
  ),
  ...USAGE_BANDS.map((band): UsageKey => `game.nth.${band}`),
];

const KNOWN: ReadonlySet<string> = new Set(USAGE_KEYS);

/** Whether a string is one of the counts. The list is the only source: a pattern would let more in. */
export const isUsageKey = (key: string): key is UsageKey => KNOWN.has(key);

/** One increment, exactly: a key from the list and nothing beside it. */
export const UsageIncrementSchema = z.strictObject({
  k: z.string().refine(isUsageKey, 'not a count this game keeps'),
});

/**
 * The most bytes a body may be. The longest key is under 40 characters; anything longer than this
 * is not an increment, and is refused before it is parsed.
 */
export const USAGE_BODY_LIMIT = 96;

/** What a device sends for one increment. */
export const encodeUsage = (key: UsageKey): string => JSON.stringify({ k: key });

/** Reads a body off the wire: the key it names, or null for anything that is not one increment. */
export function decodeUsage(body: string): UsageKey | null {
  if (body.length > USAGE_BODY_LIMIT) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return null;
  }
  const r = UsageIncrementSchema.safeParse(parsed);
  return r.success && isUsageKey(r.data.k) ? r.data.k : null;
}

const WEEK = /^\d{4}-W\d{2}$/;

/** The server's stored file, exactly: a version, and for each week a number for each key. */
const UsageTotalsSchema = z.strictObject({
  v: z.literal(1),
  weeks: z.record(z.string(), z.record(z.string(), z.number().int().nonnegative())),
});

/** A week's totals, or every week's: only keys on the list, only numbers above nothing. */
export type UsageTotals = Readonly<Record<string, Readonly<Partial<Record<UsageKey, number>>>>>;

/** What the server writes: the totals and a version, and nothing else. */
export const encodeUsageTotals = (weeks: UsageTotals): string =>
  `${JSON.stringify({ v: 1, weeks }, null, 1)}\n`;

/**
 * Reads the server's stored totals: null for anything that is not that file. A stored file is a
 * trust boundary like any other, so a week that is not a week and a key that is not on today's list
 * are left out, not carried.
 */
export function decodeUsageTotals(text: string): UsageTotals | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  const r = UsageTotalsSchema.safeParse(parsed);
  if (!r.success) return null;
  const out: Record<string, Partial<Record<UsageKey, number>>> = {};
  for (const [week, counts] of Object.entries(r.data.weeks)) {
    if (!WEEK.test(week)) continue;
    const row: Partial<Record<UsageKey, number>> = {};
    for (const key of USAGE_KEYS) {
      const n = counts[key];
      if (n !== undefined && n > 0) row[key] = n;
    }
    if (Object.keys(row).length > 0) out[week] = row;
  }
  return out;
}

/** The count for the `n`th chapter of the lesson (from 1), or null when there is no such count. */
export function chapterKey(n: number): UsageKey | null {
  const key = `lesson.chapter.${String(n)}`;
  return Number.isInteger(n) && isUsageKey(key) ? key : null;
}

/** The difficulty as the counts name it; null for a difficulty the counts do not know. */
export function usageLevel(difficulty: string): UsageLevel | null {
  if (difficulty === 'training') return 'easy';
  return difficulty === 'normal' || difficulty === 'hard' ? difficulty : null;
}

/** The count for a finished game. */
export const gameKey = (mode: UsageMode, level: UsageLevel, end: UsageEnd): UsageKey =>
  `game.finished.${mode}.${level}.${end}`;

/** The band a device's `n`th finished game falls in (from 1). */
export function nthBand(n: number): UsageBand {
  if (n <= 1) return '1';
  if (n <= 3) return '2-3';
  return n <= 9 ? '4-9' : '10+';
}

/** The count for the band a device's `n`th finished game falls in. */
export const nthKey = (n: number): UsageKey => `game.nth.${nthBand(n)}`;
