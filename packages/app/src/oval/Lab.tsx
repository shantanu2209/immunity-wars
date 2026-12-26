/**
 * THE BOARD LAB (UAT only): the oval board by itself, from turn 1 or from a body already busy, on a deal that
 * `?deal=7` in the address plays again. The board and the game on it are `OvalPlay`, the same as in the app.
 */
import { MODES } from '@immunity-wars/content';
import {
  LocalSession,
  MemoryStorage,
  poolFor,
  seededDice,
  type ViewState,
} from '@immunity-wars/session';
import { NavHost, organDisplayName, useNav } from '@immunity-wars/ui';
import { kitAudio } from '@immunity-wars/ui/kit';
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';

import { UatReportModal } from '../UatReportModal';
import { ReportActionLog, buildUatReport, downloadUatReport } from '../uatReport';
import { Centre, Clay, OvalPlay, Over } from './OvalPlay';
import { BUSY_PLACED, BUSY_WRITTEN } from './opening';
import { OVAL_CSS } from './styles';

type Difficulty = 'training' | 'normal' | 'hard';
type Opening = 'new' | 'busy';

const dealNo = (): number =>
  Number(new URLSearchParams(location.search).get('deal') ?? 0) ||
  1 + Math.floor(Math.random() * 1e9);

/** The build a report names. */
const UAT_BUILD = import.meta.env.VITE_UAT_BUILD ?? import.meta.env.MODE;

function newGame(difficulty: Difficulty, opening: Opening): LocalSession {
  const mode = MODES.find((m) => m.id === 'fullBody');
  return LocalSession.createGame(
    {
      difficulty,
      ...(mode ? { pool: poolFor(mode.packs) } : {}),
      ...(opening === 'busy' ? { placed: [...BUSY_PLACED], written: [...BUSY_WRITTEN] } : {}),
    },
    { storage: new MemoryStorage(), saveId: 'oval-board', rails: { dice: seededDice(dealNo()) } },
  );
}

