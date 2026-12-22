/**
 * THE FULL-BODY BOARD (docs/LOOK_PLAN.md §83, layout B, ruled 22 December 2026): a game whose body
 * has an organ today's board does not draw is drawn on the full board, with its own picture and
 * sixteen coins; one with today's seven is drawn exactly as before. The ways in stand on the left
 * and the organs on the right, each evenly spaced and in the body's order from top to bottom.
 */
import { FULL_GEOMETRY } from '@immunity-wars/content';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ClayBoard } from './ClayBoard';
import { layoutOf } from './geometry';

const ORDER = [
  'brain',
  'eyes',
  'ears',
  'mouth',
  'throat',
  'lungs',
  'heart',
  'liver',
  'spleen',
  'gut',
  'kidneys',
  'tract',
  'marrow',
  'bones',
  'muscles',
  'skin',
];
const LANES = ['nose', 'gut', 'contact', 'blood', 'wound', 'bite'] as const;
const organs = (keys: string[]): Record<string, { hp: number; max: number }> =>
  Object.fromEntries(keys.map((k) => [k, { hp: 2, max: 3 }]));
const base = { turn: 1, cells: {}, residents: {}, invaders: [] };

describe('the full-body board', () => {
  it("today's seven organs are today's board; one more is the full board", () => {
    const seven = ['heart', 'lungs', 'liver', 'brain', 'spleen', 'kidneys', 'marrow'];
    expect(layoutOf({ organs: organs(seven) })).toBe('standard');
    expect(
      layoutOf({ organs: organs([...seven, 'skin']) }),
      'A FULL BODY IS DRAWN ON TODAY’S BOARD',
    ).toBe('full');
    expect(layoutOf(null)).toBe('standard');
  });

  it('draws its own picture and all sixteen organs', () => {
    const html = renderToStaticMarkup(
      createElement(ClayBoard, { view: { ...base, organs: organs(ORDER) } as never }),
    );
    expect(html, 'A FULL BODY IS DRAWN ON TODAY’S BOARD').toContain(
      '/art/clay/table/board-full@3x.webp',
    );
    expect(html).not.toContain('/art/clay/table/board@3x.webp');
    expect(html.split('data-organ-icon=').length - 1).toBe(16);
    expect(html.split('data-entry=').length - 1).toBe(6);
  });

  it('ways in on the left and organs on the right, each top to bottom as in the body', () => {
    const hub = { x: 330, y: 330 };
    const ys = ORDER.map((o) => FULL_GEOMETRY.CHIP_POS[o]);
    for (const p of ys) expect(p && p.x).toBeGreaterThan(hub.x);
    for (let i = 1; i < ys.length; i++) expect(ys[i]!.y).toBeGreaterThan(ys[i - 1]!.y);
    const ins = LANES.map((l) => FULL_GEOMETRY.ENTRY[l]);
    for (const p of ins) expect(p && p.x).toBeLessThan(hub.x);
    for (let i = 1; i < ins.length; i++) expect(ins[i]!.y).toBeGreaterThan(ins[i - 1]!.y);
  });
});
