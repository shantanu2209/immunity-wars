/**
 * THE SCHOOL PILOT ON THE DEVICE (`classroom.ts`): what a student's phone sends, and when. Each event
 * is one key from the fixed list and nothing else; a chapter is told to the class once; chapters
 * finished before joining are not the class's; a class that is gone is forgotten.
 */
import { decodeClassEvent } from '@immunity-wars/protocol';
import { describe, expect, it } from 'vitest';

import { CLASS_KEY, Classroom } from './classroom';
import type { KeyValueStore } from './settings';

function fakeStore(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

/** A class service that answers `status` and records each body, which must be exactly one event. */
function fakeService(status = 204): { fetcher: typeof fetch; sent: string[] } {
  const sent: string[] = [];
  const fetcher = (async (_url: string, init?: RequestInit) => {
    const body = typeof init?.body === 'string' ? init.body : '';
    const k = decodeClassEvent(body);
    if (k === null) throw new Error(`not one event: ${body}`);
    sent.push(k);
    return new Response(null, { status });
  }) as typeof fetch;
  return { fetcher, sent };
}

describe('a student in a class', () => {
  it('sends joining, then each chapter once, and each game', async () => {
    const svc = fakeService();
    const store = fakeStore();
    const c = new Classroom('/class', store, svc.fetcher);
    expect(await c.join('ACDEFG', 2)).toBe('joined');
    await c.chapters(2);
    await c.chapters(3);
    await c.chapters(3);
    await c.game(true);
    await c.game(false);
    expect(svc.sent).toEqual(['joined', 'lesson.chapter.3', 'game.won', 'game.lost']);
    // Kept across a reload, and still not twice.
    const again = new Classroom('/class', store, svc.fetcher);
    expect(again.member).toBe('ACDEFG');
    await again.chapters(3);
    expect(svc.sent).toHaveLength(4);
  });

  it('sends nothing when it is in no class', async () => {
    const svc = fakeService();
    const c = new Classroom('/class', fakeStore(), svc.fetcher);
    await c.chapters(5);
    await c.game(true);
    expect(svc.sent).toEqual([]);
  });

  it('is told when there is no such class, and joins nothing', async () => {
    const store = fakeStore();
    const c = new Classroom('/class', store, fakeService(404).fetcher);
    expect(await c.join('ACDEFG', 0)).toBe('no-class');
    expect(c.member).toBeNull();
    expect(store.map.has(CLASS_KEY)).toBe(false);
  });

  it('forgets a class that has ended', async () => {
    let status = 204;
    const fetcher = (async () => new Response(null, { status })) as typeof fetch;
    const c = new Classroom('/class', fakeStore(), fetcher);
    await c.join('ACDEFG', 0);
    status = 404;
    await c.game(true);
    expect(c.member).toBeNull();
  });

  it('keeps nothing about the student but the code and the chapters told', async () => {
    const store = fakeStore();
    const c = new Classroom('/class', store, fakeService().fetcher);
    await c.join('ACDEFG', 1);
    expect(JSON.parse(store.map.get(CLASS_KEY) ?? '')).toEqual({ v: 1, code: 'ACDEFG', sent: [1] });
  });
});
