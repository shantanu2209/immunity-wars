/**
 * REAL OUTBREAKS (docs/LOOK_PLAN.md section 86): the scenarios offered, one button each. Each is one
 * real kind of person's body in an outbreak that happened (ruled 18 December 2026): what arrives,
 * and when, follows what happened, and the result says what really happened and where the figures
 * come from. On UAT only, for now.
 *
 * Dumb by design: the shell says which scenarios are offered and starts the one pressed.
 */
import type { CSSProperties, ReactElement } from 'react';
import { ORGANS, type ScenarioDef, type ScenarioStar } from '@immunity-wars/content';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { TYPE } from '../kit/tokens';
import { localName } from '../names';

import { LEAD, PAGE, STACK, TITLE } from './chrome';

const ROW: CSSProperties = {
  ...STACK,
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: 2,
  textAlign: 'left',
  padding: '0.55em 0.9em',
};

/** What one star asks, in the player's language. */
export function starLabel(star: ScenarioStar): string {
  switch (star.kind) {
    case 'won':
      return t('outbreaks.star.won');
    case 'wonBy':
      return t('outbreaks.star.wonBy', { turn: star.turn });
    case 'organsWhole':
      return t('outbreaks.star.organsWhole', { atLeast: star.atLeast });
    case 'organNeverHurt': {
      const english = (ORGANS as Record<string, { name?: string }>)[star.organ]?.name ?? star.organ;
      return t('outbreaks.star.organNeverHurt', {
        organ: localName(`organ.${star.organ}.name`, english),
      });
    }
  }
}

export function OutbreaksScreen({
  scenarios,
  onPlay,
}: {
  /** The scenarios offered, by the id their sentences are found by. */
  scenarios: readonly ScenarioDef[];
  onPlay: (id: string) => void;
}): ReactElement {
  return (
    <div style={PAGE} data-screen="outbreaks">
      <h1 style={TITLE}>{t('outbreaks.heading')}</h1>
      <p style={LEAD}>{t('outbreaks.lead')}</p>
      {scenarios.map((sc, k) => (
        <KitButton
          key={sc.id}
          kind={k === 0 ? 'main' : 'rest'}
          style={ROW}
          onPress={() => onPlay(sc.id)}
          data-scenario={sc.id}
        >
          <span style={{ ...TYPE.action, fontWeight: 900 }}>{t(`scenario.${sc.id}.name`)}</span>
          <span style={TYPE.body}>{t(`scenario.${sc.id}.line`)}</span>
          <span style={{ ...TYPE.body, fontSize: '0.8125rem' }}>
            {t('outbreaks.stars', { stars: sc.stars.map(starLabel).join(' · ') })}
          </span>
        </KitButton>
      ))}
    </div>
  );
}
