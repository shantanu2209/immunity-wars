/**
 * SETTINGS: THE GUIDED GAME'S ROW, AND THE SOUND ROW.
 *
 * The guided game can be played again from here (stage L6, ruled 2 October 2026). It took the
 * place of a row that offered to show the first-game guidance again, which was taken off the
 * screen when that guidance was switched off (docs/FINDINGS.md #111) and left with it.
 *
 * The row must say that it cannot be started from inside a game: a button that does nothing and
 * says nothing is a dead end. It opens the lesson's chapters (16 October 2026), and that screen says
 * what finishing the lesson does to a saved game (`ChaptersScreen.test.ts`).
 * Control: pnpm ci:selftest settings-guide-row-says-what-it-costs.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { t } from '../i18n';

import { SettingsScreen } from './SettingsScreen';

const settings = (block: 'inPlay' | null = null, usage: 'off' | 'on' = 'off'): string =>
  renderToStaticMarkup(
    createElement(SettingsScreen, {
      textSize: '100',
      textSizes: ['100', '150', '200'],
      language: 'en',
      languages: ['en'],
      sound: 'on',
      sounds: ['on', 'off'],
      vibration: 'on',
      vibrations: ['on', 'off'],
      usage,
      usages: ['off', 'on'],
      onChoose: () => undefined,
      deleteSaveBlock: null,
      onDeleteSave: () => undefined,
      guide: { block, onOpen: () => undefined },
    }),
  );
/** A row of the screen, as markup: from its hook to the next row's. */
const row = (html: string, key: string): string => {
  const from = html.indexOf(`data-settings-row="${key}"`);
  if (from < 0) return '';
  const to = html.indexOf('data-settings-row="', from + 20);
  return html.slice(from, to < 0 ? undefined : to);
};

describe('the Settings screen’s guided game row', () => {
  it('is there, beside the rest of the screen', () => {
    const html = settings();
    expect(row(html, 'guide')).toContain(t('settings.guide'));
    expect(html).toContain('data-settings-row="deleteSave"');
    expect(html).toContain('data-settings-row="textSize"');
  });

  it('from inside a game it says why it cannot be started, and from the title it does not', () => {
    expect(
      row(settings('inPlay'), 'guide'),
      'THE GUIDED GAME’S ROW DOES NOT SAY WHY IT IS UNAVAILABLE',
    ).toContain(t('settings.guideInPlay'));
    expect(row(settings(null), 'guide')).not.toContain(t('settings.guideInPlay'));
  });
});

describe('the Settings screen’s sound and vibration rows', () => {
  it('offers separate sound and vibration switches, each showing which is in force', () => {
    const html = settings();
    const s = row(html, 'sound');
    const v = row(html, 'vibration');
    expect(s).toContain('data-settings-row="sound"');
    expect(v).toContain('data-settings-row="vibration"');
    expect(/<button[^>]*data-settings-option="on"[^>]*>/.exec(s)?.[0] ?? '').toContain(
      'aria-pressed="true"',
    );
    expect(/<button[^>]*data-settings-option="off"[^>]*>/.exec(s)?.[0] ?? '').toContain(
      'aria-pressed="false"',
    );
    expect(/<button[^>]*data-settings-option="on"[^>]*>/.exec(v)?.[0] ?? '').toContain(
      'aria-pressed="true"',
    );
  });
});

/**
 * THE COUNTS OF PLAY (docs/LOOK_PLAN.md §43): the switch behind the one question the game asks. It
 * is off until the player says yes. What a press on On does is the shell's, and is held on the
 * built app by `pnpm usage:walk`: it asks the question, and turns nothing on by itself.
 */
describe('the Settings screen’s counts row', () => {
  const pressed = (html: string, option: string): string =>
    new RegExp(`<button[^>]*data-settings-option="${option}"[^>]*>`).exec(html)?.[0] ?? '';

  it('is off until the player has said yes', () => {
    const usage = row(settings(null, 'off'), 'usage');
    expect(usage).toContain(t('settings.usage'));
    expect(pressed(usage, 'off')).toContain('aria-pressed="true"');
    expect(pressed(usage, 'on')).toContain('aria-pressed="false"');
  });

  it('shows on once the player has said yes', () => {
    const usage = row(settings(null, 'on'), 'usage');
    expect(pressed(usage, 'on')).toContain('aria-pressed="true"');
    expect(pressed(usage, 'off')).toContain('aria-pressed="false"');
  });
});
