/**
 * THE AI TUTOR, INSIDE THE GAME (ruled 15 December 2026; docs/LOOK_PLAN.md §49). Only in the UAT
 * build, which is served at its own address behind our Google sign-in and never to players: the
 * public app and the Android app have no provider, so `useTutor()` is null there and nothing of
 * this is drawn. Shantanu: *"showcase within the app is more powerful than on a standalone site"*.
 *
 * The questions go to the same tutor service as the standalone page (tools/tutor), with the same
 * instructions, knowledge and labels: from the game, beyond the game, not medical advice, not about
 * the game. This file draws the panel and keeps the conversation; how a question travels is the
 * shell's (`TutorTransport`), so the UI package names no address.
 *
 * WHAT IT KEEPS: the conversation, in memory, while the panel is open. Closing it forgets it.
 *
 * It opens from three places: a pathogen's card and a cell's card ("Ask the AI tutor", with that
 * card's subject, so Explain, Why and Quiz me are about it), and the game's menu (no subject).
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

import { currentLocale, t } from '../i18n';
import { KitButton } from '../kit/Button';
import { kitCardStyle } from '../kit/Surface';
import { COLOUR, TYPE } from '../kit/tokens';
import { FLOAT_RESERVE, useNavLayer } from '../nav/NavHost';
import { modalProps, useModal } from '../nav/modal';
import { SAY } from '../panels/onCard';

/** What the tutor is asked about: a card's name, in the language the game is shown in. */
export interface TutorSubject {
  name: string;
}

export interface TutorTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** How a question went: answered, or why not. */
export type TutorOutcome = 'ok' | 'signedOut' | 'tooMany' | 'noKey' | 'error';

/** The shell's half: sends the conversation and hands back the answer as it arrives. */
export interface TutorTransport {
  ask(
    lang: string,
    messages: readonly TutorTurn[],
    onText: (raw: string) => void,
    signal: AbortSignal,
  ): Promise<TutorOutcome>;
}

type Open = (subject?: TutorSubject | null) => void;
const TutorContext = createContext<Open | null>(null);

/** Opens the tutor; null where the build has none, which is every build but UAT's. */
export function useTutor(): Open | null {
  return useContext(TutorContext);
}

export function TutorProvider({
  transport,
  children,
}: {
  transport: TutorTransport | null;
  children: ReactNode;
}): ReactElement {
  const [open, setOpen] = useState<{ subject: TutorSubject | null } | null>(null);
  const openTutor = useCallback<Open>((subject = null) => setOpen({ subject }), []);
  if (transport === null) return <>{children}</>;
  return (
    <TutorContext.Provider value={openTutor}>
      {children}
      {open !== null
        ? createPortal(
            <TutorPanel
              transport={transport}
              subject={open.subject}
              onClose={() => setOpen(null)}
            />,
            document.body,
          )
        : null}
    </TutorContext.Provider>
  );
}

/** The button a card carries: drawn only where the build has a tutor. */
export function TutorAskButton({ subject }: { subject: TutorSubject }): ReactElement | null {
  const openTutor = useTutor();
  if (openTutor === null) return null;
  return (
    <KitButton
      kind="go"
      data-tutor-open=""
      style={{ marginTop: 14 }}
      onPress={() => openTutor(subject)}
    >
      {t('tutor.askAbout')}
    </KitButton>
  );
}

type Label = 'game' | 'beyond' | 'medical' | 'other';
const LABELS: readonly Label[] = ['game', 'beyond', 'medical', 'other'];

