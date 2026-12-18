/**
 * Queue Q31 (docs/LOOK_PLAN.md section 65): a weakened body's log line names a condition and says
 * what it does, both from the content's table. In another language both are the locale's own,
 * found whole by the English the engine wrote.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { CONDITIONS, NAMES_I18N_HI } from '@immunity-wars/content';

import { engineLogText } from './engineText';
import { setLocale } from './i18n';

afterEach(() => {
  setLocale('en');
});

describe('a weakened body is said in the language the game is shown in', () => {
  it('every condition’s name and what it does, in Hindi', () => {
    setLocale('hi');
    for (const [k, c] of Object.entries(CONDITIONS.list)) {
      const line = engineLogText(`A weakened body: <b>${c.name}</b>. ${c.tell}`);
      expect(line.matched, k).toBe(true);
      expect(line.text, `${k}: THE CONDITION'S NAME IS IN ENGLISH`).toContain(
        NAMES_I18N_HI[`condition.${k}.name`],
      );
      expect(line.text, `${k}: WHAT IT DOES IS IN ENGLISH`).toContain(
        NAMES_I18N_HI[`condition.${k}.tell`],
      );
      expect(line.text, k).not.toContain(c.tell);
    }
  });
});
