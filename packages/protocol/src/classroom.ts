/**
 * THE SCHOOL PILOT'S CLASS (asked for 15 December 2026, for the SBI startup challenge's demo; on the
 * private test build only, never the public app or relay).
 *
 * A teacher opens a class and is given a code. Students type the code on their own phones and then
 * play as they always do, each on their own: the lesson's chapters, games alone. A projector shows
 * the class's totals as they change. This file is everything that crosses the wire for it.
 *
 * WHAT A CLASS IS: SEVEN NUMBERS AND A FEW MORE. How many phones joined, how many finished each
 * chapter of the lesson, how many games were won and how many lost. There is no row for a student,
 * no name, no device id, no time: one event is one key from the fixed list below and nothing else,
 * exactly as the counts of play are (`usage.ts`), and the relay adds one to a total. So the
 * projector cannot show who did what, because nothing anywhere knows.
 *
 * WHAT IS KEPT (ruled by Shantanu, 15 December 2026: "Also keep the totals afterwards"). While a
 * class is open its totals are in memory. When the teacher ends it, or `CLASS_LIFETIME_MS` passes,
 * its final totals are written under its code and the day it opened, for `CLASS_KEPT_MS`, so they
 * can be shown again. Nothing else about a class is ever written.
 *
 * It is its own small service (`packages/server/src/classes.ts`), not the relay: the public relay is
 * not touched by it.
 */
import { z } from 'zod';

import { USAGE_CHAPTER_KEYS } from './usage.js';

/** Everything a phone in a class may tell it: one of these, and nothing beside it. */
export const CLASS_EVENTS = ['joined', ...USAGE_CHAPTER_KEYS, 'game.won', 'game.lost'] as const;
export type ClassEvent = (typeof CLASS_EVENTS)[number];

const KNOWN: ReadonlySet<string> = new Set(CLASS_EVENTS);
export const isClassEvent = (k: string): k is ClassEvent => KNOWN.has(k);

/** How long a class lives at most: a school period or two, and then it is gone. */
export const CLASS_LIFETIME_MS = 3 * 60 * 60 * 1000;

/** How long a class's final totals are kept after it ends. */
export const CLASS_KEPT_MS = 90 * 24 * 60 * 60 * 1000;

/** The path the class endpoints live under, beside the relay's socket. */
export const CLASS_PATH = '/class';

/** An event's body is tiny; anything longer is refused unread. */
export const CLASS_BODY_LIMIT = 96;

/** A class code: six of the room codes' letters, which leave out those easily misread. */
export const CLASS_CODE = /^[ACDEFGHJKMNPQRTUVWXY34679]{6}$/;

/** What the teacher's phone is given when a class opens: its code, and the key that ends it. */
export const ClassOpenedSchema = z.strictObject({
  code: z.string().regex(CLASS_CODE),
  key: z.string().regex(/^[0-9a-f]{32}$/),
});
export type ClassOpened = z.infer<typeof ClassOpenedSchema>;

const count = z.number().int().nonnegative();

/** What the projector reads: the totals, and nothing that could tell one student from another. */
export const ClassTotalsSchema = z.strictObject({
  v: z.literal(1),
  joined: count,
  chapters: z.array(count).length(USAGE_CHAPTER_KEYS.length),
  won: count,
  lost: count,
  /** False once the teacher has ended it: the totals are then its final ones, kept (below). */
  open: z.boolean(),
});
export type ClassTotals = z.infer<typeof ClassTotalsSchema>;

export const emptyClassTotals = (): ClassTotals => ({
  v: 1,
  joined: 0,
  chapters: USAGE_CHAPTER_KEYS.map(() => 0),
  won: 0,
  lost: 0,
  open: true,
});

/** What a phone sends for one event. */
export const encodeClassEvent = (k: ClassEvent): string => JSON.stringify({ k });

const EventSchema = z.strictObject({ k: z.string().refine(isClassEvent) });

/** Reads an event off the wire, or null for anything that is not exactly one. */
export function decodeClassEvent(body: string): ClassEvent | null {
  if (body.length > CLASS_BODY_LIMIT) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return null;
  }
  const r = EventSchema.safeParse(parsed);
  return r.success && isClassEvent(r.data.k) ? r.data.k : null;
}

/** Adds one event to a class's totals. */
export function addClassEvent(totals: ClassTotals, k: ClassEvent): ClassTotals {
  if (k === 'joined') return { ...totals, joined: totals.joined + 1 };
  if (k === 'game.won') return { ...totals, won: totals.won + 1 };
  if (k === 'game.lost') return { ...totals, lost: totals.lost + 1 };
  const n = USAGE_CHAPTER_KEYS.indexOf(k);
  return { ...totals, chapters: totals.chapters.map((c, i) => (i === n ? c + 1 : c)) };
}

/** Reads the totals the relay answers with, or null when they are not exactly that. */
export function decodeClassTotals(text: string): ClassTotals | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  const r = ClassTotalsSchema.safeParse(parsed);
  return r.success ? r.data : null;
}

/** Reads the answer to opening a class, or null. */
export function decodeClassOpened(text: string): ClassOpened | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  const r = ClassOpenedSchema.safeParse(parsed);
  return r.success ? r.data : null;
}

/** One ended class, as it is kept: the day it opened, when it is forgotten, its final totals. */
export interface KeptClass {
  readonly day: string;
  readonly until: number;
  readonly totals: ClassTotals;
}

const KeptFileSchema = z.strictObject({
  v: z.literal(1),
  kept: z.record(
    z.string().regex(CLASS_CODE),
    z.strictObject({
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      until: z.number().int().nonnegative(),
      totals: ClassTotalsSchema,
    }),
  ),
});

/** The kept classes' file, exactly: a version and, by code, what is kept. Nothing else. */
export const encodeKeptClasses = (kept: Readonly<Record<string, KeptClass>>): string =>
  `${JSON.stringify({ v: 1, kept }, null, 1)}\n`;

/** Reads the kept classes' file, or null when it is not exactly that. */
export function decodeKeptClasses(text: string): Record<string, KeptClass> | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  const r = KeptFileSchema.safeParse(parsed);
  return r.success ? r.data.kept : null;
}
