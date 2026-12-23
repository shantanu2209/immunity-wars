/**
 * RESULT — a screen, not a dialog (docs/APP_FLOW.md ruling 7): it ends the session cleanly
 * before navigation. States: win / loss (loss names the organ that fell). The shell clears
 * the autosave before showing this screen, so Continue never offers a finished game.
 *
 * DRAWN IN CLAY (stage L5): the verdict on the table, in mint for a win and coral for a loss, the
 * three figures on a card, and the ways on below. The colour repeats the words; the words say it.
 *
 * AFTER A GAME ON EASY (stage L6, ruled 2 October 2026) a card says that Normal and Hard ask more,
 * in two sentences, with the rest one tap away (`DifferencesCard.tsx`). The guided game ends as a
 * game on Easy, so this is where its player is told; it is said after every game on Easy, because
 * a player who skipped the lesson has not been told either.
 */
import { useState, type CSSProperties, type ReactElement } from 'react';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { SPOKEN_ONLY } from '../kit/spoken';
import { COLOUR, TYPE } from '../kit/tokens';
import { LogPanel, type LogLine } from '../panels/LogPanel';

import { BODY, CARD, LEAD, PAGE, SECTION, STACK } from './chrome';
import { DifferencesCard } from './DifferencesCard';

/**
 * ONE SCREEN (Gate 2's polish, piece 2, ruled 24 November 2026; docs/LOOK_PLAN.md §33). Five
 * stacked buttons under two cards scrolled 167 px past a phone's screen. The way to the whole
 * table is the Easy card's last line, Change difficulty and Title stand side by side, and What
 * happened is a quiet line: a player who has just lost asks for it, and a resting button the size
 * of Play again said it was as likely a next step.
 */
const STAR_ROW: CSSProperties = { margin: '4px 0', display: 'flex', gap: 8 };
/** The one star for saving both at once: drawn apart from the other six, in a ring of its own. */
const BOTH_STAR: CSSProperties = {
  ...BODY,
  ...STAR_ROW,
  alignItems: 'center',
  padding: '6px 10px',
  borderRadius: 12,
  boxShadow: `inset 0 0 0 2px ${COLOUR.coralEdge}`,
  fontWeight: 800,
};

type StarRow = { label: string; met: boolean; group?: 'patient' | 'town' | 'both' };
/** The stars in their groups, in the order patient, town, both; ungrouped stars as one group. */
function groupsOf(
  stars: readonly StarRow[],
): { group: 'patient' | 'town' | 'both' | null; stars: StarRow[] }[] {
  if (stars.every((s) => s.group === undefined)) return [{ group: null, stars: [...stars] }];
  return (['patient', 'town', 'both'] as const)
    .map((g) => ({ group: g, stars: stars.filter((s) => (s.group ?? 'patient') === g) }))
    .filter((x) => x.stars.length > 0);
}

const PAIR: CSSProperties = { display: 'flex', gap: 10, marginTop: 12 };
const QUIET_LINE: CSSProperties = {
  ...TYPE.body,
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 44,
  marginTop: 6,
  padding: '0 12px',
  border: 0,
  background: 'transparent',
  color: COLOUR.onDark,
  fontWeight: 800,
  textDecoration: 'underline',
  cursor: 'pointer',
  fontFamily: 'inherit',
};
import { differenceSummary } from './difficultyFacts';
import { ScreenIcon } from './icons';

export interface ResultStats {
  turns: number;
  organsDamaged: number;
  antibodiesMade: number;
}

const FIGURE: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: 12,
  padding: '0.3em 0',
  ...TYPE.body,
  color: COLOUR.ink,
};

