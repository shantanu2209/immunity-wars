/**
 * THE SCHOOL PILOT'S CLASSES (asked for 15 December 2026; `packages/protocol/src/classroom.ts` says
 * what a class is and what crosses the wire).
 *
 * ITS OWN SERVICE, NOT THE RELAY. The public relay's process is not touched by any of this: this file
 * listens on a port of its own (`classes-main.ts`), on the private test build's server, behind that
 * build's Google sign-in. The relay's `Throttle` and `mintCode` are borrowed, and nothing else.
 *
 * WHAT IT HOLDS: for each open class, its totals, its code, the key that ends it, and when it opened.
 * For each ended class, its final totals and the day it opened, kept for `CLASS_KEPT_MS` and written
 * to one file (ruled 15 December 2026: "Also keep the totals afterwards"). Never a name, a device, an
 * address, or the time of any event. The address a request came from is used in memory by the
 * throttle for a minute and never written or logged, as for the counts of play.
 */
import { once } from 'node:events';
import { STATUS_CODES, createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import {
  CLASS_BODY_LIMIT,
  CLASS_CODE,
  CLASS_KEPT_MS,
  CLASS_LIFETIME_MS,
  CLASS_PATH,
  addClassEvent,
  decodeClassEvent,
  decodeKeptClasses,
  emptyClassTotals,
  encodeKeptClasses,
  type ClassEvent,
  type ClassOpened,
  type ClassTotals,
  type KeptClass,
} from '@immunity-wars/protocol';
import { Throttle, type TotalsStore } from './counts.js';
import { mintCode } from './hub.js';
import { addressOf } from './node.js';

/** The most classes open at once. A pilot has one or two; this is a bound, not a plan. */
export const MAX_OPEN_CLASSES = 50;
/** No total goes past this: a class is a room of people, and a number past it is somebody's loop. */
export const CLASS_COUNT_CAP = 10_000;

interface Open {
  readonly key: string;
  readonly opened: number;
  totals: ClassTotals;
}
type Kept = KeptClass;

const dayOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export class Classes {
  readonly #now: () => number;
  readonly #random: (n: number) => Uint8Array;
  readonly #store: TotalsStore | null;
  readonly #report: (problem: string) => void;
  readonly #open = new Map<string, Open>();
  readonly #kept = new Map<string, Kept>();
  /** A file that could not be read is left as it is, and never written over. */
  #writable = true;

  constructor(options: {
    now: () => number;
    random: (n: number) => Uint8Array;
    store?: TotalsStore | null;
    report?: (problem: string) => void;
  }) {
    this.#now = options.now;
    this.#random = options.random;
    this.#store = options.store ?? null;
    this.#report = options.report ?? (() => undefined);
    const text = this.#store?.read() ?? null;
    if (text === null) return;
    const kept = decodeKeptClasses(text);
    if (kept === null) {
      this.#writable = false;
      this.#report('the kept classes file could not be read; it is left as it is');
      return;
    }
    for (const [code, k] of Object.entries(kept)) this.#kept.set(code, k);
  }

  /** Opens a class: its code, and the key only the teacher's phone is given. Null when full. */
  open(): ClassOpened | null {
    if (this.#open.size >= MAX_OPEN_CLASSES) return null;
    let code = mintCode(this.#random);
    while (this.#open.has(code) || this.#kept.has(code)) code = mintCode(this.#random);
    const key = Array.from(this.#random(16), (b) => b.toString(16).padStart(2, '0')).join('');
    this.#open.set(code, { key, opened: this.#now(), totals: emptyClassTotals() });
    return { code, key };
  }

  /** One event for an open class. False when there is no such open class. */
  add(code: string, k: ClassEvent): boolean {
    const c = this.#open.get(code);
    if (c === undefined) return false;
    const next = addClassEvent(c.totals, k);
    const over =
      next.joined > CLASS_COUNT_CAP ||
      next.won > CLASS_COUNT_CAP ||
      next.lost > CLASS_COUNT_CAP ||
      next.chapters.some((n) => n > CLASS_COUNT_CAP);
    if (!over) c.totals = next;
    return true;
  }

  /** A class's totals, open or kept, or null. */
  totals(code: string): ClassTotals | null {
    return this.#open.get(code)?.totals ?? this.#kept.get(code)?.totals ?? null;
  }

  /** The day a class opened, open or kept. */
  day(code: string): string | null {
    const c = this.#open.get(code);
    if (c !== undefined) return dayOf(c.opened);
    return this.#kept.get(code)?.day ?? null;
  }

  /** Ends a class with its key: 'ended', 'wrong-key', or 'none' when no such class is open. */
  end(code: string, key: string): 'ended' | 'wrong-key' | 'none' {
    const c = this.#open.get(code);
    if (c === undefined) return 'none';
    if (c.key !== key) return 'wrong-key';
    this.#keep(code, c);
    return 'ended';
  }

  /** Ends every class past its lifetime, and forgets every kept one past its keeping. */
  sweep(): void {
    const now = this.#now();
    for (const [code, c] of this.#open) {
      if (now - c.opened >= CLASS_LIFETIME_MS) this.#keep(code, c);
    }
    let dropped = false;
    for (const [code, k] of this.#kept) {
      if (now >= k.until) {
        this.#kept.delete(code);
        dropped = true;
      }
    }
    if (dropped) this.#save();
  }

  get openCount(): number {
    return this.#open.size;
  }

  #keep(code: string, c: Open): void {
    this.#open.delete(code);
    this.#kept.set(code, {
      day: dayOf(c.opened),
      until: this.#now() + CLASS_KEPT_MS,
      totals: { ...c.totals, open: false },
    });
    this.#save();
  }

  #save(): void {
    if (this.#store === null || !this.#writable) return;
    try {
      this.#store.write(encodeKeptClasses(Object.fromEntries(this.#kept)));
    } catch (e) {
      this.#report(e instanceof Error ? e.message : 'the kept classes could not be written');
    }
  }
}

export interface ClassServer {
  readonly port: number;
  readonly classes: Classes;
  close(): Promise<void>;
}

/** `/class/ABCDEF` names a class; `/class` alone is where one is opened. */
function codeIn(url: string | undefined): string | null | undefined {
  const path = (url ?? '').split('?')[0] ?? '';
  if (path === CLASS_PATH || path === `${CLASS_PATH}/`) return null;
  const prefix = `${CLASS_PATH}/`;
  if (!path.startsWith(prefix)) return undefined;
  const code = path.slice(prefix.length).toUpperCase();
  return CLASS_CODE.test(code) ? code : undefined;
}

function readBody(req: IncomingMessage, limit: number): Promise<string | null> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let done = false;
    req.on('data', (chunk: Buffer) => {
      if (done) return;
      size += chunk.length;
      if (size > limit) {
        // Refused unread: the rest is let run past, so the answer still reaches the sender.
        done = true;
        chunks.length = 0;
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!done) resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', () => {
      if (!done) resolve(null);
    });
  });
}

