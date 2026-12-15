/**
 * THE EIGHTEEN LANGUAGES ARE WHOLE (15 December 2026). Each is held to the English the way Hindi
 * is in `i18n-hi.test.ts`: every key, none added, none empty where the English is not, every
 * placeholder kept, no dash. The names and the library are held to the Hindi edition's keys,
 * which `i18n-hi.test.ts` holds to the tables, plus the three `place.*` templates the names of a
 * lazy locale carry for the places the engine composes.
 *
 * Control: pnpm ci:selftest locale-catalogue-is-whole drops a key from bn/ui.json and requires
 * the failure to name it.
 */
import { describe, expect, it } from 'vitest';

import {
  ENGINE_I18N_EN,
  LAZY_LOCALES,
  LIBRARY_I18N_HI,
  LOCALE_INFO,
  NAMES_I18N_HI,
  UI_I18N_EN,
  loadLocale,
} from './index.js';

const PLACEHOLDER = /\{(\w+)\}/g;
const PLURAL_SUFFIXES = new Set(['pool2', 'made2']);
const DASHES = ['—', '–', ' - '];
const PLACE_KEYS = ['place.itself', 'place.branch', 'place.bloodstream'];

function placeholders(s: string): Set<string> {
  const out = new Set<string>();
  for (const m of s.matchAll(PLACEHOLDER))
    if (!PLURAL_SUFFIXES.has(m[1] ?? '')) out.add(m[1] ?? '');
  return out;
}

function holdWhole(
  name: string,
  en: Record<string, string>,
  tr: Record<string, string>,
  checkPlaceholders: boolean,
): void {
  const missing = Object.keys(en).filter((k) => !(k in tr));
  expect(missing, `${name} IS MISSING: ${missing.join(', ')}`).toEqual([]);
  const extra = Object.keys(tr).filter((k) => !(k in en));
  expect(extra, `${name} HAS A KEY ENGLISH LACKS: ${extra.join(', ')}`).toEqual([]);
  const empty = Object.keys(en).filter((k) => en[k] !== '' && tr[k] === '');
  expect(empty, `${name} IS EMPTY: ${empty.join(', ')}`).toEqual([]);
  if (checkPlaceholders) {
    const lost = Object.keys(en).filter((k) => {
      const want = placeholders(en[k] ?? '');
      const got = placeholders(tr[k] ?? '');
      return want.size !== got.size || [...want].some((p) => !got.has(p));
    });
    expect(lost, `${name} LOST A PLACEHOLDER: ${lost.join(', ')}`).toEqual([]);
  }
  const dashed = Object.keys(tr).filter((k) => DASHES.some((d) => (tr[k] ?? '').includes(d)));
  expect(dashed, `${name} HAS A DASH: ${dashed.join(', ')}`).toEqual([]);
}

describe('every language is whole', () => {
  it('LOCALE_INFO names Hindi and every lazy locale, each once', () => {
    const codes = LOCALE_INFO.map((l) => l.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toEqual(['hi', ...LAZY_LOCALES]);
    for (const l of LOCALE_INFO) expect(l.native.length).toBeGreaterThan(0);
  });

  it('an unknown code loads nothing', () => {
    expect(loadLocale('xx')).toBeNull();
    expect(loadLocale('en')).toBeNull();
  });

  const namesKeys: Record<string, string> = Object.fromEntries(
    [...Object.keys(NAMES_I18N_HI), ...PLACE_KEYS].map((k) => [k, k]),
  );
  const libraryKeys: Record<string, string> = Object.fromEntries(
    Object.keys(LIBRARY_I18N_HI).map((k) => [k, k]),
  );

  for (const code of LAZY_LOCALES) {
    it(`${code}: the screens, the engine, the names and the library`, async () => {
      const loaded = await loadLocale(code);
      expect(loaded).not.toBeNull();
      if (!loaded) return;
      holdWhole(`${code}/ui`, UI_I18N_EN, loaded.ui, true);
      holdWhole(`${code}/engine`, ENGINE_I18N_EN, loaded.engine, true);
      // Names of an event with no forecast are empty in English and may be empty here.
      const namesExpected = Object.fromEntries(
        Object.keys(namesKeys).map((k) => [k, NAMES_I18N_HI[k] === '' ? '' : k]),
      );
      holdWhole(`${code}/names`, namesExpected, loaded.names, false);
      expect(loaded.names['place.itself'], `${code} place.itself`).toContain('{organ}');
      expect(loaded.names['place.branch'], `${code} place.branch`).toContain('{step}');
      holdWhole(`${code}/library`, libraryKeys, loaded.library, false);
    });
  }
});
