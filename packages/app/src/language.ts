/**
 * A LANGUAGE CHOSEN IS LOADED FIRST (15 December 2026). English and Hindi are in the app; the
 * eighteen others are each fetched when chosen (content's `loadLocale`), and registered with the
 * screens' catalogue before the page says anything in them. A load that fails (a first visit with
 * no network, before the worker has stored the chunk) leaves the page in English, and says so by
 * returning false.
 */
import { loadLocale } from '@immunity-wars/content';
import { registerLocale } from '@immunity-wars/ui';

const ready = new Set<string>(['en', 'hi']);

export async function prepareLanguage(code: string): Promise<boolean> {
  if (ready.has(code)) return true;
  const pending = loadLocale(code);
  if (pending === null) return false;
  try {
    registerLocale(code, await pending);
    ready.add(code);
    return true;
  } catch {
    return false;
  }
}
