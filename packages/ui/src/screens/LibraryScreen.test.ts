/**
 * THE DISEASE LIBRARY SAYS THE GAME IS NOT MEDICAL ADVICE, BEFORE ANY CARD (ruled 4 December 2026).
 * Every card in it says how its disease is prevented and treated, and a child may read that as what
 * to do. The notice stands above the list, so it is read before a card is opened, and it is the
 * same sentence About shows. Control: pnpm ci:selftest library-says-not-medical-advice.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { BEAT_BY_TYPE } from '@immunity-wars/content';

import { setLocale, t } from '../i18n';
import { beatText } from '../names';
import { LibraryScreen } from './LibraryScreen';

const index = (): string =>
  renderToStaticMarkup(
    createElement(LibraryScreen, {
      view: { kind: 'index' },
      onView: () => undefined,
      onHelp: () => undefined,
    }),
  );

describe('the disease library and the medical notice', () => {
  it('says the game is not medical advice', () => {
    expect(index(), 'THE LIBRARY DOES NOT SAY THE GAME IS NOT MEDICAL ADVICE').toContain(
      t('medical.body'),
    );
  });

  it('says it above the list, before any card can be opened', () => {
    const html = index();
    const notice = html.indexOf('data-library-medical');
    const filter = html.indexOf('type="search"');
    expect(notice, 'the notice is on the page').toBeGreaterThan(-1);
    expect(filter, 'the list has its filter').toBeGreaterThan(-1);
    expect(notice, 'THE NOTICE STANDS BELOW THE LIST').toBeLessThan(filter);
  });
});

/**
 * HOW A KIND IS BEATEN IS SAID IN THE CHOSEN LANGUAGE (found 4 December 2026). Under each kind's
 * name the library says how it is beaten. It read that from the content pack's table itself, which
 * is English, so the Hindi edition's library had an English sentence under every Hindi heading; the
 * pathogen card reads the same table through the names, where the Hindi is.
 * Control: pnpm ci:selftest library-says-how-a-kind-is-beaten-in-the-language.
 */
describe('the disease library in Hindi', () => {
  it('says how each kind is beaten in Hindi, not in English', () => {
    const english = String((BEAT_BY_TYPE as Record<string, string | undefined>)['virus'] ?? '');
    expect(english.length, 'the pack says how a virus is beaten').toBeGreaterThan(10);
    setLocale('hi');
    try {
      const html = index();
      expect(beatText('virus'), 'the Hindi names say how a virus is beaten').not.toBe(english);
      expect(html, 'THE LIBRARY SAYS HOW A KIND IS BEATEN IN ENGLISH').not.toContain(english);
      expect(html).toContain(beatText('virus'));
    } finally {
      setLocale('en');
    }
  });
});

describe('derived toxins in the disease library', () => {
  it('renders each derived toxin with its own toxin piece, never the unknown placeholder', () => {
    const html = index();
    for (const name of ['Anthrax toxin', 'Cholera toxin', 'Diphtheria toxin']) {
      const marker = `data-library-row="${name}"`;
      const at = html.indexOf(marker);
      expect(at, `${name} row is present`).toBeGreaterThan(-1);
      const end = html.indexOf('</button>', at);
      const slice = html.slice(at, end > at ? end : at + 2000);
      expect(slice, `${name} must use toxin-TOX art`).toContain('toxin-TOX');
      expect(slice, `${name} must not fall back to unknown`).not.toContain('unknown@');
    }
  });
});

describe('diseases beyond today’s standard game', () => {
  it('marks DECK_MORE diseases as not in today’s game and shows scope and class filters', () => {
    const html = index();
    expect(html).toContain('data-library-scope=""');
    expect(html).toContain('data-library-classes=""');
    expect(html).toContain('data-library-extra="1"');
    expect(html).toContain(t('library.notDealt'));
    expect(html).toContain('data-library-row="MERS"');
    expect(html).not.toContain('data-library-row="Influenza" data-library-extra="1"');
    expect(html, 'CORE DISEASE MARKED AS EXTRA').not.toMatch(
      /data-library-row="Influenza"[^>]*data-library-extra="1"/,
    );
    expect(html).toContain(`aria-label="${t('library.scope.label')}"`);
    expect(html).toContain(`aria-label="${t('library.class.label')}"`);
  });
});
