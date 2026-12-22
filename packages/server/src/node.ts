/**
 * THE NODE ADAPTER: the hub on a WebSocket server, on the development machine (P3.4) and in
 * production on a Google Cloud server (P3.5, brief v1.4, 25 September 2026).
 *
 * Deliberately a few lines. Everything that is not "bytes in, bytes out, a socket closed" is the
 * hub's or the room's, so this file is what a move to another platform rewrites, and nothing else.
 *
 * `ws` is the one dependency, and the first in a process that LISTENS. `docs/SECURITY_NOTES.md`
 * records it: pinned exactly, no dependencies of its own, and the listening-process property
 * restated to cover it.
 */
import { once } from 'node:events';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { STATUS_CODES, createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import { CLIENT_FRAME_LIMIT, USAGE_BODY_LIMIT, decodeUsage } from '@immunity-wars/protocol';
import { WebSocketServer, type RawData, type WebSocket } from 'ws';

import { Tally, Throttle, type TotalsStore } from './counts.js';
import { CLOSE, Hub, mintCode, type Limits, type Link } from './hub.js';

export interface RelayOptions {
  readonly port: number;
  /**
   * Where to listen. Defaults to this machine only: exposing a relay to a network is a choice
   * made by saying so (`HOST=0.0.0.0`), not something a development run does by accident. In
   * production it stays on this machine, and the TLS front is what the internet reaches.
   */
  readonly host?: string;
  /** How often the hub sweeps: rooms past their grace period, connections that never joined. */
  readonly sweepEveryMs?: number;
  /**
   * How often every connection is pinged. One that has not answered the previous ping is ended and
   * its member marked away (P3.5). Without it, a phone that loses its signal sends nothing at all,
   * and the table would see its player present until the operating system gave up on the
   * connection, which can take hours: Gate A asks that a drop be visible to everyone.
   */
  readonly heartbeatMs?: number;
  /**
   * Whether to believe `X-Forwarded-For`, and then only on a connection from this machine itself.
   * In production the TLS front runs here and every connection arrives from it, so without the
   * header every player would share one address and the per-address limits would be one limit for
   * everybody. Off by default: a relay that believed the header from anyone would let anyone pick
   * the address they are counted by.
   */
  readonly trustProxy?: boolean;
  readonly limits?: Limits;
  /** Whether rooms for another body are held (section 84); off unless named. See `HubOptions`. */
  readonly otherBodies?: boolean;
  readonly now?: () => number;
  /**
   * THE USAGE COUNTS (docs/LOOK_PLAN.md §43): given, the relay answers `POST /count` by adding one
   * to a weekly total (`counts.ts` says what is kept and what is not). Absent, `/count` is answered
   * as every other plain request is, and nothing is counted.
   */
  readonly counts?: {
    /** Where the totals are kept between restarts; null or absent keeps them in memory only. */
    readonly store?: TotalsStore | null;
    /** How often changed totals are written. */
    readonly saveEveryMs?: number;
    /** The most increments one address may send in a minute. */
    readonly perMinute?: number;
  };
}

export interface Relay {
  readonly port: number;
  readonly hub: Hub;
  /** The usage counts, or null when this relay keeps none. */
  readonly counts: Tally | null;
  close(): Promise<void>;
}

/** The one path that is not the relay's socket. */
export const COUNT_PATH = '/count';

/**
 * The totals in a file: read whole, and written whole to a file beside it that then takes its
 * place, so a stop in the middle of a write leaves the old totals and not half of the new.
 */
export function fileStore(path: string): TotalsStore {
  return {
    read: () => {
      try {
        return readFileSync(path, 'utf8');
      } catch (e) {
        if ((e as { code?: unknown }).code === 'ENOENT') return null;
        throw e;
      }
    },
    write: (text) => {
      const beside = `${path}.writing`;
      writeFileSync(beside, text, { mode: 0o600 });
      renameSync(beside, path);
    },
  };
}

/** What every plain request got before there were counts, and every other one still gets. */
function upgradeRequired(res: ServerResponse): void {
  const body = STATUS_CODES[426] ?? 'Upgrade Required';
  res.writeHead(426, { 'Content-Length': Buffer.byteLength(body), 'Content-Type': 'text/plain' });
  res.end(body);
}

/**
 * ONE INCREMENT. The answer says only whether it was counted: 204 when it was, and otherwise why
 * not, by status alone. Nothing a request carried is logged, and nothing but the key is read.
 *
 * `Access-Control-Allow-Origin: *` because the Android app is another origin, and the app must be
 * able to tell counted from refused: an increment it cannot tell was counted, it sends again. The
 * answer carries nothing a page could not be shown.
 */
function answerCount(
  req: IncomingMessage,
  res: ServerResponse,
  tally: Tally,
  allowed: boolean,
): void {
  const done = (status: number, more: Record<string, string> = {}): void => {
    if (res.headersSent) return;
    res.writeHead(status, {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      'Content-Length': 0,
      ...more,
    });
    res.end();
  };
  if (req.method === 'OPTIONS') {
    done(204, { 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' });
    return;
  }
  if (req.method !== 'POST') {
    done(405, { Allow: 'POST' });
    return;
  }
  if (!allowed) {
    done(429);
    return;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  req.on('data', (chunk: Buffer) => {
    size += chunk.length;
    if (size > USAGE_BODY_LIMIT) {
      // Too long to be an increment: refused without reading the rest.
      done(413, { Connection: 'close' });
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });
  req.on('end', () => {
    const key = decodeUsage(Buffer.concat(chunks).toString('utf8'));
    if (key === null) {
      done(400);
      return;
    }
    tally.add(key);
    done(204);
  });
  req.on('error', () => undefined);
}

const bytesOf = (data: RawData): Uint8Array =>
  Array.isArray(data)
    ? new Uint8Array(Buffer.concat(data))
    : data instanceof ArrayBuffer
      ? new Uint8Array(data)
      : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);

/** A failure inside the hub is logged by kind and message only: never a frame, a name or a ref. */
const report = (e: unknown): void => {
  console.error('relay:', e instanceof Error ? e.message : 'unknown failure');
};

const LOOPBACK: ReadonlySet<string> = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/**
 * The address a connection is counted by (see `trustProxy`). Held in memory by the hub for as long
 * as the connection or a counting window lasts, and never logged.
 */
export function addressOf(
  req: Pick<IncomingMessage, 'headers'> & { socket: { remoteAddress?: string | undefined } },
  trustProxy: boolean,
): string {
  const peer = req.socket.remoteAddress ?? 'unknown';
  if (!trustProxy || !LOOPBACK.has(peer)) return peer;
  const header = req.headers['x-forwarded-for'];
  const value = Array.isArray(header) ? header[header.length - 1] : header;
  // The LAST entry is the one the front wrote. Anything before it came from the client, who could
  // have written anything.
  const last = value?.split(',').pop()?.trim();
  return last !== undefined && last !== '' ? last : peer;
}

export async function listen(options: RelayOptions): Promise<Relay> {
  const hub = new Hub({
    now: options.now ?? ((): number => Date.now()),
    mintCode: () => mintCode((n) => crypto.getRandomValues(new Uint8Array(n))),
    ...(options.limits ? { limits: options.limits } : {}),
    ...(options.otherBodies === true ? { otherBodies: true } : {}),
  });
  const now = options.now ?? ((): number => Date.now());
  const tally = options.counts
    ? new Tally({
        now,
        store: options.counts.store ?? null,
        report: (problem) => {
          console.error('counts:', problem);
        },
      })
    : null;
  const throttle = new Throttle(options.counts?.perMinute);
  // AN HTTP SERVER OF THE RELAY'S OWN, where `ws` used to make one: so that one path, and only
  // when the counts are on, is answered as something other than "this is a socket's address".
  const http = createServer((req, res) => {
    if (tally === null || req.url !== COUNT_PATH) {
      upgradeRequired(res);
      return;
    }
    const address = addressOf(req, options.trustProxy ?? false);
    answerCount(req, res, tally, req.method !== 'POST' || throttle.allow(address, now()));
  });
  const server = new WebSocketServer({
    server: http,
    // A client's frame is small (protocol `CLIENT_FRAME_LIMIT`), and the application compresses,
    // so the transport neither needs to accept more nor to compress again.
    maxPayload: CLIENT_FRAME_LIMIT,
    perMessageDeflate: false,
  });
  const answered = new WeakMap<WebSocket, boolean>();

  server.on('connection', (socket: WebSocket, req: IncomingMessage) => {
    const link: Link = {
      send: (bytes) => {
        socket.send(bytes);
      },
      close: (code, reason) => {
        socket.close(code, reason);
      },
    };
    // Refused links are closed by the hub and never counted, so nothing below is attached to them.
    if (!hub.open(link, addressOf(req, options.trustProxy ?? false))) return;
    answered.set(socket, true);
    socket.on('pong', () => {
      answered.set(socket, true);
    });
    socket.on('message', (data, isBinary) => {
      // Every frame is binary (the framing is gzip); text is not a message of any version.
      if (!isBinary) {
        link.close(CLOSE.malformed, 'malformed');
        return;
      }
      hub.message(link, bytesOf(data)).catch(report);
    });
    socket.on('close', () => {
      hub.closed(link).catch(report);
    });
    // An error is always followed by a close, which is where the member is marked away.
    socket.on('error', () => undefined);
  });

  http.listen(options.port, options.host ?? '127.0.0.1');
  await once(http, 'listening');
  const sweeping = setInterval(() => {
    hub.sweep().catch(report);
  }, options.sweepEveryMs ?? 10_000);
  sweeping.unref();
  const saveCounts = (): void => {
    try {
      tally?.save();
    } catch (e) {
      report(e);
    }
  };
  const counting = setInterval(() => {
    saveCounts();
    throttle.sweep(now());
  }, options.counts?.saveEveryMs ?? 30_000);
  counting.unref();
  const heartbeat = setInterval(() => {
    for (const socket of server.clients) {
      if (answered.get(socket) === false) {
        socket.terminate();
        continue;
      }
      answered.set(socket, false);
      socket.ping();
    }
  }, options.heartbeatMs ?? 20_000);
  heartbeat.unref();

  return {
    port: (http.address() as AddressInfo).port,
    hub,
    counts: tally,
    close: () =>
      new Promise<void>((resolve) => {
        clearInterval(sweeping);
        clearInterval(heartbeat);
        clearInterval(counting);
        // The totals are written before the relay goes: a restart must not lose a week's counts.
        saveCounts();
        for (const socket of server.clients) socket.terminate();
        server.close(() => {
          http.close(() => {
            resolve();
          });
          http.closeAllConnections();
        });
      }),
  };
}
