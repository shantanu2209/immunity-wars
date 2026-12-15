/**
 * THE LANGUAGES BEYOND ENGLISH AND HINDI (15 December 2026). Each is four files in `i18n/<code>/`,
 * keyed as the English: the screens (`ui`), the engine's sentences (`engine`), the names the content
 * pack holds as data (`names`, plus three `place.*` templates for the places the engine composes),
 * and the library's text (`library`). They are AI translations (Claude), not yet read by a native
 * speaker; each file's `$meta.note` says so. `i18n-locales.test.ts` holds every one to the English.
 *
 * WHY LOADED ON DEMAND. Hindi is imported with the pack; these eighteen are not. A dynamic import
 * makes each its own chunk, fetched only when a player chooses it, so a player in English carries
 * none of them. The app's worker still stores every chunk, so a language chosen offline is there.
 */
import { buildUiCatalogue } from './load.js';

export interface LocaleInfo {
  /** The BCP 47 code, as the page's `lang` takes it. */
  code: string;
  /** The language's name in its own script, as the picker shows it in every language. */
  native: string;
  english: string;
  /** Urdu and Arabic are written right to left. */
  dir: 'ltr' | 'rtl';
}

/** Every language the game offers after English, in the order the picker lists them. */
export const LOCALE_INFO: readonly LocaleInfo[] = [
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', dir: 'ltr' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali', dir: 'ltr' },
  { code: 'mr', native: 'मराठी', english: 'Marathi', dir: 'ltr' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', dir: 'ltr' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil', dir: 'ltr' },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati', dir: 'ltr' },
  { code: 'ur', native: 'اردو', english: 'Urdu', dir: 'rtl' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada', dir: 'ltr' },
  { code: 'or', native: 'ଓଡ଼ିଆ', english: 'Odia', dir: 'ltr' },
  { code: 'ml', native: 'മലയാളം', english: 'Malayalam', dir: 'ltr' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', english: 'Punjabi', dir: 'ltr' },
  { code: 'es', native: 'Español', english: 'Spanish', dir: 'ltr' },
  { code: 'fr', native: 'Français', english: 'French', dir: 'ltr' },
  { code: 'pt', native: 'Português', english: 'Portuguese', dir: 'ltr' },
  { code: 'ar', native: 'العربية', english: 'Arabic', dir: 'rtl' },
  { code: 'sw', native: 'Kiswahili', english: 'Swahili', dir: 'ltr' },
  { code: 'zh', native: '中文', english: 'Chinese', dir: 'ltr' },
  { code: 'ja', native: '日本語', english: 'Japanese', dir: 'ltr' },
  { code: 'ko', native: '한국어', english: 'Korean', dir: 'ltr' },
];

/** The codes loaded on demand: every one in LOCALE_INFO but Hindi. */
export const LAZY_LOCALES: readonly string[] = [
  'bn',
  'mr',
  'te',
  'ta',
  'gu',
  'ur',
  'kn',
  'or',
  'ml',
  'pa',
  'es',
  'fr',
  'pt',
  'ar',
  'sw',
  'zh',
  'ja',
  'ko',
];

export interface LoadedLocale {
  ui: Record<string, string>;
  engine: Record<string, string>;
  names: Record<string, string>;
  library: Record<string, string>;
}

type Json = { default: unknown };

function build([ui, engine, names, library]: [Json, Json, Json, Json]): LoadedLocale {
  return {
    ui: buildUiCatalogue(ui.default as Record<string, unknown>),
    engine: buildUiCatalogue(engine.default as Record<string, unknown>),
    names: buildUiCatalogue(names.default as Record<string, unknown>),
    library: buildUiCatalogue(library.default as Record<string, unknown>),
  };
}

/** A language's four catalogues, or null for a code that is not one of LAZY_LOCALES. */
export function loadLocale(code: string): Promise<LoadedLocale> | null {
  switch (code) {
    case 'bn':
      return Promise.all([
        import('./i18n/bn/ui.json'),
        import('./i18n/bn/engine.json'),
        import('./i18n/bn/names.json'),
        import('./i18n/bn/library.json'),
      ]).then(build);
    case 'mr':
      return Promise.all([
        import('./i18n/mr/ui.json'),
        import('./i18n/mr/engine.json'),
        import('./i18n/mr/names.json'),
        import('./i18n/mr/library.json'),
      ]).then(build);
    case 'te':
      return Promise.all([
        import('./i18n/te/ui.json'),
        import('./i18n/te/engine.json'),
        import('./i18n/te/names.json'),
        import('./i18n/te/library.json'),
      ]).then(build);
    case 'ta':
      return Promise.all([
        import('./i18n/ta/ui.json'),
        import('./i18n/ta/engine.json'),
        import('./i18n/ta/names.json'),
        import('./i18n/ta/library.json'),
      ]).then(build);
    case 'gu':
      return Promise.all([
        import('./i18n/gu/ui.json'),
        import('./i18n/gu/engine.json'),
        import('./i18n/gu/names.json'),
        import('./i18n/gu/library.json'),
      ]).then(build);
    case 'ur':
      return Promise.all([
        import('./i18n/ur/ui.json'),
        import('./i18n/ur/engine.json'),
        import('./i18n/ur/names.json'),
        import('./i18n/ur/library.json'),
      ]).then(build);
    case 'kn':
      return Promise.all([
        import('./i18n/kn/ui.json'),
        import('./i18n/kn/engine.json'),
        import('./i18n/kn/names.json'),
        import('./i18n/kn/library.json'),
      ]).then(build);
    case 'or':
      return Promise.all([
        import('./i18n/or/ui.json'),
        import('./i18n/or/engine.json'),
        import('./i18n/or/names.json'),
        import('./i18n/or/library.json'),
      ]).then(build);
    case 'ml':
      return Promise.all([
        import('./i18n/ml/ui.json'),
        import('./i18n/ml/engine.json'),
        import('./i18n/ml/names.json'),
        import('./i18n/ml/library.json'),
      ]).then(build);
    case 'pa':
      return Promise.all([
        import('./i18n/pa/ui.json'),
        import('./i18n/pa/engine.json'),
        import('./i18n/pa/names.json'),
        import('./i18n/pa/library.json'),
      ]).then(build);
    case 'es':
      return Promise.all([
        import('./i18n/es/ui.json'),
        import('./i18n/es/engine.json'),
        import('./i18n/es/names.json'),
        import('./i18n/es/library.json'),
      ]).then(build);
    case 'fr':
      return Promise.all([
        import('./i18n/fr/ui.json'),
        import('./i18n/fr/engine.json'),
        import('./i18n/fr/names.json'),
        import('./i18n/fr/library.json'),
      ]).then(build);
    case 'pt':
      return Promise.all([
        import('./i18n/pt/ui.json'),
        import('./i18n/pt/engine.json'),
        import('./i18n/pt/names.json'),
        import('./i18n/pt/library.json'),
      ]).then(build);
    case 'ar':
      return Promise.all([
        import('./i18n/ar/ui.json'),
        import('./i18n/ar/engine.json'),
        import('./i18n/ar/names.json'),
        import('./i18n/ar/library.json'),
      ]).then(build);
    case 'sw':
      return Promise.all([
        import('./i18n/sw/ui.json'),
        import('./i18n/sw/engine.json'),
        import('./i18n/sw/names.json'),
        import('./i18n/sw/library.json'),
      ]).then(build);
    case 'zh':
      return Promise.all([
        import('./i18n/zh/ui.json'),
        import('./i18n/zh/engine.json'),
        import('./i18n/zh/names.json'),
        import('./i18n/zh/library.json'),
      ]).then(build);
    case 'ja':
      return Promise.all([
        import('./i18n/ja/ui.json'),
        import('./i18n/ja/engine.json'),
        import('./i18n/ja/names.json'),
        import('./i18n/ja/library.json'),
      ]).then(build);
    case 'ko':
      return Promise.all([
        import('./i18n/ko/ui.json'),
        import('./i18n/ko/engine.json'),
        import('./i18n/ko/names.json'),
        import('./i18n/ko/library.json'),
      ]).then(build);
    default:
      return null;
  }
}
