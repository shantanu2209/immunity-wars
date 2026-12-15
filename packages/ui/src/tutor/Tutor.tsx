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
 * WHAT IT KEEPS: one conversation, in memory, until Start again or the page is closed.
 *
 * It is a chat, as Shantanu asked: a tab of the game's messages, beside the system's and the
 * table's. And it opens over the game from a pathogen's card and a cell's card ("Ask the AI tutor
 * about this", so Explain, Why and Quiz me are about that card), from the game's menu and from the
 * title. Every way in shows the same conversation.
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

interface Shown {
  question: string;
  raw: string;
  state: 'waiting' | 'done' | TutorOutcome;
}

/** The one conversation, shared by the messages' tutor tab and the layer a card opens. */
interface Chat {
  shown: readonly Shown[];
  busy: boolean;
  ask: (text: string) => void;
  startAgain: () => void;
}

const TutorContext = createContext<Open | null>(null);
const ChatContext = createContext<Chat | null>(null);

/** Opens the tutor; null where the build has none, which is every build but UAT's. */
export function useTutor(): Open | null {
  return useContext(TutorContext);
}

function useConversation(transport: TutorTransport | null): Chat {
  const [shown, setShown] = useState<readonly Shown[]>([]);
  const history = useRef<TutorTurn[]>([]);
  const abort = useRef<AbortController | null>(null);
  const busy = shown.some((s) => s.state === 'waiting');
  useEffect(() => () => abort.current?.abort(), []);

  const ask = useCallback(
    (text: string) => {
      const question = text.trim();
      if (!question || busy || transport === null) return;
      const messages: TutorTurn[] = [...history.current, { role: 'user', content: question }];
      const at = shown.length;
      setShown((s) => [...s, { question, raw: '', state: 'waiting' }]);
      const controller = new AbortController();
      abort.current = controller;
      let raw = '';
      const update = (patch: Partial<Shown>): void =>
        setShown((s) => s.map((item, i) => (i === at ? { ...item, ...patch } : item)));
      void (async () => {
        let outcome: TutorOutcome;
        try {
          outcome = await transport.ask(
            currentLocale(),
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
      })();
    },
    [busy, shown.length, transport],
  );

  const startAgain = useCallback(() => {
    abort.current?.abort();
    history.current = [];
    setShown([]);
  }, []);

  return { shown, busy, ask, startAgain };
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
  const chat = useConversation(transport);
  if (transport === null) return <>{children}</>;
  return (
    <TutorContext.Provider value={openTutor}>
      <ChatContext.Provider value={chat}>
        {children}
        {open !== null
          ? createPortal(
              <TutorPanel subject={open.subject} onClose={() => setOpen(null)} />,
              document.body,
            )
          : null}
      </ChatContext.Provider>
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

/** The layer a card, the menu or the title opens: the chat over the whole game. */
function TutorPanel({
  subject,
  onClose,
}: {
  subject: TutorSubject | null;
  onClose: () => void;
}): ReactElement {
  // The back gesture and the floating close shut it, as every layer is shut.
  useNavLayer('tutor', true, onClose);
  const layer = useRef<HTMLDivElement | null>(null);
  useModal(layer);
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
        <TutorChat subject={subject} onDark />
      </div>
    </div>
  );
}

/**
 * THE CHAT ITSELF: starting questions, the conversation, a box to type in, and the notices. In the
 * layer above, on the table; and as the tutor's tab of the game's messages, on cream (`onDark`
 * false). Null where the build has no tutor.
 */
export function TutorChat({
  subject = null,
  onDark = false,
}: {
  subject?: TutorSubject | null;
  onDark?: boolean;
}): ReactElement | null {
  const chat = useContext(ChatContext);
  const [draft, setDraft] = useState('');
  const end = useRef<HTMLDivElement | null>(null);
  const shown = chat?.shown;
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'nearest' });
  }, [shown]);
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
  if (chat === null) return null;
  const { busy, ask, startAgain } = chat;
  const send = (): void => {
    const q = draft;
    setDraft('');
    ask(q);
  };
  const quiet: CSSProperties = onDark ? { ...SAY.quiet, color: COLOUR.onDarkSoft } : SAY.quiet;

  return (
    <div data-tutor-chat="">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        {quick.map(([key, label, question]) => (
          <KitButton
            key={key}
            data-tutor-quick={key}
            disabled={busy}
            style={{ width: 'auto', flex: '1 1 8rem' }}
            onPress={() => ask(question)}
          >
            {label}
          </KitButton>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
        {chat.shown.map((item, i) => {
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
              send();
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
            onPress={send}
          >
            {t('tutor.ask')}
          </KitButton>
          {chat.shown.length > 0 ? (
            <KitButton data-tutor-again="" style={{ width: 'auto' }} onPress={startAgain}>
              {t('tutor.startAgain')}
            </KitButton>
          ) : null}
        </div>
      </div>

      <div style={{ ...quiet, marginTop: 14 }}>
        <p style={{ margin: '0 0 6px' }}>{t('tutor.disclaimer')}</p>
        <p style={{ margin: '0 0 6px' }}>{t('tutor.privacy')}</p>
        <p style={{ margin: 0 }}>{t('medical.body')}</p>
      </div>
    </div>
  );
}
