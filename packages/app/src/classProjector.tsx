/**
 * THE TEACHER'S PROJECTOR, WIRED (the school pilot, 15 December 2026): opens and ends the class
 * through `Classroom`, and reads its totals every few seconds while the screen is up. The drawing is
 * `ClassProjectorScreen`'s.
 */
import { ClassProjectorScreen, type ClassTotalsView } from '@immunity-wars/ui';
import { useEffect, useState, type ReactElement } from 'react';

import type { Classroom } from './classroom';

/** How often the projector reads the totals. A room of phones does not need more. */
export const POLL_MS = 2500;

export function ClassProjector({
  classroom,
  chapters,
}: {
  classroom: Classroom;
  chapters: readonly { id: string }[];
}): ReactElement {
  const [code, setCode] = useState<string | null>(classroom.teaching?.code ?? null);
  const [totals, setTotals] = useState<ClassTotalsView | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (code === null) return undefined;
    let live = true;
    const read = (): void => {
      void classroom.totals(code).then((got) => {
        if (!live) return;
        if (got === 'gone') {
          // Not open and not kept: a code mistyped, or a class from long ago.
          if (classroom.teaching?.code === code) classroom.forgetTeaching();
          setCode(null);
          setTotals(null);
          setFailed(true);
          return;
        }
        setFailed(got === null);
        if (got !== null) setTotals(got);
      });
    };
    read();
    const every = setInterval(read, POLL_MS);
    return () => {
      live = false;
      clearInterval(every);
    };
  }, [classroom, code]);

  return (
    <ClassProjectorScreen
      code={code}
      totals={totals}
      busy={busy}
      failed={failed}
      chapters={chapters}
      onOpen={() => {
        setBusy(true);
        void classroom.open().then((opened) => {
          setBusy(false);
          setFailed(opened === null);
          if (opened !== null) {
            setTotals(null);
            setCode(opened.code);
          }
        });
      }}
      onEnd={() => {
        setBusy(true);
        void classroom.end().then((ok) => {
          setBusy(false);
          setFailed(!ok);
          // The code stays on screen: its final totals are now the kept ones, read as before.
        });
      }}
      onLook={(c) => {
        setFailed(false);
        setTotals(null);
        setCode(c);
      }}
    />
  );
}