/** The answer's first line is its label; it is shown as a tag and taken out of the words. */
export function splitAnswer(raw: string): { label: Label | null; text: string; failed: boolean } {
  let text = raw;
  let label: Label | null = null;
  const m = /^\s*\[(game|beyond|medical|other)\]\s*\n?/.exec(raw);
  if (m && LABELS.includes(m[1] as Label)) {
    label = m[1] as Label;
    text = raw.slice(m[0].length);
  } else if (raw.length < 12 && /^\s*\[/.test(raw)) {
    text = '';
  }
  const failed = /\[error\]\s*$/.test(text);
  return { label, text: text.replace(/\n?\[error\]\s*$/, ''), failed };
}

interface Shown {
  question: string;
  raw: string;
  state: 'waiting' | 'done' | TutorOutcome;
}

const TAG_STYLE: Record<Label, CSSProperties> = {
  game: { background: COLOUR.mint, color: COLOUR.mintInk },
  beyond: { background: COLOUR.gold, color: COLOUR.goldInk },
  medical: { background: COLOUR.creamEdge, color: COLOUR.ink },
  other: { background: COLOUR.creamEdge, color: COLOUR.ink },
};

const FAILED: Record<Exclude<TutorOutcome, 'ok'>, string> = {
  signedOut: 'tutor.signedOut',
  tooMany: 'tutor.tooMany',
  noKey: 'tutor.noKey',
  error: 'tutor.error',
};

function TutorPanel({
  transport,
  subject,
  onClose,
}: {
  transport: TutorTransport;
  subject: TutorSubject | null;
  onClose: () => void;
}): ReactElement {
  const [shown, setShown] = useState<readonly Shown[]>([]);
  const [draft, setDraft] = useState('');
  const history = useRef<TutorTurn[]>([]);
  const abort = useRef<AbortController | null>(null);
  const busy = shown.some((s) => s.state === 'waiting');
  const lang = currentLocale();

  // The back gesture and the floating close shut it, as every layer is shut.
  useNavLayer('tutor', true, onClose);
  const layer = useRef<HTMLDivElement | null>(null);
  useModal(layer);
  const end = useRef<HTMLDivElement | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'nearest' });
  }, [shown]);

  const ask = useCallback(
    async (text: string) => {
      const question = text.trim();
      if (!question || busy) return;
      const messages: TutorTurn[] = [...history.current, { role: 'user', content: question }];
      const at = shown.length;
      setShown((s) => [...s, { question, raw: '', state: 'waiting' }]);
      const controller = new AbortController();
      abort.current = controller;
      let raw = '';
      const update = (patch: Partial<Shown>): void =>
        setShown((s) => s.map((item, i) => (i === at ? { ...item, ...patch } : item)));
      let outcome: TutorOutcome;
      try {
        outcome = await transport.ask(
          lang,
          messages,
          (next) => {
            raw = next;
            update({ raw });
          },
          controller.signal,
        );
      } catch {
        outcome = 'error';
      }
      if (controller.signal.aborted) return;
      const answer = splitAnswer(raw);
      if (outcome === 'ok' && (answer.failed || raw.trim() === '')) outcome = 'error';
      if (outcome === 'ok') history.current = [...messages, { role: 'assistant', content: raw }];
      update({ raw, state: outcome === 'ok' ? 'done' : outcome });
    },
    [busy, lang, shown.length, transport],
  );

  const startAgain = (): void => {
    abort.current?.abort();
    history.current = [];
    setShown([]);
  };

  const quick = useMemo(
    () =>
      subject !== null
        ? ([
            ['explain', t('tutor.explain'), t('tutor.qExplain', { name: subject.name })],
            ['why', t('tutor.why'), t('tutor.qWhy', { name: subject.name })],
            ['quiz', t('tutor.quiz'), t('tutor.qQuiz', { name: subject.name })],
          ] as const)
        : ([
            ['start', t('tutor.howToStart'), t('tutor.qHowToStart')],
            ['cells', t('tutor.whichCell'), t('tutor.qWhichCell')],
            ['quiz', t('tutor.quiz'), t('tutor.qQuizGame')],
          ] as const),
    [subject],
  );

  return (
    <div
      ref={layer}
      {...modalProps(t('tutor.title'))}
      data-tutor-panel=""
      style={{
        outline: 'none',
        // Drawn into the page's body, outside the app's root, so it names the kit's face itself.
        fontFamily: TYPE.family,
        position: 'fixed',
        inset: 0,
        background: COLOUR.table,
        overflowY: 'auto',
        zIndex: 45,
        padding: `14px 12px ${FLOAT_RESERVE}`,
        boxSizing: 'border-box',
      }}
    >
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <div style={{ ...TYPE.title, color: COLOUR.onDark }}>{t('tutor.title')}</div>
        <div style={{ ...SAY.quiet, color: COLOUR.onDarkSoft, marginTop: 2 }}>
          {subject !== null ? subject.name : t('tutor.lead')}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {quick.map(([key, label, question]) => (
            <KitButton
              key={key}
              data-tutor-quick={key}
              disabled={busy}
              style={{ width: 'auto', flex: '1 1 8rem' }}
              onPress={() => void ask(question)}
            >
              {label}
            </KitButton>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
          {shown.map((item, i) => {
            const answer = splitAnswer(item.raw);
            return (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  data-tutor-question=""
                  style={{
                    ...SAY.body,
                    alignSelf: 'flex-end',
                    maxWidth: '85%',
                    background: COLOUR.tableLit,
                    color: COLOUR.onDark,
                    borderRadius: 16,
                    padding: '8px 12px',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {item.question}
                </div>
                <div
                  data-tutor-answer={item.state}
                  aria-live="polite"
                  style={{
                    ...kitCardStyle,
                    ...SAY.body,
                    padding: '10px 14px',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {answer.label !== null ? (
                    <span
                      data-tutor-label={answer.label}
                      style={{
                        ...TYPE.label,
                        display: 'inline-block',
                        borderRadius: 999,
                        padding: '2px 10px',
                        marginBottom: 6,
                        ...TAG_STYLE[answer.label],
                      }}
                    >
                      {t(`tutor.tag.${answer.label}`)}
                    </span>
                  ) : null}
                  {answer.text.trim() !== '' ? <div>{answer.text}</div> : null}
                  {item.state === 'waiting' && answer.text.trim() === '' ? (
                    <div style={SAY.quiet}>{t('tutor.thinking')}</div>
                  ) : null}
                  {item.state !== 'waiting' && item.state !== 'done' && item.state !== 'ok' ? (
                    <div style={{ ...SAY.quiet, marginTop: 6 }}>{t(FAILED[item.state])}</div>
                  ) : null}
                </div>
              </div>
            );
          })}
          <div ref={end} />
        </div>

        <div style={{ ...kitCardStyle, padding: '10px 12px', marginTop: 14 }}>
          <label htmlFor="tutor-question" style={{ ...SAY.label, display: 'block' }}>
            {t('tutor.typeLabel')}
          </label>
          <textarea
            id="tutor-question"
            data-tutor-input=""
            value={draft}
            rows={2}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const q = draft;
                setDraft('');
                void ask(q);
              }
            }}
            style={{
              ...SAY.body,
              width: '100%',
              boxSizing: 'border-box',
              minHeight: 48,
              marginTop: 6,
              borderRadius: 12,
              border: `2px solid ${COLOUR.creamSunkEdge}`,
              background: COLOUR.creamLit,
              padding: '8px 10px',
              fontFamily: 'inherit',
              resize: 'vertical',
            }}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <KitButton
              kind="main"
              data-tutor-ask=""
              disabled={busy || draft.trim() === ''}
              onPress={() => {
                const q = draft;
                setDraft('');
                void ask(q);
              }}
            >
              {t('tutor.ask')}
            </KitButton>
            {shown.length > 0 ? (
              <KitButton data-tutor-again="" style={{ width: 'auto' }} onPress={startAgain}>
                {t('tutor.startAgain')}
              </KitButton>
            ) : null}
          </div>
        </div>

        <div style={{ ...SAY.quiet, color: COLOUR.onDarkSoft, marginTop: 14 }}>
          <p style={{ margin: '0 0 6px' }}>{t('tutor.disclaimer')}</p>
          <p style={{ margin: '0 0 6px' }}>{t('tutor.privacy')}</p>
          <p style={{ margin: 0 }}>{t('medical.body')}</p>
        </div>
      </div>
    </div>
  );
}
