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

import { OutbreaksScreen, starLabel } from './OutbreaksScreen';
import { ResultScreen } from './ResultScreen';

const nipah = SCENARIOS.find((s) => s.id === 'nipahKerala2018');
if (!nipah) throw new Error('no Nipah');

describe('the pick screen', () => {
  it('lists each outbreak by its name, its line and its stars', () => {
    const html = renderToStaticMarkup(
      createElement(OutbreaksScreen, { scenarios: [nipah], onPlay: () => undefined }),
    );
    expect(html).toContain('data-scenario="nipahKerala2018"');
    expect(html).toContain(t('scenario.nipahKerala2018.name'));
    for (const star of nipah.stars) expect(html).toContain(starLabel(star));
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
    stars: nipah.stars.map((s, i) => ({ label: starLabel(s), met: i === 0 })),
    sources: nipah.sources ?? [],
  };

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
