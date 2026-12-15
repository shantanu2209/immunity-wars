import { CLASS_KEPT_MS, CLASS_LIFETIME_MS, encodeClassEvent } from '@immunity-wars/protocol';
import { afterEach, describe, expect, it } from 'vitest';

import { Classes, MAX_OPEN_CLASSES, listenClasses, type ClassServer } from './classes.js';
import type { TotalsStore } from './counts.js';

let seed = 1;
const random = (n: number): Uint8Array =>
  Uint8Array.from({ length: n }, () => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    return seed % 256;
  });

const memoryStore = (): TotalsStore & { text: string | null } => {
  const s = {
    text: null as string | null,
    read: () => s.text,
    write: (t: string) => {
      s.text = t;
    },
  };
  return s;
};

describe('a class', () => {
  it('adds each event to its totals, and nothing else', () => {
    const c = new Classes({ now: () => 0, random });
    const opened = c.open();
    expect(opened).not.toBeNull();
    const code = opened?.code ?? '';
    for (const k of ['joined', 'joined', 'lesson.chapter.1', 'game.won', 'game.lost'] as const) {
      expect(c.add(code, k)).toBe(true);
    }
    expect(c.totals(code)).toEqual({
      v: 1,
      joined: 2,
      chapters: [1, 0, 0, 0, 0, 0, 0],
      won: 1,
      lost: 1,
      open: true,
    });
    expect(c.add('AAAAAA', 'joined')).toBe(false);
  });

  it('is ended only with its key, and its final totals are kept, without the key', () => {
    const store = memoryStore();
    let now = Date.UTC(2026, 11, 16, 5);
    const c = new Classes({ now: () => now, random, store });
    const { code, key } = c.open() ?? { code: '', key: '' };
    c.add(code, 'joined');
    expect(c.end(code, 'f'.repeat(32))).toBe('wrong-key');
    expect(c.end(code, key)).toBe('ended');
    expect(c.add(code, 'joined')).toBe(false);
    expect(c.totals(code)?.open).toBe(false);
    expect(c.totals(code)?.joined).toBe(1);
    expect(c.day(code)).toBe('2026-12-16');
    expect(store.text).not.toContain(key);
    // A restart reads them back.
    const again = new Classes({ now: () => now, random, store });
    expect(again.totals(code)?.joined).toBe(1);
    // And forgets them once their keeping is over.
    now += CLASS_KEPT_MS;
    again.sweep();
    expect(again.totals(code)).toBeNull();
    expect(store.text).not.toContain(code);
  });

  it('ends by itself after its lifetime', () => {
    let now = 0;
    const c = new Classes({ now: () => now, random });
    const { code } = c.open() ?? { code: '' };
    now = CLASS_LIFETIME_MS;
    c.sweep();
    expect(c.totals(code)?.open).toBe(false);
    expect(c.openCount).toBe(0);
  });

  it('opens no more than its bound', () => {
    const c = new Classes({ now: () => 0, random });
    for (let i = 0; i < MAX_OPEN_CLASSES; i += 1) expect(c.open()).not.toBeNull();
    expect(c.open()).toBeNull();
  });

  it('leaves a file it cannot read as it is', () => {
    const store = memoryStore();
    store.text = 'not json';
    const c = new Classes({ now: () => 0, random, store });
    const { code, key } = c.open() ?? { code: '', key: '' };
    c.end(code, key);
    expect(store.text).toBe('not json');
  });
});

describe('the class service over HTTP', () => {
  let server: ClassServer | null = null;
  afterEach(async () => {
    await server?.close();
    server = null;
  });

  it('opens, counts, shows and ends a class', async () => {
    server = await listenClasses({ port: 0 });
    const base = `http://127.0.0.1:${String(server.port)}/class`;
    const opened = (await (await fetch(base, { method: 'POST' })).json()) as {
      code: string;
      key: string;
    };
    expect(opened.code).toMatch(/^[A-Z0-9]{6}$/);
    const send = (body: string): Promise<Response> =>
      fetch(`${base}/${opened.code}`, { method: 'POST', body });
    expect((await send(encodeClassEvent('joined'))).status).toBe(204);
    expect((await send(encodeClassEvent('lesson.chapter.2'))).status).toBe(204);
    expect((await send('{"k":"joined","name":"Asha"}')).status).toBe(400);
    expect((await send('{"k":"optin"}')).status).toBe(400);
    expect((await send('x'.repeat(200))).status).toBe(413);
    const totals = (await (await fetch(`${base}/${opened.code}`)).json()) as {
      joined: number;
      chapters: number[];
    };
    expect(totals.joined).toBe(1);
    expect(totals.chapters[1]).toBe(1);
    expect((await fetch(`${base}/${opened.code}`, { method: 'DELETE' })).status).toBe(403);
    const ended = await fetch(`${base}/${opened.code}`, {
      method: 'DELETE',
      headers: { 'X-Class-Key': opened.key },
    });
    expect(ended.status).toBe(204);
    expect((await send(encodeClassEvent('joined'))).status).toBe(404);
    expect((await fetch(`${base}/ZZZZZZ`)).status).toBe(404);
    expect((await fetch(`http://127.0.0.1:${String(server.port)}/relay`)).status).toBe(404);
  });

  it('throttles opening classes from one address', async () => {
    server = await listenClasses({ port: 0, opensPerMinute: 2 });
    const base = `http://127.0.0.1:${String(server.port)}/class`;
    const statuses = [];
    for (let i = 0; i < 3; i += 1) statuses.push((await fetch(base, { method: 'POST' })).status);
    expect(statuses).toEqual([201, 201, 429]);
  });
});
