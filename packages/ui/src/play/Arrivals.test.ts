/**
 * A NEW CARD IS IN THE GAME'S OWN FACE (found 4 December 2026, docs/FINDINGS.md #135).
 *
 * The card's style set the kit's family and then `font: inherit`, which sets the family back to
 * whatever the card stands in. The play area names none, so the card's words were drawn in the
 * phone's default face: Roboto on Android, a serif on a PC. The store's new pictures showed it;
 * nothing had held it. Here the card's own style must name the kit's family last, on a card that is
 * a button and on one that is not (a pathogen new to the body).
 * Control: pnpm ci:selftest new-card-in-the-games-face.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { TYPE } from '../kit/tokens';
import { ArrivalsGrid } from './Arrivals';

/** The family a style attribute leaves in force: its last `font` or `font-family`, read as CSS does. */
function familyInForce(style: string): string {
  let family = '';
  for (const decl of style.split(';')) {
    const at = decl.indexOf(':');
    if (at < 0) continue;
    const prop = decl.slice(0, at).trim();
    const value = decl.slice(at + 1).trim();
    if (prop === 'font-family') family = value;
    else if (prop === 'font') family = value === 'inherit' ? 'inherit' : value;
  }
  return family;
}

function cardStyle(novel: boolean): string {
  const html = renderToStaticMarkup(
    createElement(ArrivalsGrid, {
      arrivals: [{ disease: 'Cholera', type: 'bacteria', lane: null, remembered: false, novel }],
      onCard: () => undefined,
    }),
  );
  const m = /<(?:button|div)[^>]*data-arrival="Cholera"[^>]*style="([^"]*)"/.exec(html);
  expect(m, 'the card was drawn').not.toBeNull();
  return (m?.[1] ?? '').replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
}

describe("a new card's face", () => {
  for (const novel of [false, true]) {
    it(
      novel ? "is the kit's on a card new to the body" : "is the kit's on a card that is a button",
      () => {
        const family = familyInForce(cardStyle(novel));
        expect(
          family,
          "A NEW CARD IS NOT IN THE GAME'S FACE: its words are in the browser's own",
        ).toBe(TYPE.family);
      },
    );
  }
});
