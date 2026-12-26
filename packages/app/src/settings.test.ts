/**
 * The preference store's controls, BOTH WAYS (CLAUDE.md's rule, and the P2.6 kickoff ruling
 * that took the passes-halves): a valid value must be read back exactly (passes), and every
 * shape of malformed value must fall back to the defaults (fires) — including a value that is
 * valid JSON of the right keys with a size the schema does not list, which is the one a
 * hand-edited or downgraded store would produce.
 */
import { LOCALE_INFO } from '@immunity-wars/content';
import { describe, expect, it } from 'vitest';

import {
  applyLanguage,
  applySound,
  applyVibration,
  LOCALES,
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  applyTextSize,
  readSettings,
  writeSettings,
  type KeyValueStore,
  type RootLike,
  type Settings,
} from './settings.js';

describe('applyTextSize', () => {
  const root = (fontSize = ''): RootLike => ({ style: { fontSize }, dataset: {} });

  it('PASSES: a size writes the root as a percentage and records what it applied', () => {
    const r = root();
    applyTextSize('200', r);
    expect(r.style.fontSize).toBe('200%');
    expect(r.dataset.textSize).toBe('200');
  });

  it('back to Standard clears a size it set itself', () => {
    const r = root();
    applyTextSize('150', r);
    applyTextSize('100', r);
    expect(r.style.fontSize).toBe('');
    expect(r.dataset.textSize).toBe('100');
  });

  it('FIRES-SHAPE GUARD: Standard leaves alone a root size it did not set (the audit sets one to model the browser preference)', () => {
    const r = root('200%');
    applyTextSize('100', r);
    expect(r.style.fontSize).toBe('200%');
  });

  it('a missing root is a no-op, never a throw', () => {
    expect(() => applyTextSize('200', null)).not.toThrow();
  });
});

function memoryStore(
  initial: Record<string, string> = {},
): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? (data[k] ?? null) : null),
    setItem: (k, v) => {
      data[k] = v;
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}

describe('readSettings / writeSettings', () => {
  it('PASSES: a valid stored value round-trips exactly', () => {
    const store = memoryStore();
    const s: Settings = { v: 1, textSize: '150', language: 'en', sound: 'off', vibration: 'off' };
    expect(writeSettings(store, s)).toBe(true);
    expect(readSettings(store)).toEqual(s);
    expect(readSettings(store)).not.toBe(DEFAULT_SETTINGS);
  });

  it('the defaults are what an empty store reads', () => {
    expect(readSettings(memoryStore())).toEqual(DEFAULT_SETTINGS);
    expect(readSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(readSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  });

  it.each([
    ['not JSON', 'oops{'],
    ['JSON of the wrong type', '"150"'],
    ['an array', '[1]'],
    ['the right keys, an unlisted size', JSON.stringify({ v: 1, textSize: '175', language: 'en' })],
    [
      'the right keys, an unknown locale',
      JSON.stringify({ v: 1, textSize: '100', language: 'xx' }),
    ],
    ['another version', JSON.stringify({ v: 2, textSize: '100', language: 'en' })],
    ['a missing key', JSON.stringify({ v: 1, textSize: '100' })],
  ])('FIRES: %s falls back to the defaults', (_name, raw) => {
    const store = memoryStore({ [SETTINGS_KEY]: raw });
    expect(readSettings(store)).toEqual(DEFAULT_SETTINGS);
  });

  it('a store that throws on read or write is the defaults, and the write reports failure', () => {
    const throwing: KeyValueStore = {
      getItem: () => {
        throw new Error('private mode');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(readSettings(throwing)).toEqual(DEFAULT_SETTINGS);
    expect(writeSettings(throwing, DEFAULT_SETTINGS)).toBe(false);
  });

  // SOUND WAS ADDED AT STAGE L5, to a record players already have. A record written before it has
  // no `sound`, and must read as it was, with sound on: not as the defaults, which would put the
  // text size of a player who chose Largest back to Standard on the day the app updated.
  it('a record stored before the sound setting keeps its text size, and has sound on', () => {
    const store = memoryStore({
      [SETTINGS_KEY]: JSON.stringify({ v: 1, textSize: '200', language: 'en' }),
    });
    const read = readSettings(store);
    expect(
      read.textSize,
      'AN OLD RECORD WAS READ AS THE DEFAULTS: a player’s text size was reset by adding a setting',
    ).toBe('200');
    expect(read.sound).toBe('on');
    expect(read.vibration).toBe('on');
  });

  it('a record saved before vibration was split keeps vibration equal to sound', () => {
    const offStore = memoryStore({
      [SETTINGS_KEY]: JSON.stringify({ v: 1, textSize: '125', language: 'en', sound: 'off' }),
    });
    const offRead = readSettings(offStore);
    expect(offRead.textSize).toBe('125');
    expect(offRead.sound).toBe('off');
    expect(offRead.vibration, 'OLD MUTED RECORD TURNED VIBRATION BACK ON').toBe('off');

    const onStore = memoryStore({
      [SETTINGS_KEY]: JSON.stringify({ v: 1, textSize: '150', language: 'en', sound: 'on' }),
    });
    const onRead = readSettings(onStore);
    expect(onRead.sound).toBe('on');
    expect(onRead.vibration).toBe('on');
  });

  it('FIRES: a sound setting that is neither on nor off falls back to the defaults', () => {
    const store = memoryStore({
      [SETTINGS_KEY]: JSON.stringify({ v: 1, textSize: '150', language: 'en', sound: 'loud' }),
    });
    expect(readSettings(store)).toEqual(DEFAULT_SETTINGS);
  });

  it('CONTROL of the control: the same shape the fires-cases use is accepted when valid, so a fallback is not the schema rejecting everything', () => {
    const store = memoryStore({
      [SETTINGS_KEY]: JSON.stringify({ v: 1, textSize: '200', language: 'en' }),
    });
    expect(readSettings(store).textSize).toBe('200');
  });
});

describe('applySound', () => {
  it('off mutes sound; on lifts it', () => {
    const audio = { muted: false, buzzMuted: false };
    applySound('off', audio);
    expect(audio.muted).toBe(true);
    expect(audio.buzzMuted).toBe(false);
    applySound('on', audio);
    expect(audio.muted).toBe(false);
  });
});

describe('applyVibration', () => {
  it('off mutes vibration independently; on lifts it', () => {
    const audio = { muted: false, buzzMuted: false };
    applyVibration('off', audio);
    expect(audio.buzzMuted).toBe(true);
    expect(audio.muted).toBe(false);
    applyVibration('on', audio);
    expect(audio.buzzMuted).toBe(false);
  });
});

describe('the languages offered', () => {
  it('are English and every language the content pack carries, in its order', () => {
    expect([...LOCALES]).toEqual(['en', ...LOCALE_INFO.map((l) => l.code)]);
  });

  it('Urdu and Arabic turn the page right to left, and a left-to-right one turns it back', () => {
    const root = { style: { fontSize: '' }, dataset: {}, lang: '', dir: '' };
    applyLanguage('ur', root);
    expect(root.dir).toBe('rtl');
    applyLanguage('ar', root);
    expect(root.dir).toBe('rtl');
    applyLanguage('ta', root);
    expect([root.lang, root.dir]).toEqual(['ta', 'ltr']);
  });
});
