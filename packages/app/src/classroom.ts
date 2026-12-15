/**
 * THE SCHOOL PILOT ON THIS DEVICE (asked for 15 December 2026; `packages/protocol/src/classroom.ts`
 * says what a class is). On the private test build only: a public build has no class address, and
 * every function here does nothing without one.
 *
 * A STUDENT'S PHONE keeps the code of the class it joined, and which chapters it has already told the
 * class of, so a chapter played again is not counted twice. It sends one event at a time, each a key
 * from the fixed list and nothing else: joining, a chapter finished, a game alone won or lost.
 *
 * A TEACHER'S PHONE keeps the code and the key of the class it opened, so a reload of the projector
 * page does not lose the class. Both are kept on the device only, and both go when the class does.
 */
import {
  ClassOpenedSchema,
  chapterKey,
  decodeClassOpened,
  decodeClassTotals,
  encodeClassEvent,
  type ClassEvent,
  type ClassOpened,
  type ClassTotals,
} from '@immunity-wars/protocol';
import { z } from 'zod';

import type { KeyValueStore } from './settings';

/**
 * WHICH BUILDS HAVE IT. `uat`, behind our Google sign-in, is the teacher's: it opens a class and
 * shows the projector, and can join one too. `school`, at the open class address, is a student's:
 * it can only join. Every other build, the public web app and the Android app among them, has no
 * class at all: `CLASS_URL` is null there and nothing here is ever called.
 */
export const CLASS_TEACHER = import.meta.env.MODE === 'uat';
export const CLASS_BUILD = CLASS_TEACHER || import.meta.env.MODE === 'school';
/** Same origin as the page: the server hands `/class` to the class service. */
export const CLASS_URL: string | null =
  import.meta.env.VITE_CLASS_URL ?? (CLASS_BUILD ? '/class' : null);

export const CLASS_KEY = 'immunity-wars.class';
export const TEACHING_KEY = 'immunity-wars.teaching';

const MemberSchema = z.strictObject({
  v: z.literal(1),
  code: z.string(),
  /** The chapters this phone has told the class of. */
  sent: z.array(z.number().int()),
});
export type ClassMember = z.infer<typeof MemberSchema>;

function read<T>(store: KeyValueStore | null, key: string, schema: z.ZodType<T>): T | null {
  if (store === null) return null;
  try {
    const raw = store.getItem(key);
    if (raw === null) return null;
    const r = schema.safeParse(JSON.parse(raw));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}
function write(store: KeyValueStore | null, key: string, value: unknown): void {
  try {
    if (value === null) store?.removeItem(key);
    else store?.setItem(key, JSON.stringify(value));
  } catch {
    // A write the browser refuses keeps the value for this session only.
  }
}

export type JoinOutcome = 'joined' | 'no-class' | 'unreachable';

/** The class service, as the app sees it: a fetch, and nothing kept but in the store. */
export class Classroom {
  readonly #url: string;
  readonly #store: KeyValueStore | null;
  readonly #fetch: typeof fetch;
  #member: ClassMember | null;
  #teaching: ClassOpened | null;

  constructor(
    url: string,
    store: KeyValueStore | null,
    // Wrapped: the browser's fetch called as a method of another object throws "Illegal invocation".
    fetcher: typeof fetch = (input, init) => fetch(input, init),
  ) {
    this.#url = url;
    this.#store = store;
    this.#fetch = fetcher;
    this.#member = read(store, CLASS_KEY, MemberSchema);
    this.#teaching = read(store, TEACHING_KEY, ClassOpenedSchema);
  }

  /** The class this phone is in, as a student. */
  get member(): string | null {
    return this.#member?.code ?? null;
  }

  /** The class this phone opened, as a teacher. */
  get teaching(): ClassOpened | null {
    return this.#teaching;
  }

  async #send(code: string, k: ClassEvent): Promise<number | null> {
    try {
      const res = await this.#fetch(`${this.#url}/${code}`, {
        method: 'POST',
        body: encodeClassEvent(k),
        credentials: 'same-origin',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
      });
      if (res.status === 404 && this.#member?.code === code) this.leave();
      return res.status;
    } catch {
      return null;
    }
  }

  /** Joins a class by its code. */
  async join(code: string, chaptersDone: number): Promise<JoinOutcome> {
    const status = await this.#send(code, 'joined');
    if (status === 404) return 'no-class';
    if (status !== 204) return 'unreachable';
    // Chapters done before joining are this phone's past, not the class's work: not sent.
    this.#member = {
      v: 1,
      code,
      sent: Array.from({ length: chaptersDone }, (_, i) => i + 1),
    };
    write(this.#store, CLASS_KEY, this.#member);
    return 'joined';
  }

  leave(): void {
    this.#member = null;
    write(this.#store, CLASS_KEY, null);
  }

  /** The lesson's chapters this phone has finished, at most: any not yet told to the class are. */
  async chapters(done: number): Promise<void> {
    const m = this.#member;
    if (m === null) return;
    for (let n = 1; n <= done; n += 1) {
      const k = chapterKey(n);
      if (k === null || m.sent.includes(n)) continue;
      if ((await this.#send(m.code, k as ClassEvent)) !== 204) return;
      m.sent.push(n);
      write(this.#store, CLASS_KEY, m);
    }
  }

  /** A game alone, finished. */
  async game(won: boolean): Promise<void> {
    const m = this.#member;
    if (m === null) return;
    await this.#send(m.code, won ? 'game.won' : 'game.lost');
  }

  /** Opens a class, as its teacher. */
  async open(): Promise<ClassOpened | null> {
    try {
      const res = await this.#fetch(this.#url, { method: 'POST', cache: 'no-store' });
      if (res.status !== 201) return null;
      const opened = decodeClassOpened(await res.text());
      if (opened === null) return null;
      this.#teaching = opened;
      write(this.#store, TEACHING_KEY, opened);
      return opened;
    } catch {
      return null;
    }
  }

  /** A class's totals, open or kept, by its code. 'gone' when the service has no such class. */
  async totals(code: string): Promise<ClassTotals | 'gone' | null> {
    try {
      const res = await this.#fetch(`${this.#url}/${code}`, { cache: 'no-store' });
      if (res.status === 404) return 'gone';
      if (res.status !== 200) return null;
      return decodeClassTotals(await res.text());
    } catch {
      return null;
    }
  }

  /** Ends the class this phone opened. Its totals stay readable by code, as ruled. */
  async end(): Promise<boolean> {
    const t = this.#teaching;
    if (t === null) return false;
    try {
      const res = await this.#fetch(`${this.#url}/${t.code}`, {
        method: 'DELETE',
        headers: { 'X-Class-Key': t.key },
        cache: 'no-store',
      });
      if (res.status !== 204 && res.status !== 404) return false;
    } catch {
      return false;
    }
    this.forgetTeaching();
    return true;
  }

  forgetTeaching(): void {
    this.#teaching = null;
    write(this.#store, TEACHING_KEY, null);
  }
}
