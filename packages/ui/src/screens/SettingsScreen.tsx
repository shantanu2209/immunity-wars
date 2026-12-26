/**
 * SETTINGS (docs/APP_FLOW.md §4's Title slot, and the pause menu's; docs/for-P2.6.md,
 * PROPOSAL 2 and the rulings on it, 6 September 2026).
 *
 * A list of rows in two groups, rendered from the ROWS table below so that adding a row is one
 * entry and no row is special-cased in the layout. The first set is deliberately small:
 *
 *   Reading   Language — a choice whose options are the catalogue's locales. ONE today, so the
 *             row shows the value as text and no control: a control with one option would be
 *             a control that does nothing, which Gate 1 forbids. The second locale makes it a
 *             control by itself. Text size — PR 2 of this piece, with the scaling mechanism and
 *             the audit's third pass; it touches every screen and lands alone (ruling 2).
 *   Progress  Delete saved game — the label is the smaller true claim (ruling 1): the row
 *             clears the autosave and nothing else, because nothing else persists. Disabled,
 *             with the reason shown, when there is no save or when the save is the game being
 *             played (deleting it mid-game would only be re-created by the next action).
 *
 * The screen holds no preference itself: the shell owns the store (packages/app,
 * `settings.ts`) and passes values and handlers down, the same division as the autosave.
 */
import { useState, type CSSProperties, type ReactElement } from 'react';

import { LOCALE_INFO } from '@immunity-wars/content';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { COLOUR, TYPE } from '../kit/tokens';
import { useNavLayer } from '../nav/NavHost';

import { BODY, CARD, DIALOG, GROUP, NOTE, PAGE, SCRIM, STACK, TITLE } from './chrome';

/**
 * ONE CARD (Gate 2's polish, piece 2, ruled 24 November 2026; docs/LOOK_PLAN.md §33). Three cards
 * with a heading over each scrolled 155 px past a phone's screen. The groups are labels inside one
 * card now, and the delete row is drawn only when there is a save to delete and it is not being
 * played: a row that cannot act, with a line saying why, said nothing a player could use.
 */
/** The languages two to a row: twenty one under another would not fit a phone's screen. */
const LANGUAGE_GRID: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(8.5em, 1fr))',
  gap: 8,
};

/** A language's own name in its own script; English is the catalogue's word. */
function languageName(code: string): string {
  if (code === 'en') return t('settings.language.en');
  return LOCALE_INFO.find((l) => l.code === code)?.native ?? code;
}

const rtl = (code: string): boolean => LOCALE_INFO.find((l) => l.code === code)?.dir === 'rtl';

const IN_CARD_GROUP: CSSProperties = { ...GROUP, margin: '8px 0 0' };

/**
 * A row, on its group's card (stage L5): what it is on the left, its value or its choices on the
 * right, and the two on a line each when they do not fit one. Rows after the first are parted by
 * space, not by a rule: a hairline on cream would be one more colour to measure and says nothing.
 */
const ROW: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  minHeight: 44,
  padding: '3px 0',
};

/** Why the delete row cannot act right now; null when it can. */
export type DeleteSaveBlock = 'none' | 'inPlay' | null;

/** The choice rows the shell knows how to store; a new choice row is a new member here. */
export type ChoiceRow = 'textSize' | 'language' | 'sound' | 'vibration' | 'usage';

/** A row of the settings table: a choice among options, or an action, with a confirm or without. */
type Row =
  | {
      kind: 'choice';
      key: ChoiceRow;
      labelKey: string;
      options: readonly string[];
      value: string;
    }
  | {
      kind: 'action';
      key: string;
      labelKey: string;
      /** Why the row is disabled, or null when it can be used. */
      blockedKey: string | null;
      /** The confirm's three strings and what it does. Generalised on 9 September 2026, when
       *  the hints row became the SECOND action row: the first was written straight into the
       *  renderer, which is exactly the shape the rows table exists to avoid. Null for a row that
       *  only opens another screen, where the choice is made (the guided game's chapters). */
      confirmKey: string | null;
      confirmYesKey: string;
      /** The word on the button that says no. "Keep" for a delete; another word where that is odd. */
      confirmNoKey?: string;
      onAct: () => void;
    };

interface Group {
  labelKey: string;
  rows: readonly Row[];
}