export function OvalLab(): ReactElement {
  const nav = useNav('lab', () => true);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [opening, setOpening] = useState<Opening>('new');
  const [started, setStarted] = useState(false);
  const [menu, setMenu] = useState(false);
  const [cardsOwnScreen, setCardsOwnScreen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [end, setEnd] = useState<ViewState | null>(null);
  const log = useRef(new ReportActionLog());
  const [game, setGame] = useState<{ n: number; session: LocalSession } | null>(null);

  const start = useCallback((d: Difficulty, o: Opening): void => {
    log.current.clear();
    const session = log.current.attach(newGame(d, o));
    setEnd(null);
    setGame((was) => {
      was?.session.dispose();
      return { n: (was?.n ?? 0) + 1, session };
    });
  }, []);
  useEffect(() => {
    start(difficulty, opening);
  }, [difficulty, opening, start]);

  if (!started || !game)
    return (
      <Over>
        <style>{OVAL_CSS}</style>
        <div style={{ font: '900 26px/1.15 Nunito, sans-serif' }}>The oval board</div>
        <div style={{ font: '600 15px/1.35 Nunito, sans-serif', maxWidth: 440, color: '#C9DCDD' }}>
          A whole game on it, with the whole body. The menu has the difficulty, and a busy body to
          start from.
        </div>
        <div style={{ width: 180 }}>
          <Clay
            kind="main"
            big
            hook="start"
            onPress={() => {
              kitAudio.answer('tap');
              setStarted(true);
            }}
          >
            <Centre>Play</Centre>
          </Clay>
        </div>
        <a href="/" style={{ color: '#9FC0C2', font: '700 14px Nunito, sans-serif', padding: 12 }}>
          Back to the game
        </a>
      </Over>
    );

  const now = game.session.getView().game;
  return (
    <NavHost nav={nav}>
      <OvalPlay
        key={game.n}
        session={game.session}
        onMenu={() => setMenu(true)}
        onGameEnd={setEnd}
        cardsOwnScreen={cardsOwnScreen}
      />
      {end ? (
        <Over>
          <div
            data-over={end['won'] ? 'won' : 'lost'}
            style={{
              font: '900 34px/1.1 Nunito, sans-serif',
              color: end['won'] ? '#6FE9CB' : '#F58A6E',
            }}
          >
            {end['won'] ? 'The body is safe' : 'The body is lost'}
          </div>
          <div style={{ font: '700 16px Nunito, sans-serif' }}>
            {end['won']
              ? `Cleared on turn ${String(end['turn'])}`
              : `${organDisplayName(String((end['lost'] as { organ?: string } | null)?.organ ?? 'brain'))} failed on turn ${String(end['turn'])}`}
          </div>
          <div style={{ width: 220 }}>
            <Clay kind="main" big hook="again" onPress={() => start(difficulty, opening)}>
              <Centre>Play it again</Centre>
            </Clay>
          </div>
        </Over>
      ) : null}
      {menu ? (
        <Over>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px 12px',
              width: 'min(440px, 92vw)',
            }}
          >
            <Pick
              title="Game"
              now={opening}
              all={{ new: 'From turn 1', busy: 'A busy body' }}
              set={setOpening}
            />
            <Pick
              title="Difficulty"
              now={difficulty}
              all={{ training: 'Easy', normal: 'Normal', hard: 'Hard' }}
              set={setDifficulty}
            />
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <div style={{ width: 190 }}>
              <Clay kind="rest" hook="cards" onPress={() => setCardsOwnScreen(!cardsOwnScreen)}>
                <span style={{ fontSize: 13.5 }}>
                  New cards: {cardsOwnScreen ? 'own screen' : 'beside the board'}
                </span>
              </Clay>
            </div>
            <div style={{ width: 140 }}>
              <Clay
                kind="rest"
                hook="report"
                onPress={() => {
                  setMenu(false);
                  setReporting(true);
                }}
              >
                <Centre>Report issue</Centre>
              </Clay>
            </div>
            <div style={{ width: 130 }}>
              <Clay
                kind="rest"
                hook="restart"
                onPress={() => {
                  setMenu(false);
                  start(difficulty, opening);
                }}
              >
                <Centre>Start again</Centre>
              </Clay>
            </div>
            <div style={{ width: 130 }}>
              <Clay
                kind="main"
                hook="close"
                onPress={() => {
                  kitAudio.answer('tap');
                  setMenu(false);
                }}
              >
                <Centre>Play</Centre>
              </Clay>
            </div>
          </div>
        </Over>
      ) : null}
      {reporting ? (
        <UatReportModal
          build={UAT_BUILD}
          screen="oval"
          turn={Number(now['turn'] ?? 0)}
          phase={String(now['phase'] ?? 'none')}
          actionCount={log.current.list().length}
          onCancel={() => setReporting(false)}
          onDownload={(text) => {
            downloadUatReport(
              buildUatReport({
                session: game.session,
                view: now,
                build: UAT_BUILD,
                screen: 'oval',
                note: text,
                actions: log.current.list(),
                viewport: `${String(window.innerWidth)}x${String(window.innerHeight)}`,
              }),
            );
            setReporting(false);
          }}
        />
      ) : null}
    </NavHost>
  );
}

function Pick<T extends string>({
  title,
  now,
  all,
  set,
}: {
  title: string;
  now: T;
  all: Readonly<Record<T, string>>;
  set: (v: T) => void;
}): ReactElement {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ font: '800 13px Nunito, sans-serif', color: '#9FC0C2' }}>{title}</div>
      {(Object.keys(all) as T[]).map((k) => (
        <button
          key={k}
          type="button"
          data-pick={k}
          aria-pressed={now === k}
          onClick={() => {
            kitAudio.answer('tap');
            set(k);
          }}
          style={{
            minHeight: 44,
            border: 0,
            borderRadius: 13,
            background: now === k ? 'linear-gradient(#7BECD1, #5ADFC0)' : '#F4E3C3',
            color: '#2C2233',
            font: '900 15px Nunito, sans-serif',
          }}
        >
          {all[k]}
        </button>
      ))}
    </div>
  );
}
