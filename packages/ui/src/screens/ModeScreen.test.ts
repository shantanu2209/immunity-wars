/**
 * HOW TO PLAY (docs/LOOK_PLAN.md section 52): the screen that picks the mode. Shown only when
 * there is more than one mode to choose, so that today, with the standard game alone, New game
 * goes straight to the difficulty as it always has.
 *
 * Control: pnpm ci:selftest mode-screen-waits-for-a-second-mode.
 */
import { MODES, type ModeDef } from '@immunity-wars/content';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { t } from '../i18n';

import { ModeScreen, choosableModes, shouldChooseMode } from './ModeScreen';

const standard = MODES.find((m) => m.id === 'standard');
if (!standard) throw new Error('there is no standard mode: this test is aimed at nothing');
const second: ModeDef = {
  id: 'campaign',
  kind: 'scenario',
  packs: ['core'],
  players: ['alone'],
  choose: true,
};

describe('whether the screen is shown', () => {
  it('is not, while the standard game is the only mode to choose', () => {
    expect(shouldChooseMode('alone'), 'A SCREEN WITH ONE CHOICE IS SHOWN ON EVERY NEW GAME').toBe(
      false,
    );
    expect(shouldChooseMode('together')).toBe(false);
  });

  it('is, once there is a second mode for that way of playing', () => {
    expect(shouldChooseMode('alone', [standard, second])).toBe(true);
    // The second plays alone only: a table together still has one mode.
    expect(shouldChooseMode('together', [standard, second])).toBe(false);
  });

  it('never offers a mode the content does not mark to choose: the lesson has its own door', () => {
    expect(choosableModes('alone').map((m) => m.id)).not.toContain('lesson');
  });
});

describe('the screen', () => {
  it('names each mode with its line, and hooks each by its id', () => {
    const html = renderToStaticMarkup(
      createElement(ModeScreen, {
        players: 'alone',
        modes: [standard],
        onChoose: () => undefined,
      }),
    );
    expect(html).toContain('data-screen="mode"');
    expect(html).toContain('data-mode="standard"');
    expect(html).toContain(t('mode.standard.name'));
    expect(html).toContain(t('mode.heading'));
  });
});
