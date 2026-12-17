/**
 * HOW TO PLAY (docs/LOOK_PLAN.md section 52): the screen that picks the mode. Shown only when
 * there is more than one mode to choose, so that today, with the standard game alone, New game
 * goes straight to the difficulty as it always has.
 *
 * A mode that plays a locked pack this device has not unlocked is listed, flat, and cannot be pressed.
 *
 * Controls: pnpm ci:selftest mode-screen-waits-for-a-second-mode, mode-screen-locked-cannot-be-pressed.
 */
import { MODES, PACKS, type ModeDef, type PackDef } from '@immunity-wars/content';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { t } from '../i18n';

import { ModeScreen, choosableModes, modeIsOpen, shouldChooseMode } from './ModeScreen';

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

const core = PACKS.find((p) => p.id === 'core');
if (!core) throw new Error('there is no core pack: this test is aimed at nothing');
const gut: PackDef = { ...core, id: 'gut', access: 'locked', needs: ['core'] };
const gutMode: ModeDef = { ...second, id: 'gutTrip', packs: ['core', 'gut'] };
const freeOnly = (p: PackDef): boolean => p.access === 'free';

describe('a locked mode', () => {
  it('is open when every pack it plays is free or unlocked', () => {
    expect(modeIsOpen(standard, freeOnly)).toBe(true);
    expect(modeIsOpen(gutMode, freeOnly, [core, gut])).toBe(false);
    expect(modeIsOpen(gutMode, () => true, [core, gut])).toBe(true);
  });

  it('stays shut when it plays a pack the content does not have', () => {
    expect(modeIsOpen(gutMode, () => true, [core])).toBe(false);
  });

  it('is listed flat, says it is locked, and cannot be pressed', () => {
    const html = renderToStaticMarkup(
      createElement(ModeScreen, {
        players: 'alone',
        modes: [standard, gutMode],
        isOpen: (m: ModeDef) => modeIsOpen(m, freeOnly, [core, gut]),
        onChoose: () => undefined,
      }),
    );
    const row = /<button[^>]*data-mode="gutTrip"[^>]*>/u.exec(html)?.[0] ?? '';
    expect(row, 'A LOCKED MODE CAN BE PRESSED').toContain('disabled');
    expect(row).toContain('data-locked="true"');
    expect(html).toContain(t('mode.locked'));
    const open = /<button[^>]*data-mode="standard"[^>]*>/u.exec(html)?.[0] ?? '';
    expect(open).not.toContain('disabled');
  });
});
