/**
 * REAL OUTBREAKS (docs/LOOK_PLAN.md section 86): the scenarios offered, one button each. Each is one
 * real kind of person's body in an outbreak that happened (ruled 18 December 2026): what arrives,
 * and when, follows what happened, and the result says what really happened and where the figures
 * come from. On UAT only, for now.
 *
 * Dumb by design: the shell says which scenarios are offered and starts the one pressed.
 */
import type { CSSProperties, ReactElement } from 'react';
import {
  ORGANS,
  type ScenarioBadge,
  type ScenarioDef,
  type ScenarioStar,
} from '@immunity-wars/content';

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
    case 'stoppedBy':
      return t('outbreaks.star.stoppedBy', { turn: star.turn });
    case 'namedBy':
      return t('outbreaks.star.namedBy', { turn: star.turn });
    case 'protected':
      return t('outbreaks.star.protected');
    case 'savedBoth':
      return t('outbreaks.star.savedBoth', { turn: star.turn });
  }
}

/** A badge's name and what earns it, in the player's language (queue Q50). */
export function badgeLabel(badge: ScenarioBadge): { name: string; tell: string } {
  const turn = 'turn' in badge ? badge.turn : 0;
  return {
    name: t(`outbreaks.badge.${badge.kind}.name`),
    tell: t(`outbreaks.badge.${badge.kind}.tell`, { turn }),
  };
}

export function OutbreaksScreen({
  scenarios,
  onPlay,
  badgesEarned = {},
}: {
  /** The scenarios offered, by the id their sentences are found by. */
  scenarios: readonly ScenarioDef[];
  onPlay: (id: string) => void;
  /** The badges each scenario has earned on this device (queue Q50). */
  badgesEarned?: Readonly<Record<string, readonly string[]>>;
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
            {t('outbreaks.stars', { n: sc.stars.length })}
          </span>
          {sc.badges !== undefined && sc.badges.length > 0 ? (
            <span style={{ ...TYPE.body, fontSize: '0.8125rem' }} data-badges-earned="">
              {t('outbreaks.badges', {
                got: sc.badges.filter((b) => (badgesEarned[sc.id] ?? []).includes(b.id)).length,
                of: sc.badges.length,
              })}
            </span>
          ) : null}
        </KitButton>
      ))}
    </div>
  );
}
