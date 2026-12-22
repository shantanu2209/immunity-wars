/**
 * THE LYMPH NODES ON THE FULL BODY'S BOARD (queue Q26, drawn 22 December 2026).
 *
 * The engine has the nodes as places when its pool brings the `lymphNodes` mechanic. What the
 * screens add is read here, through the session as the play screen reads it: the session says
 * which node is closed and what its macrophage can eat (the engine's `nodeClosed` and
 * `nodeEatable`, never re-derived in the UI); the body offers the free swallow on exactly those
 * invaders, and the engine accepts it; the board has a place at each node, even an empty one, with
 * its health and what has settled in it. And a game without the nodes, today's, has none of it:
 * no query, no row, no place.
 */

import { describe, expect, it } from 'vitest';

import { DECK_MASTER, MODES } from '@immunity-wars/content';
import * as engine from '@immunity-wars/engine';
import { LocalSession, MemoryStorage, poolFor, type SessionView } from '@immunity-wars/session';
import { actionRows, bodyOffers, buildNodeModel } from '@immunity-wars/ui';

type Raw = Record<string, unknown>;

const FULL_BODY = (MODES as readonly { id: string; packs: readonly string[] }[]).find(
  (m) => m.id === 'fullBody',
);

function game(withNodes: boolean): Raw {
  if (!FULL_BODY) throw new Error('there is no fullBody mode: this test is aimed at nothing');
  const g = engine.newGame(
    withNodes ? { difficulty: 'normal', pool: poolFor(FULL_BODY.packs) } : { difficulty: 'normal' },
  ) as unknown as Raw;
  g['phase'] = 'command';
  g['invaders'] = [];
  return g;
}

/** Makes a card's invader as a draw does, and puts it in the body. */
function add(g: Raw, dz: string): Raw {
  const c = (DECK_MASTER as readonly { dz: string }[]).find((x) => x.dz === dz);
  if (!c) throw new Error(`there is no card "${dz}"`);
  const iv = engine.makeInvader(g as never, { ...c } as never) as unknown as Raw;
  (g['invaders'] as Raw[]).push(iv);
  return iv;
}

function session(g: Raw): LocalSession {
  return LocalSession.resume(structuredClone(g), { storage: new MemoryStorage(), now: () => 0 });
}

describe('the lymph nodes on the board', () => {
  it('the session says what a node can eat, the body offers it free, and the engine accepts it', async () => {
    const g = game(true);
    const plague = add(g, 'Plague');
    plague['tagged'] = true;
    expect(plague['inNode'], 'THE PLAGUE DID NOT SETTLE IN ITS NODE').toBe(true);
    // A second, so that something is still there to eat once the macrophage has eaten.
    const second = add(g, 'Plague');
    second['tagged'] = true;
    const lane = String(plague['lane']);
    const s = session(g);
    const v: SessionView = s.getView();
    const q = v.queries.nodes?.[lane];
    expect(q, 'THE SESSION SAYS NOTHING OF THE NODE').toBeDefined();
    // Two settled in a node that holds two: it is full, and nothing crosses through it.
    expect(q?.closed, 'A FULL NODE IS NOT SAID TO BE CLOSED').toBe(true);
    expect((q?.eatable as Raw[]).map((x) => x['id'])).toEqual([plague['id'], second['id']]);

    const offers = bodyOffers(v).board.filter((o) => o.action === 'nodeengulf');
    expect(
      offers.map((o) => o.invaderId),
      'THE BODY DOES NOT OFFER THE FREE SWALLOW',
    ).toEqual([plague['id'], second['id']]);
    expect(offers[0]?.cost, 'THE FREE SWALLOW IS PRICED').toBeNull();
    expect(actionRows(v).some((r) => r.action === 'nodeengulf' && r.available)).toBe(true);

    const node = [...buildNodeModel(v.game, {}, v.queries.nodes).values()].find(
      (n) => n.inspect.lymphNode?.lane === lane,
    );
    expect(node?.inspect.lymphNode).toMatchObject({
      hp: 2,
      max: 2,
      held: 2,
      ate: false,
      closed: true,
    });

    const ap = v.game['ap'];
    const out = await s.sendAction(offers[0]?.params as never);
    expect(out, 'THE ENGINE REFUSED THE OFFER').toMatchObject({ ok: true });
    const after = s.getView();
    expect(after.game['ap'], 'IT COST AN ACTION POINT').toBe(ap);
    expect(after.queries.nodes?.[lane]?.eatable.length, 'NOTHING WAS LEFT TO EAT').toBe(1);
    expect(after.queries.nodes?.[lane]?.closed, 'A NODE WITH ROOM IS SAID TO BE CLOSED').toBe(
      false,
    );
    expect(
      bodyOffers(after).board.some((o) => o.action === 'nodeengulf'),
      'IT WAS OFFERED TWICE IN A TURN',
    ).toBe(false);
    s.dispose();
  });

  it('every node is a place on the board, even an empty one', () => {
    const v = session(game(true)).getView();
    const lanes = [...buildNodeModel(v.game, {}, v.queries.nodes).values()]
      .map((n) => n.inspect.lymphNode?.lane)
      .filter((x) => x !== undefined)
      .sort();
    expect(lanes).toEqual(['bite', 'contact', 'gut', 'nose', 'wound']);
  });

  it('a hidden virus in a node is not offered: the engine says what can be eaten', () => {
    const g = game(true);
    add(g, 'HIV');
    const v = session(g).getView();
    expect(bodyOffers(v).board.some((o) => o.action === 'nodeengulf')).toBe(false);
    const row = actionRows(v).find((r) => r.action === 'nodeengulf');
    expect(row?.available).toBe(false);
  });

  it("today's game has no node, no query and no row", () => {
    const g = game(false);
    add(g, 'Plague');
    const v = session(g).getView();
    expect(v.queries.nodes, 'A GAME WITHOUT THE NODES HAS THEIR QUERIES').toBeUndefined();
    expect('nodes' in v.queries).toBe(false);
    expect(
      actionRows(v).some((r) => r.action === 'nodeengulf'),
      'A GAME WITHOUT THE NODES OFFERS THE NODE’S SWALLOW',
    ).toBe(false);
    expect(
      [...buildNodeModel(v.game).values()].some((n) => n.inspect.lymphNode !== undefined),
    ).toBe(false);
  });
});
