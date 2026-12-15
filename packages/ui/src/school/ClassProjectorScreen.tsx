/**
 * THE SCHOOL PILOT, THE TEACHER'S PROJECTOR (asked for 15 December 2026; on the private test build
 * only, behind our Google sign-in). Big enough to read from the back of a room: the class code to
 * type, how many phones have joined, how many finished each chapter of the lesson, and how many games
 * were won and lost. No name appears because none exists anywhere: the class service holds only
 * these totals (`packages/protocol/src/classroom.ts`).
 *
 * Dumb by design: the shell opens and ends the class and reads its totals every few seconds.
 */
import { useState, type ReactElement } from 'react';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { COLOUR, TYPE } from '../kit/tokens';
import { CARD, FIELD, GROUP, LEAD, SAY, STACK, TITLE, WARN } from '../screens/chrome';
import { codeComplete, normaliseCode } from '../together/model';

/** A class's totals, as the shell reads them from the class service. */
export interface ClassTotalsView {
  readonly joined: number;
  readonly chapters: readonly number[];
  readonly won: number;
  readonly lost: number;
  readonly open: boolean;
}

const WIDE = {
  maxWidth: 960,
  margin: '0 auto',
  padding: '20px 12px',
  fontFamily: TYPE.family,
  color: COLOUR.onDark,
} as const;

const BIG = { ...TYPE.display, fontSize: 'clamp(2.5rem, 9vw, 5.5rem)', margin: 0 } as const;

function Figure({ label, n, tone }: { label: string; n: number; tone: string }): ReactElement {
  return (
    <div style={{ ...CARD, flex: '1 1 9rem', textAlign: 'center' }}>
      <p style={{ ...TYPE.label, color: COLOUR.inkSoft, margin: 0 }}>{label}</p>
      <p style={{ ...BIG, color: tone }}>{n}</p>
    </div>
  );
}

export function ClassProjectorScreen({
  code,
  totals,
  busy,
  failed,
  chapters,
  onOpen,
  onEnd,
  onLook,
}: {
  /** The class shown, or null before one is opened. */
  code: string | null;
  totals: ClassTotalsView | null;
  busy: boolean;
  /** The last request did not reach the class service. */
  failed: boolean;
  /** The lesson's chapters, by the id their names are found by. */
  chapters: readonly { id: string }[];
  onOpen: () => void;
  onEnd: () => void;
  /** Shows an earlier class's kept totals, by its code. */
  onLook: (code: string) => void;
}): ReactElement {
  const [look, setLook] = useState('');
  if (code === null) {
    return (
      <div style={WIDE} data-screen="class-projector">
        <h1 style={TITLE}>{t('class.teachTitle')}</h1>
        <p style={LEAD}>{t('class.teachLead')}</p>
        <KitButton kind="main" data-class="open" style={STACK} unavailable={busy} onPress={onOpen}>
          {t('class.open')}
        </KitButton>
        <label style={{ ...GROUP, display: 'block', marginTop: 28 }}>
          {t('class.lookLabel')}
          <input
            data-class="look-code"
            style={{ ...FIELD, letterSpacing: '0.3em', textTransform: 'uppercase' }}
            value={look}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setLook(normaliseCode(e.target.value))}
          />
        </label>
        <KitButton
          data-class="look"
          style={STACK}
          unavailable={busy || !codeComplete(look)}
          onPress={() => onLook(look)}
        >
          {t('class.look')}
        </KitButton>
        {failed ? (
          <p style={WARN} role="alert">
            {t('class.unreachable')}
          </p>
        ) : null}
      </div>
    );
  }
  const joined = totals?.joined ?? 0;
  const open = totals?.open ?? true;
  return (
    <div style={WIDE} data-screen="class-projector" data-class-open={open ? 'yes' : 'no'}>
      <p style={{ ...TYPE.label, color: COLOUR.onDarkSoft, margin: 0 }}>
        {open ? t('class.codeToType') : t('class.ended')}
      </p>
      <p style={{ ...BIG, color: COLOUR.gold, letterSpacing: '0.12em' }} data-class="shown-code">
        {code}
      </p>
      {open ? <p style={LEAD}>{t('class.howToJoin')}</p> : null}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }} aria-live="polite">
        <Figure label={t('class.joined')} n={joined} tone={COLOUR.ink} />
        <Figure label={t('class.won')} n={totals?.won ?? 0} tone={COLOUR.mintEdge} />
        <Figure label={t('class.lost')} n={totals?.lost ?? 0} tone={COLOUR.coralInk} />
      </div>

      <div style={CARD} data-class="chapters">
        <p style={{ ...TYPE.label, color: COLOUR.inkSoft, margin: '0 0 8px' }}>
          {t('class.chaptersDone')}
        </p>
        {chapters.map((c, i) => {
          const n = totals?.chapters[i] ?? 0;
          const share = joined > 0 ? Math.min(1, n / joined) : 0;
          return (
            <div key={c.id} style={{ margin: '8px 0' }} data-class-chapter={i + 1}>
              <div
                style={{
                  ...TYPE.action,
                  color: COLOUR.ink,
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span>
                  {t('class.chapterName', { n: i + 1, name: t(`chapters.${c.id}.name`) })}
                </span>
                <span>{n}</span>
              </div>
              <div
                style={{ height: 14, borderRadius: 7, background: COLOUR.creamSunk, marginTop: 4 }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${String(Math.round(share * 100))}%`,
                    borderRadius: 7,
                    background: COLOUR.mintEdge,
                    transition: 'width 600ms ease',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <p style={SAY}>{t('class.noNames')}</p>
      {failed ? (
        <p style={WARN} role="alert">
          {t('class.unreachable')}
        </p>
      ) : null}
      {open ? (
        <KitButton data-class="end" style={STACK} unavailable={busy} onPress={onEnd}>
          {t('class.end')}
        </KitButton>
      ) : null}
    </div>
  );
}
