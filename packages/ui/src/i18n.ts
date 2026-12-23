/**
 * The UI's translation function — the ONLY sanctioned path from a component to player-visible
 * text (PHASE2_BRIEF §5, review item F: the UI must RENDER through the catalogue, not merely
 * be mined for one). The eslint rule `iw/no-hardcoded-jsx-text` rejects hardcoded JSX text in
 * this package, and its negative control (`i18n-check.control.test.ts`) proves the rule fires.
 *
 * A missing key renders as ⟪key⟫ — loudly visible, never silently empty, so a screenshot of
 * any screen shows its own catalogue gaps.
 *
 * PARAMETERS (added for the goal dialog, whose turn numbers vary by difficulty): a catalogue
 * string may contain `{name}` placeholders, filled from `params`. Placeholders live in the
 * STRING, not in JSX composition, because the Hindi edition must be free to reorder them —
 * `"turn {maxTurn} tak"` is a translation decision a juxtaposed `{t('a')} {n}` steals. A
 * placeholder with no matching param stays visible in braces: loud, like a missing key.
 *
 * THE LOCALE (24 November 2026): one for the whole page, set by the app from its Language
 * setting. A key the chosen locale's catalogue lacks falls back to the English, silently: the
 * content package's `i18n-hi.test.ts` requires the Hindi catalogue to be whole, so a fallback
 * here can only be a key the English also lacks, which renders loudly as before.
 */
import {
  ENGINE_I18N_HI,
  LIBRARY_I18N_HI,
  NAMES_I18N_HI,
  UI_I18N_EN,
  UI_I18N_HI,
} from '@immunity-wars/content';

/**
 * MORE LOCALES (15 December 2026): a locale is any code whose catalogues are registered here.
 * Hindi is built in; the others are loaded when chosen (`registerLocale`, called by the app with
 * what content's `loadLocale` read), so a player in English downloads none of them.
 */
export type UiLocale = string;

export interface LocaleCatalogues {
  ui: Record<string, string>;
  engine: Record<string, string>;
  names: Record<string, string>;
  library: Record<string, string>;
}

const REGISTERED: Record<string, LocaleCatalogues | undefined> = {
  hi: { ui: UI_I18N_HI, engine: ENGINE_I18N_HI, names: NAMES_I18N_HI, library: LIBRARY_I18N_HI },
};

let locale: UiLocale = 'en';

/** Makes a locale's catalogues known, so that setLocale may choose it. */
export function registerLocale(code: string, catalogues: LocaleCatalogues): void {
  REGISTERED[code] = catalogues;
}

/** The registered catalogues of a locale; undefined for English and for one not registered. */
export function localeCatalogues(code: string): LocaleCatalogues | undefined {
  return REGISTERED[code];
}

/** The page's locale. Anything not registered is English. */
export function setLocale(next: string): void {
  locale = REGISTERED[next] ? next : 'en';
}

export function currentLocale(): UiLocale {
  return locale;
}

/** Whether the catalogue has a sentence for a key, in the English every locale falls back to. */
export function hasKey(key: string): boolean {
  return (UI_I18N_EN as Record<string, string>)[key] !== undefined;
}

export function t(key: string, params?: Record<string, string | number>): string {
  const s = REGISTERED[locale]?.ui[key] ?? (UI_I18N_EN as Record<string, string>)[key];
  if (s === undefined) return `⟪${key}⟫`;
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}