export function SettingsScreen({
  textSize,
  textSizes,
  language,
  languages,
  sound,
  sounds,
  vibration = 'on',
  vibrations = sounds,
  usage,
  usages,
  onChoose,
  deleteSaveBlock,
  onDeleteSave,
  guide,
}: {
  /** The text size in force and the sizes offered (percentages of the browser default). */
  textSize: string;
  textSizes: readonly string[];
  /** The active locale code, and every locale the catalogue offers (one today). */
  language: string;
  languages: readonly string[];
  /** Sound on or off. */
  sound: string;
  sounds: readonly string[];
  /** Vibration (haptics) on or off, independent from sound. */
  vibration?: string;
  vibrations?: readonly string[];
  /**
   * THE COUNTS OF PLAY, sent or not (docs/LOOK_PLAN.md §43): the switch behind the one question the
   * game asks. Off until the player says yes. The row says nothing of what a yes does, and does not
   * need to: the shell answers a press on On by asking the question itself, in full, so the switch
   * cannot be turned on by anyone who has not been told what it turns on. A line of its own under
   * the row put Settings past one screen on a phone (measured, 4 December 2026).
   */
  usage: string;
  usages: readonly string[];
  /** A choice made on a row; never called for a row with one option (it renders no control). */
  onChoose: (row: ChoiceRow, value: string) => void;
  /** Why the delete row is disabled, or null when a save exists and is not being played. */
  deleteSaveBlock: DeleteSaveBlock;
  onDeleteSave: () => void;
  /**
   * THE GUIDED GAME, to be played again (stage L6, ruled 2 October 2026). Not while a game is
   * being played: the row then says why. It opens the lesson's chapters (16 October 2026), which say
   * what finishing the lesson does to a saved game, so it asks nothing itself.
   */
  guide: { block: 'inPlay' | null; onOpen: () => void };
}): ReactElement {
  const [confirming, setConfirming] = useState<string | null>(null);
  // The confirm is a dialog on the navigation stack: the back gesture cancels it, and the floating
  // close stays hidden while it is up, because a dialog is answered by its own buttons.
  useNavLayer('settings-confirm', confirming !== null, () => setConfirming(null), false);
  // THE LANGUAGE PICKER (15 December 2026): with twenty languages a row of buttons would be
  // Settings' whole screen, so the row is one button, the language in force, that opens a list.
  const [picking, setPicking] = useState(false);
  useNavLayer('settings-language', picking, () => setPicking(false));

  const groups: readonly Group[] = [
    {
      labelKey: 'settings.groupReading',
      rows: [
        {
          kind: 'choice',
          key: 'textSize',
          labelKey: 'settings.textSize',
          options: textSizes,
          value: textSize,
        },
        {
          kind: 'choice',
          key: 'language',
          labelKey: 'settings.language',
          options: languages,
          value: language,
        },
      ],
    },
    {
      labelKey: 'settings.groupSound',
      rows: [
        {
          kind: 'choice',
          key: 'sound',
          labelKey: 'settings.sound',
          options: sounds,
          value: sound,
        },
        {
          kind: 'choice',
          key: 'vibration',
          labelKey: 'settings.vibration',
          options: vibrations,
          value: vibration,
        },
      ],
    },
    {
      labelKey: 'settings.groupPrivacy',
      rows: [
        {
          kind: 'choice',
          key: 'usage',
          labelKey: 'settings.usage',
          options: usages,
          value: usage,
        },
      ],
    },
    {
      labelKey: 'settings.groupProgress',
      rows: [
        ...(deleteSaveBlock === null
          ? [
              {
                kind: 'action' as const,
                key: 'deleteSave',
                labelKey: 'settings.deleteSave',
                blockedKey: null,
                confirmKey: 'settings.deleteSaveConfirm',
                confirmYesKey: 'settings.deleteSaveDo',
                onAct: onDeleteSave,
              },
            ]
          : []),
        {
          kind: 'action',
          key: 'guide',
          labelKey: 'settings.guide',
          blockedKey: guide.block === 'inPlay' ? 'settings.guideInPlay' : null,
          confirmKey: null,
          confirmYesKey: '',
          onAct: guide.onOpen,
        },
      ],
    },
  ];

  const renderRow = (row: Row): ReactElement => {
    if (row.kind === 'choice' && row.key === 'language' && row.options.length > 1) {
      return (
        <div key={row.key} style={ROW} data-settings-row={row.key}>
          <span style={{ ...TYPE.action, color: COLOUR.ink }}>{t(row.labelKey)}</span>
          <KitButton
            style={{ width: 'auto', flex: '1 0 auto' }}
            data-settings-language-open=""
            onPress={() => setPicking(true)}
          >
            <span lang={row.value}>{languageName(row.value)}</span>
          </KitButton>
        </div>
      );
    }
    if (row.kind === 'choice') {
      // One option is a value, not a choice: text, no control (see the header).
      const single = row.options.length <= 1;
      return (
        <div key={row.key} style={ROW} data-settings-row={row.key}>
          <span style={{ ...TYPE.action, color: COLOUR.ink }}>{t(row.labelKey)}</span>
          {single ? (
            <span style={{ ...TYPE.body, color: COLOUR.inkSoft }}>
              {t(`${row.labelKey}.${row.value}`)}
            </span>
          ) : (
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {row.options.map((o) => (
                // The one in force is pressed in and ringed: told by its shape, not only its colour.
                <KitButton
                  key={o}
                  style={{ width: 'auto', flex: '1 0 auto' }}
                  selected={o === row.value}
                  aria-pressed={o === row.value}
                  data-settings-option={o}
                  onPress={() => onChoose(row.key, o)}
                >
                  {t(`${row.labelKey}.${o}`)}
                </KitButton>
              ))}
            </span>
          )}
        </div>
      );
    }
    const blocked = row.blockedKey !== null;
    return (
      <div key={row.key} style={{ ...ROW, display: 'block' }} data-settings-row={row.key}>
        <KitButton
          unavailable={blocked}
          onPress={() => (row.confirmKey === null ? row.onAct() : setConfirming(row.key))}
        >
          {t(row.labelKey)}
        </KitButton>
        {row.blockedKey ? <p style={NOTE}>{t(row.blockedKey)}</p> : null}
      </div>
    );
  };

  /** The row the confirm belongs to. Both action rows use the same dialog with their own words. */
  const confirmRow = groups
    .flatMap((g) => g.rows)
    .find(
      (r): r is Extract<Row, { kind: 'action' }> => r.kind === 'action' && r.key === confirming,
    );

  return (
    <div style={PAGE} data-screen="settings">
      <h1 style={TITLE}>{t('settings.title')}</h1>
      <div style={{ ...CARD, marginTop: 6, paddingTop: 2 }}>
        {groups.map((g) => (
          <section key={g.labelKey}>
            <h2 style={IN_CARD_GROUP}>{t(g.labelKey)}</h2>
            {g.rows.map(renderRow)}
          </section>
        ))}
      </div>
      {picking ? (
        <div style={SCRIM}>
          <div
            style={{ ...DIALOG, maxHeight: '100%', overflowY: 'auto' }}
            role="dialog"
            aria-modal="true"
            aria-label={t('settings.language')}
            data-settings-language=""
          >
            <h2 style={{ ...IN_CARD_GROUP, marginTop: 0 }}>{t('settings.language')}</h2>
            <div style={LANGUAGE_GRID}>
              {languages.map((code) => (
                <KitButton
                  key={code}
                  selected={code === language}
                  aria-pressed={code === language}
                  data-settings-option={code}
                  onPress={() => {
                    setPicking(false);
                    if (code !== language) onChoose('language', code);
                  }}
                >
                  <span lang={code} dir={rtl(code) ? 'rtl' : 'ltr'}>
                    {languageName(code)}
                  </span>
                </KitButton>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      {confirming ? (
        <div style={SCRIM}>
          <div style={DIALOG}>
            <p style={{ ...BODY, marginTop: 0 }}>{t(confirmRow?.confirmKey ?? '')}</p>
            <KitButton
              kind="main"
              style={STACK}
              onPress={() => {
                setConfirming(null);
                confirmRow?.onAct();
              }}
              data-settings-confirm=""
            >
              {t(confirmRow?.confirmYesKey ?? '')}
            </KitButton>
            <KitButton style={STACK} onPress={() => setConfirming(null)}>
              {t(confirmRow?.confirmNoKey ?? 'settings.deleteSaveKeep')}
            </KitButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
