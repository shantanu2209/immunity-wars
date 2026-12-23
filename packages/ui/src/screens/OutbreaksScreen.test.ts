/**
 * THE REAL OUTBREAKS, AND WHAT A GAME OF ONE SAYS AT ITS END (queue Q48; docs/LOOK_PLAN.md
 * section 86). The pick screen lists each outbreak with its stars; the result of one says the
 * stars won, what really happened, what the game simplifies and where the figures come from.
 * Control: pnpm ci:selftest outbreak-result-gives-its-sources.
 */
import { SCENARIOS } from '@immunity-wars/content';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { t } from '../i18n';

import { OutbreaksScreen, badgeLabel, starLabel } from './OutbreaksScreen';
import { ResultScreen } from './ResultScreen';

const nipah = SCENARIOS.find((s) => s.id === 'nipahKerala2018');
if (!nipah) throw new Error('no Nipah');

describe('the pick screen', () => {
  it('lists each outbreak by its name, its line, its stars and the badges earned here', () => {
    const html = renderToStaticMarkup(
      createElement(OutbreaksScreen, {
        scenarios: [nipah],
        onPlay: () => undefined,
        badgesEarned: { nipahKerala2018: ['chainCut'] },
      }),
    );
    expect(html).toContain('data-scenario="nipahKerala2018"');
    expect(html).toContain(t('scenario.nipahKerala2018.name'));
    expect(html).toContain(t('outbreaks.stars', { n: nipah.stars.length }));
    expect(html).toContain(t('outbreaks.badges', { got: 1, of: nipah.badges?.length ?? 0 }));
  });

  it('every star and badge has its words (queue Q50)', () => {
    for (const star of nipah.stars) expect(starLabel(star)).not.toContain('\u27EA');
    for (const b of nipah.badges ?? []) {
      expect(badgeLabel(b).name).not.toContain('\u27EA');
      expect(badgeLabel(b).tell).not.toContain('\u27EA');
    }
  });

  it('the pick screen and the title never name the germ before it is named in play (queue Q50)', () => {
    for (const key of ['name', 'line', 'story', 'event2', 'event3', 'event4', 'event5'])
      expect(t(`scenario.nipahKerala2018.${key}`), key).not.toMatch(/nipah/i);
  });

  it('names the organ a star is about', () => {
    expect(starLabel({ kind: 'organNeverHurt', organ: 'brain' })).toContain('Brain');
  });
});

describe('the result of an outbreak', () => {
  const result = (scenario: Parameters<typeof ResultScreen>[0]['scenario']): string =>
    renderToStaticMarkup(
      createElement(ResultScreen, {
        won: true,
        lossOrgan: null,
        stats: { turns: 9, organsDamaged: 1, antibodiesMade: 4 },
        difficulty: 'training',
        onPlayAgain: () => undefined,
        onChangeDifficulty: () => undefined,
        onTitle: () => undefined,
        scenario,
      }),
    );
  const scenario = {
    id: 'nipahKerala2018',
    stars: nipah.stars.map((s, i) => ({
      label: starLabel(s),
      met: i === 0,
      ...(s.group !== undefined ? { group: s.group } : {}),
    })),
    sources: nipah.sources ?? [],
    prevented: 1.4,
    badges: (nipah.badges ?? []).map((b, i) => ({
      id: b.id,
      ...badgeLabel(b),
      now: i === 0,
      before: i === 1,
    })),
  };

  it('puts the stars in their groups, the special star apart (queue Q50)', () => {
    const html = result(scenario);
    for (const g of ['patient', 'town', 'both']) expect(html).toContain(`data-star-group="${g}"`);
    expect(html).toContain(t('outbreaks.group.patient', { got: 1, of: 3 }));
    expect(html).toContain(t('outbreaks.group.both'));
  });

  it('says what the town choices changed, apart from what really happened (queue Q50)', () => {
    const html = result(scenario);
    expect(html).toContain(t('outbreaks.result.prevented', { n: 1 }));
    expect(html.indexOf('data-result-prevented')).toBeLessThan(html.indexOf('data-result-debrief'));
    expect(result({ ...scenario, prevented: 0.2 })).toContain(t('outbreaks.result.preventedNone'));
  });

  it('says which badges are new, kept from before, or not yet earned (queue Q50)', () => {
    const html = result(scenario);
    expect(html).toContain('data-badge-state="new"');
    expect(html).toContain('data-badge-state="kept"');
    expect(html).toContain('data-badge-state="not"');
  });

  it('says the stars won, each in words as well as a mark', () => {
    const html = result(scenario);
    expect(html).toContain('data-result-stars');
    expect(html).toContain(t('outbreaks.result.stars', { got: 1, of: nipah.stars.length }));
    expect(html).toContain(t('outbreaks.result.met'));
    expect(html).toContain(t('outbreaks.result.notMet'));
  });

  it('says what really happened, what the game simplifies, and links its sources', () => {
    const html = result(scenario);
    if (!html.includes('data-result-debrief'))
      throw new Error('THE RESULT OF AN OUTBREAK DOES NOT SAY WHAT HAPPENED');
    expect(html).toContain(t('outbreaks.debrief.simplified'));
    for (const src of scenario.sources) expect(html).toContain(`href="${src.url}"`);
    expect(html).not.toContain('data-result-differences');
  });

  it('says none of it after an ordinary game', () => {
    const html = result(null);
    expect(html).not.toContain('data-result-stars');
    expect(html).not.toContain('data-result-debrief');
  });
});
