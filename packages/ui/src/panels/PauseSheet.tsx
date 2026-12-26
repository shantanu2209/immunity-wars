/**
 * PAUSE MENU (sheet over Play) — Gate 1's "no screen without an exit", made real.
 * Quit KEEPS the save (docs/APP_FLOW.md save semantics), and the sheet says so.
 * Back-ordering: the one confirm left, Leave the game's, is modal and closes before the sheet does.
 * Its layer keeps the name it had when Quit asked too, `quit-confirm`.
 *
 * It closes from the floating close (docs/for-P2.7.md §9, ruling 8), and Resume is its first row,
 * which does the same (§21 I). It stays open under Settings and How to play, so closing either
 * returns here (ruling 9).
 *
 * QUIT ASKS NOTHING (Gate 2's polish, piece 4, ruled 24 November 2026; docs/LOOK_PLAN.md §33). It
 * asked for a confirm whose note said the game was saved: a confirm that protected nothing. The
 * row says what quitting does, under its name, and a press does it. Together, Back to the title is
 * the same: the seats wait. Leave the game keeps its confirm, being the one that cannot be undone.
 *
 * A NEW VERSION IS READY (ruled 3 October 2026): said here, last, when one has downloaded, so that
 * a player in the middle of a game hears of it and chooses when. Nothing reloads by itself outside
 * the title. Alone, Update now is offered, because the game is saved after every move and Continue
 * brings it back. Together it is said and not offered: a reload would drop this player from the
 * table, so it waits for the title, which takes it by itself.
 */
import { useRef, useState, type CSSProperties, type ReactElement } from 'react';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { kitCardStyle } from '../kit/Surface';
import { TYPE } from '../kit/tokens';
import { FLOAT_RESERVE, useNavLayer } from '../nav/NavHost';
import { modalProps, useModal } from '../nav/modal';
import { SAY } from './onCard';
import { useTutor } from '../tutor/Tutor';
import { UpdateNow } from './UpdateNow';

/** Room above each button for the one before it to stand on its edge. */
const BTN: CSSProperties = { marginTop: 12 };
/** What a way out does, said under its name on the same button. */
/** A phone held sideways has no room for a column of eight: two columns there. */
const SIDEWAYS = `@media (orientation: landscape) and (max-height: 520px) {
  [data-pause-menu] {
    width: min(92vw, 640px) !important;
    max-height: 100%;
    overflow-y: auto;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 12px;
    padding: 6px 14px 12px !important;
  }
  [data-pause-menu] > button { margin-top: 4px !important; min-height: 44px !important; }
  [data-pause-menu] > p, [data-pause-menu] > div { grid-column: 1 / -1; }
}`;

const NOTE: CSSProperties = { ...TYPE.body, fontSize: '0.8125rem' };

export function PauseSheet({
  onResume,
  onQuit,
  onSettings,
  onHelp,
  onLeave = null,
  onReport = null,
  onOpenReport = null,
  update = null,
  onUpdate = () => undefined,
}: {
  /** Quit to title. The shell keeps the autosave — quitting never deletes a game. */
  /** Back to the game: the same thing the floating close does. */
  onResume: () => void;
  onQuit: () => void;
  /** Settings and How to play over the paused game (APP_FLOW §4: "P2.6 adds: Settings ·
   *  How to play"). */
  onSettings: () => void;
  onHelp: () => void;
  /**
   * A GAME PLAYED TOGETHER (P3.7 piece D): leaving it, which gives this player's seats back to the
   * table for good. Null alone. With it, quitting is closing: the player is away, their seats wait,
   * and the title offers the room again (piece C), so the two exits are worded apart and each is
   * confirmed with what it does.
   */
  onLeave?: (() => void) | null;
  /** UAT-only issue report actions; null in public and Android store builds. */
  onReport?: (() => void) | null;
  onOpenReport?: (() => void) | null;
  /** A newer version has downloaded: said alone with Update now, together without it. Null when
   *  there is none, and during the guided game's lesson, which is not saved and would start again. */
  update?: 'alone' | 'together' | null;
  onUpdate?: () => void;
}): ReactElement {
  const together = onLeave !== null;
  // THE AI TUTOR, only in the UAT build (docs/LOOK_PLAN.md §49): null everywhere else.
  const openTutor = useTutor();
  const [confirming, setConfirming] = useState<'leave' | null>(null);
  // The confirm is a dialog on the stack: the back gesture cancels it.
  useNavLayer('quit-confirm', confirming !== null, () => setConfirming(null), false);
  // A dialog to a screen reader too: named, with what is behind it not read (`nav/modal.ts`).
  const card = useRef<HTMLDivElement | null>(null);
  useModal(card);
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(4, 18, 22, 0.66)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 15,
        paddingBottom: FLOAT_RESERVE,
        boxSizing: 'border-box',
      }}
    >
      <style>{SIDEWAYS}</style>
      <div
        ref={card}
        {...modalProps(t('play.pause'))}
        data-pause-menu=""
        style={{
          width: 'min(88vw, 340px)',
          boxSizing: 'border-box',
          ...kitCardStyle,
          padding: '6px 16px 22px',
          outline: 'none',
        }}
      >
        {confirming === 'leave' && onLeave !== null ? (
          <>
            <p style={{ ...SAY.body, margin: '12px 0 0' }}>{t('pause.leaveNote')}</p>
            <KitButton kind="main" data-pause="leave-confirm" style={BTN} onPress={onLeave}>
              {t('pause.leaveConfirm')}
            </KitButton>
            <KitButton style={BTN} onPress={() => setConfirming(null)}>
              {t('pause.quitCancel')}
            </KitButton>
          </>
        ) : (
          <>
            {/* RESUME IS THE FIRST ROW (§21 I): the floating close does the same thing, but
                nothing on the menu said so, and it is the one thing a paused player wants. */}
            <KitButton kind="go" style={BTN} onPress={onResume}>
              {t('pause.resume')}
            </KitButton>
            <KitButton style={BTN} onPress={onHelp}>
              {t('pause.help')}
            </KitButton>
            {openTutor !== null ? (
              <KitButton data-pause="tutor" style={BTN} onPress={() => openTutor(null)}>
                {t('tutor.menu')}
              </KitButton>
            ) : null}
            {onReport !== null ? (
              <KitButton data-pause="report" style={BTN} onPress={onReport}>
                {t('uatReport.menu')}
              </KitButton>
            ) : null}
            {onOpenReport !== null ? (
              <KitButton data-pause="open-report" style={BTN} onPress={onOpenReport}>
                {t('uatReport.openMenu')}
              </KitButton>
            ) : null}
            <KitButton style={BTN} onPress={onSettings}>
              {t('pause.settings')}
            </KitButton>
            <KitButton
              data-pause="quit"
              style={{ ...BTN, flexDirection: 'column', gap: 2 }}
              onPress={onQuit}
            >
              <span>{together ? t('pause.close') : t('pause.quit')}</span>
              <span data-pause-note="" style={NOTE}>
                {together ? t('pause.closeSeats') : t('pause.quitSaved')}
              </span>
            </KitButton>
            {together ? (
              <KitButton data-pause="leave" style={BTN} onPress={() => setConfirming('leave')}>
                {t('pause.leave')}
              </KitButton>
            ) : null}
            {update !== null ? (
              <div data-pause="update-ready">
                <p style={{ ...SAY.body, margin: '16px 0 0' }}>
                  {t('update.ready')}{' '}
                  {update === 'alone' ? t('update.readyAlone') : t('update.readyTogether')}
                </p>
                {update === 'alone' ? <UpdateNow onUpdate={onUpdate} /> : null}
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
