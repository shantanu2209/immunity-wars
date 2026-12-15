/**
 * THE AI TUTOR IS IN THE UAT BUILD AND NOWHERE ELSE (docs/LOOK_PLAN.md §49). With no transport, as
 * in the public and the Android builds, the menu and the cards draw nothing of it; with one, the
 * menu offers it and a card offers it about that card. And an answer's first line is its label.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { PauseSheet } from '../panels/PauseSheet';
import { splitAnswer, TutorAskButton, TutorProvider, type TutorTransport } from './Tutor';

const transport: TutorTransport = { ask: () => Promise.resolve('ok') };

const menu = (withTutor: boolean): string =>
  renderToStaticMarkup(
    createElement(TutorProvider, {
      transport: withTutor ? transport : null,
      children: createElement(PauseSheet, {
        onResume: () => undefined,
        onQuit: () => undefined,
        onSettings: () => undefined,
        onHelp: () => undefined,
      }),
    }),
  );

const card = (withTutor: boolean): string =>
  renderToStaticMarkup(
    createElement(TutorProvider, {
      transport: withTutor ? transport : null,
      children: createElement(TutorAskButton, { subject: { name: 'Cholera' } }),
    }),
  );

describe('the AI tutor in the game', () => {
  it('is not drawn without a transport', () => {
    expect(menu(false)).not.toContain('data-pause="tutor"');
    expect(card(false)).toBe('');
  });

  it('is offered by the menu and a card with one', () => {
    expect(menu(true)).toContain('data-pause="tutor"');
    expect(card(true)).toContain('data-tutor-open');
  });

  it('takes the label off an answer', () => {
    expect(splitAnswer('[game]\nA bacterium divides.')).toEqual({
      label: 'game',
      text: 'A bacterium divides.',
      failed: false,
    });
    expect(splitAnswer('[beyond]\nNot yet.\n\n[error]').failed).toBe(true);
    expect(splitAnswer('[gam').text).toBe('');
    expect(splitAnswer('No label here.').label).toBeNull();
  });
});