export async function listenClasses(options: {
  readonly port: number;
  readonly host?: string;
  readonly trustProxy?: boolean;
  readonly store?: TotalsStore | null;
  readonly now?: () => number;
  /** How many classes one address may open in a minute. */
  readonly opensPerMinute?: number;
  /** How many events one address may send in a minute: a whole school behind one address. */
  readonly eventsPerMinute?: number;
  readonly sweepEveryMs?: number;
}): Promise<ClassServer> {
  const now = options.now ?? ((): number => Date.now());
  const classes = new Classes({
    now,
    random: (n) => crypto.getRandomValues(new Uint8Array(n)),
    store: options.store ?? null,
    report: (p) => {
      console.error('classes:', p);
    },
  });
  const opens = new Throttle(options.opensPerMinute ?? 10);
  const events = new Throttle(options.eventsPerMinute ?? 600);

  const http = createServer((req, res) => {
    void answer(req, res);
  });
  const answer = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const reply = (status: number, body?: unknown, more: Record<string, string> = {}): void => {
      if (res.headersSent) return;
      const text = body === undefined ? '' : JSON.stringify(body);
      res.writeHead(status, {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
        'Content-Length': Buffer.byteLength(text),
        ...(text === '' ? {} : { 'Content-Type': 'application/json' }),
        ...more,
      });
      res.end(text);
    };
    const code = codeIn(req.url);
    if (code === undefined) {
      const body = STATUS_CODES[404] ?? 'Not Found';
      res.writeHead(404, {
        'Access-Control-Allow-Origin': '*',
        'Content-Length': Buffer.byteLength(body),
      });
      res.end(body);
      return;
    }
    if (req.method === 'OPTIONS') {
      reply(204, undefined, {
        'Access-Control-Allow-Methods': 'GET, POST, DELETE',
        'Access-Control-Allow-Headers': 'Content-Type, X-Class-Key',
        'Access-Control-Max-Age': '86400',
      });
      return;
    }
    const address = addressOf(req, options.trustProxy ?? false);
    if (code === null) {
      if (req.method !== 'POST') return reply(405, undefined, { Allow: 'POST' });
      if (!opens.allow(address, now())) return reply(429);
      const opened = classes.open();
      return opened === null ? reply(503) : reply(201, opened);
    }
    if (req.method === 'GET') {
      const totals = classes.totals(code);
      return totals === null ? reply(404) : reply(200, totals);
    }
    if (req.method === 'POST') {
      if (!events.allow(address, now())) return reply(429);
      const body = await readBody(req, CLASS_BODY_LIMIT);
      if (body === null) return reply(413, undefined, { Connection: 'close' });
      const k = decodeClassEvent(body);
      if (k === null) return reply(400);
      return classes.add(code, k) ? reply(204) : reply(404);
    }
    if (req.method === 'DELETE') {
      const key = req.headers['x-class-key'];
      const got = classes.end(code, typeof key === 'string' ? key : '');
      return reply(got === 'ended' ? 204 : got === 'wrong-key' ? 403 : 404);
    }
    reply(405, undefined, { Allow: 'GET, POST, DELETE' });
  };

  http.listen(options.port, options.host ?? '127.0.0.1');
  await once(http, 'listening');
  const sweeping = setInterval(() => {
    classes.sweep();
    opens.sweep(now());
    events.sweep(now());
  }, options.sweepEveryMs ?? 30_000);
  sweeping.unref();
  return {
    port: (http.address() as AddressInfo).port,
    classes,
    close: () =>
      new Promise<void>((resolve) => {
        clearInterval(sweeping);
        http.close(() => {
          resolve();
        });
        http.closeAllConnections();
      }),
  };
}