export function ResultScreen({
  won,
  lossOrgan,
  stats,
  difficulty = null,
  log = [],
  onPlayAgain,
  onChangeDifficulty,
  onTitle,
  onTogether = null,
  rematch = null,
  scenario = null,
}: {
  won: boolean;
  /** Display name of the organ that fell; null on a win or a non-organ loss. */
  lossOrgan: string | null;
  stats: ResultStats;
  /** The difficulty the game was played on. On Easy the result says what the others change. */
  difficulty?: string | null;
  /**
   * The finished game's log (§21 H): a player who has just lost asks what happened, and Messages
   * lived inside the play frame, which is gone by the time they can ask.
   */
  log?: readonly LogLine[];
  onPlayAgain: () => void;
  onChangeDifficulty: () => void;
  onTitle: () => void;
  /**
   * AFTER A GAME PLAYED TOGETHER (P3.7 piece D): another game together, from the way in. Play again
   * and Change difficulty both start a game alone, so they are not offered; the room has ended with
   * its game, so a new one is made and its code shared. Null alone.
   */
  onTogether?: (() => void) | null;
  /**
   * ANOTHER GAME IN THE SAME ROOM (protocol v5, ruled 25 and 30 September 2026), while the room is
   * still here: the captain's to start (`mine`), and everyone else is told they are waiting for it.
   * Null alone, and once the room is out of reach.
   */
  rematch?: { mine: boolean; onRematch: () => void } | null;
  /**
   * A REAL OUTBREAK (section 86): its stars, and what really happened, what the game simplifies and
   * where its figures come from. Change difficulty is then the way to the other outbreaks.
   */
  scenario?: {
    id: string;
    /** Each star's group (queue Q50): the patient's, the town's, or the one star for both. */
    stars: readonly { label: string; met: boolean; group?: 'patient' | 'town' | 'both' }[];
    sources: readonly { cite: string; url: string }[];
    /** How many fewer infections the town's choices let arrive, as an expected count; null with none. */
    prevented?: number | null;
    /** The outbreak's badges: earned in this game, earned in an earlier one, or not yet. */
    badges?: readonly { id: string; name: string; tell: string; now: boolean; before: boolean }[];
  } | null;
}): ReactElement {
  const [showLog, setShowLog] = useState(false);
  const figure = (label: string, value: number): ReactElement => (
    <div style={FIGURE}>
      <span>{label}</span>
      <span style={{ ...TYPE.heading }}>{value}</span>
    </div>
  );
  // One main button: the next game, whichever kind this one was.
  const rematchMine = rematch !== null && rematch.mine;
  return (
    <div style={{ ...PAGE, paddingTop: 36, textAlign: 'center' }}>
      <h1
        data-result-verdict={won ? 'win' : 'loss'}
        style={{
          ...TYPE.display,
          fontSize: '2rem',
          margin: 0,
          color: won ? COLOUR.mint : COLOUR.coralLit,
        }}
      >
        {won ? t('result.win') : t('result.loss')}
      </h1>
      {!won && lossOrgan !== null ? (
        <p style={{ ...LEAD, color: COLOUR.onDark, margin: '8px 0 0' }}>
          {t('result.lossOrgan')} <span style={{ fontWeight: 900 }}>{lossOrgan}</span>
        </p>
      ) : null}
      <div style={{ ...CARD, textAlign: 'left', marginTop: 18 }}>
        {figure(t('result.turns'), stats.turns)}
        {figure(t('result.organsDamaged'), stats.organsDamaged)}
        {figure(t('result.antibodies'), stats.antibodiesMade)}
      </div>
      {scenario !== null ? (
        <>
          <div data-result-stars="" style={{ ...CARD, textAlign: 'left' }}>
            <h2 style={SECTION}>
              {t('outbreaks.result.stars', {
                got: scenario.stars.filter((s) => s.met).length,
                of: scenario.stars.length,
              })}
            </h2>
            {groupsOf(scenario.stars).map(({ group, stars }) => (
              <div key={group ?? 'all'} data-star-group={group ?? 'all'} style={{ marginTop: 6 }}>
                {group !== null ? (
                  <div style={{ ...TYPE.label, color: COLOUR.inkSoft }}>
                    {t(`outbreaks.group.${group}`, {
                      got: stars.filter((s) => s.met).length,
                      of: stars.length,
                    })}
                  </div>
                ) : null}
                {stars.map((s) => (
                  <div
                    key={s.label}
                    data-star-met={s.met ? 'yes' : 'no'}
                    style={group === 'both' ? BOTH_STAR : { ...BODY, ...STAR_ROW }}
                  >
                    <span
                      aria-hidden="true"
                      style={
                        group === 'both'
                          ? { fontSize: '1.4rem', color: s.met ? COLOUR.coralInk : COLOUR.inkSoft }
                          : { color: s.met ? COLOUR.goldEdge : COLOUR.inkSoft }
                      }
                    >
                      {group === 'both'
                        ? s.met
                          ? '\u272A'
                          : '\u25CB'
                        : s.met
                          ? '\u2605'
                          : '\u2606'}
                    </span>
                    <span>
                      {s.label}
                      <span data-spoken-only="" style={SPOKEN_ONLY}>
                        {t(s.met ? 'outbreaks.result.met' : 'outbreaks.result.notMet')}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          {scenario.prevented !== undefined && scenario.prevented !== null ? (
            // WHAT THE TOWN'S CHOICES CHANGED, in this game: kept apart from the real figures below.
            <div data-result-prevented="" style={{ ...CARD, textAlign: 'left' }}>
              <h2 style={SECTION}>{t('outbreaks.result.changedHeading')}</h2>
              <p style={{ ...BODY, margin: 0 }}>
                {Math.round(scenario.prevented) >= 1
                  ? t('outbreaks.result.prevented', { n: Math.round(scenario.prevented) })
                  : t('outbreaks.result.preventedNone')}
              </p>
            </div>
          ) : null}
          {scenario.badges !== undefined && scenario.badges.length > 0 ? (
            <div data-result-badges="" style={{ ...CARD, textAlign: 'left' }}>
              <h2 style={SECTION}>{t('outbreaks.result.badges')}</h2>
              {scenario.badges.map((b) => (
                <div
                  key={b.id}
                  data-badge={b.id}
                  data-badge-state={b.now ? 'new' : b.before ? 'kept' : 'not'}
                  style={{
                    ...BODY,
                    ...STAR_ROW,
                    color: b.now || b.before ? COLOUR.ink : COLOUR.inkSoft,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{ color: b.now || b.before ? COLOUR.mintInk : COLOUR.inkSoft }}
                  >
                    {b.now || b.before ? '\u25C6' : '\u25C7'}
                  </span>
                  <span>
                    <span style={{ fontWeight: 800 }}>{b.name}</span>
                    {b.now ? ` (${t('outbreaks.badge.new')})` : ''}
                    <span style={{ display: 'block', fontSize: '0.8125rem' }}>{b.tell}</span>
                    <span data-spoken-only="" style={SPOKEN_ONLY}>
                      {t(b.now || b.before ? 'outbreaks.badge.earned' : 'outbreaks.badge.notYet')}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          <div data-result-debrief="" style={{ ...CARD, textAlign: 'left' }}>
            <h2 style={SECTION}>{t('outbreaks.debrief.happened')}</h2>
            <p style={BODY}>{t(`scenario.${scenario.id}.happened`)}</p>
            <h2 style={SECTION}>{t('outbreaks.debrief.simplified')}</h2>
            <p style={BODY}>{t(`scenario.${scenario.id}.simplified`)}</p>
            <h2 style={SECTION}>{t('outbreaks.debrief.sources')}</h2>
            {scenario.sources.map((s) => (
              <p key={s.url} style={{ ...BODY, margin: '4px 0' }}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: COLOUR.ink }}
                >
                  {s.cite}
                </a>
              </p>
            ))}
          </div>
        </>
      ) : null}
      {difficulty === 'training' && scenario === null ? (
        <>
          <div data-result-differences="" style={{ ...CARD, textAlign: 'left' }}>
            <h2 style={SECTION}>
              {t('differences.resultTitle', { name: t('difficulty.training') })}
            </h2>
            <p style={{ ...BODY, marginBottom: 0 }}>
              {t('differences.resultLead', differenceSummary())}
            </p>
            <DifferencesCard toggleKey="differences.resultToggle" marginTop={8} />
          </div>
        </>
      ) : null}
      {log.length > 0 ? (
        <>
          <button
            type="button"
            style={QUIET_LINE}
            data-result-log={showLog ? 'open' : 'closed'}
            aria-expanded={showLog}
            onClick={() => setShowLog((v) => !v)}
          >
            {showLog ? t('result.hideLog') : t('result.showLog')}
          </button>
          {showLog ? (
            <div
              style={{
                ...CARD,
                textAlign: 'left',
                maxHeight: '40dvh',
                overflowY: 'auto',
              }}
            >
              <LogPanel lines={log} titled={false} />
            </div>
          ) : null}
        </>
      ) : null}
      {rematch !== null ? (
        rematch.mine ? (
          <KitButton kind="main" style={STACK} onPress={rematch.onRematch} data-result="rematch">
            <ScreenIcon kind="again" />
            {t('result.rematch')}
          </KitButton>
        ) : (
          <p style={{ ...BODY, color: COLOUR.onDark, marginTop: 14 }} data-result="rematch-waiting">
            {t('result.rematchWaiting')}
          </p>
        )
      ) : null}
      {onTogether !== null ? (
        <KitButton
          kind={rematch === null ? 'main' : 'rest'}
          style={STACK}
          onPress={onTogether}
          data-result="together"
        >
          {t('result.playTogether')}
        </KitButton>
      ) : (
        <>
          <KitButton
            kind={rematchMine ? 'rest' : 'main'}
            style={STACK}
            onPress={onPlayAgain}
            data-result="again"
          >
            <ScreenIcon kind="again" />
            {t('result.playAgain')}
          </KitButton>
          <div style={PAIR}>
            <KitButton style={{ flex: '1 1 0', minWidth: 0 }} onPress={onChangeDifficulty}>
              {t(scenario !== null ? 'outbreaks.others' : 'result.changeDifficulty')}
            </KitButton>
            <KitButton style={{ flex: '1 1 0', minWidth: 0 }} onPress={onTitle}>
              <ScreenIcon kind="home" />
              {t('result.title')}
            </KitButton>
          </div>
        </>
      )}
      {onTogether !== null ? (
        <KitButton style={STACK} onPress={onTitle}>
          <ScreenIcon kind="home" />
          {t('result.title')}
        </KitButton>
      ) : null}
    </div>
  );
}
