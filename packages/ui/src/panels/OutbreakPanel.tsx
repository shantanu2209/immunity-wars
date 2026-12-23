/**
 * THE OUTBREAK PANEL (queue Q50, ruled 23 December 2026; docs/LOOK_PLAN.md section 88): a real
 * outbreak's four choices for the town, under the Body tile, beside the body's own panel.
 *
 *   - NAME THE GERM: one of the suspects, once a turn. A wrong guess rules that one out.
 *   - THE LAB: samples sent, and the germ is named the next turn.
 *   - PROTECT THE HOSPITAL, once it is named: fewer people catch it there.
 *   - TRACE CONTACTS, once it is named: it stops arriving a few turns later.
 *
 * Each costs this body's Action Points, which is the choice: what protects the town leaves less for
 * the patient. The panel says so. It decides nothing about legality: every button sends, and the
 * engine refuses with its own reason, which the play screen shows as it shows every refusal.
 *
 * Dumb by design: the outbreak's view is the session's, built without the answer, so nothing here
 * can tell which suspect is right before the player does.
 */
import type { OutbreakView } from '@immunity-wars/session';
import type { ReactElement } from 'react';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { diseaseDisplayName } from '../names';
import { ROW, SAY, SMALL, TONE } from './onCard';

export function OutbreakPanel({
  outbreak,
  turn,
  disabled = false,
  onAct,
}: {
  outbreak: OutbreakView;
  turn: number;
  disabled?: boolean;
  onAct: (action: Record<string, unknown>) => void;
}): ReactElement {
  const o = outbreak;
  const cost = (n: number): string => t('outbreak.cost', { n });
  const act = (
    key: string,
    action: Record<string, unknown>,
    label: string,
    kind: 'go' | 'rest' = 'go',
  ): ReactElement => (
    <KitButton
      key={key}
      kind={kind}
      style={SMALL}
      disabled={disabled}
      onPress={() => onAct(action)}
      data-outbreak-act={key}
    >
      {label}
    </KitButton>
  );
  const done = (key: string, said: string): ReactElement => (
    <span key={key} data-outbreak-done={key} style={{ ...SAY.quiet, color: TONE.good }}>
      {said}
    </span>
  );
  return (
    <div data-panel="outbreak" style={{ ...SAY.body, marginBottom: 10 }}>
      <div style={SAY.label}>{t('outbreak.heading')}</div>
      <p data-outbreak-tradeoff="" style={{ ...SAY.quiet, margin: '2px 0 6px' }}>
        {t('outbreak.tradeoff')}
      </p>

      {o.named ? (
        <div style={ROW} data-outbreak-named="">
          <span style={{ flex: '1 1 160px' }}>
            <span style={SAY.label}>{t('outbreak.namedLabel')}</span>{' '}
            {o.dz !== null ? diseaseDisplayName(o.dz) : ''}
            <span style={{ ...SAY.quiet, display: 'block' }}>
              {t(`outbreak.namedHow.${o.namedHow ?? 'time'}`, { turn: o.namedTurn ?? turn })}
            </span>
          </span>
        </div>
      ) : (
        <>
          <div style={{ ...ROW, marginBottom: 2 }}>
            <span style={{ flex: '1 1 160px' }}>
              <span style={SAY.label}>{t('outbreak.guessLabel')}</span>{' '}
              <span style={SAY.quiet}>
                {o.guessedTurn === turn
                  ? t('outbreak.guessedThisTurn')
                  : t('outbreak.guessHint', { cost: cost(o.cost.guess) })}
              </span>
            </span>
          </div>
          <div style={ROW}>
            {o.suspects.map((s) =>
              o.ruledOut.includes(s) ? (
                <span
                  key={s}
                  data-outbreak-ruled-out={s}
                  style={{ ...SAY.quiet, textDecoration: 'line-through' }}
                >
                  {t(`outbreak.suspect.${s}`)}
                </span>
              ) : (
                act(
                  `guess:${s}`,
                  { action: 'outbreakGuess', suspect: s },
                  t(`outbreak.suspect.${s}`),
                  'rest',
                )
              ),
            )}
          </div>
          <div style={ROW}>
            <span style={{ flex: '1 1 160px' }}>
              <span style={SAY.label}>{t('outbreak.labLabel')}</span>
              <span style={{ ...SAY.quiet, display: 'block' }}>
                {t('outbreak.nameBy', { turn: o.nameBy })}
              </span>
            </span>
            {o.labTurn !== null
              ? done('lab', t('outbreak.labSent'))
              : act(
                  'lab',
                  { action: 'outbreakLab' },
                  t('outbreak.lab', { cost: cost(o.cost.lab) }),
                )}
          </div>
        </>
      )}

      <div style={ROW}>
        <span style={{ flex: '1 1 160px' }}>
          <span style={SAY.label}>{t('outbreak.protectLabel')}</span>
          <span style={{ ...SAY.quiet, display: 'block' }}>
            {o.named ? t('outbreak.protectHint') : t('outbreak.namedFirst')}
          </span>
        </span>
        {o.protected
          ? done('protect', t('outbreak.protected'))
          : act(
              'protect',
              { action: 'outbreakProtect' },
              t('outbreak.protect', { cost: cost(o.cost.protect) }),
            )}
      </div>

      <div style={ROW}>
        <span style={{ flex: '1 1 160px' }}>
          <span style={SAY.label}>{t('outbreak.traceLabel')}</span>
          <span style={{ ...SAY.quiet, display: 'block' }}>
            {o.named ? t('outbreak.traceHint', { n: o.traceAfter }) : t('outbreak.namedFirst')}
          </span>
        </span>
        {o.traceStop !== null
          ? done('trace', t('outbreak.traced', { turn: o.traceStop }))
          : act(
              'trace',
              { action: 'outbreakTrace' },
              t('outbreak.trace', { cost: cost(o.cost.trace) }),
            )}
      </div>
    </div>
  );
}
