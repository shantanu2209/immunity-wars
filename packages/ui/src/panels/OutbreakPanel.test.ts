/**
 * THE OUTBREAK PANEL (queue Q50, docs/LOOK_PLAN.md section 88): before the germ is named it offers a
 * guess for each suspect not yet ruled out, and the lab; a suspect ruled out is struck through and
 * cannot be guessed again; once named it says what it is and offers no guess.
 * Control: pnpm ci:selftest outbreak-panel-strikes-a-ruled-out-suspect.
 */
import type { OutbreakView } from '@immunity-wars/session';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { OutbreakPanel } from './OutbreakPanel';

const VIEW: OutbreakView = {
  suspects: ['nipah', 'je', 'herpes', 'malaria'],
  ruledOut: ['je'],
  named: false,
  namedTurn: null,
  namedHow: null,
  dz: null,
  nameBy: 5,
  cost: { guess: 1, lab: 2, protect: 2, trace: 3 },
  traceAfter: 2,
  guessedTurn: null,
  labTurn: null,
  protected: false,
  traceStop: null,
  prevented: 0,
};

const panel = (o: OutbreakView): string =>
  renderToStaticMarkup(
    createElement(OutbreakPanel, { outbreak: o, turn: 2, onAct: () => undefined }),
  );

describe('the outbreak panel', () => {
  it('offers a guess for each suspect left, strikes the one ruled out, and offers the lab', () => {
    const html = panel(VIEW);
    for (const s of ['nipah', 'herpes', 'malaria'])
      expect(html, `NO GUESS OFFERED FOR ${s}`).toContain(`data-outbreak-act="guess:${s}"`);
    expect(html, 'A SUSPECT RULED OUT CAN STILL BE GUESSED').not.toContain(
      'data-outbreak-act="guess:je"',
    );
    expect(html).toContain('data-outbreak-ruled-out="je"');
    expect(html).toContain('data-outbreak-act="lab"');
    expect(html, 'THE PANEL SAYS IT IS NAMED BEFORE IT IS').not.toContain('data-outbreak-named');
  });

  it('once named, says what it is and offers no guess', () => {
    const html = panel({ ...VIEW, named: true, namedTurn: 3, namedHow: 'guess', dz: 'Nipah' });
    expect(html).toContain('data-outbreak-named');
    expect(html).toContain('Nipah');
    expect(html, 'A GUESS IS OFFERED AFTER IT IS NAMED').not.toContain('data-outbreak-act="guess:');
  });
});
