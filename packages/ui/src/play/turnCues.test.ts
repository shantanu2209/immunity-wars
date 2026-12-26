import { LocalSession, MemoryStorage } from '@immunity-wars/session';
import { describe, expect, it } from 'vitest';

import { t } from '../i18n';
import { entryDisplayName, organDisplayName, routeDisplayName } from '../names';
import { apShownFor, willEndTurnWin } from './turnCues';

describe('PR #289 turn cues and entry labels', () => {
  it('shows next turn Action Points on cards after spending all AP', () => {
    expect(
      apShownFor({ planOpen: true, arrivalsOpen: false, apNext: 5, apCurrent: 0 }),
      'AP ON CARDS READ ZERO INSTEAD OF NEXT TURN POOL',
    ).toBe(5);
    expect(
      apShownFor({ planOpen: false, arrivalsOpen: true, apNext: 4, apCurrent: 0 }),
      'AP ON ARRIVALS READ ZERO INSTEAD OF NEXT TURN POOL',
    ).toBe(4);
    expect(apShownFor({ planOpen: false, arrivalsOpen: false, apNext: 5, apCurrent: 0 })).toBe(0);
  });

  it('promises End turn (Win!) from a real LocalSession ViewState only when the engine will win', async () => {
    const base = LocalSession.createGame(
      { difficulty: 'normal' },
      { storage: new MemoryStorage(), saveId: 'win-cue' },
    );
    await base.sendAction({ action: 'draw' });
    await base.sendAction({ action: 'beginCommand' });
    const rawView = base.getView().game;
    const maxTurn = Number(rawView['maxTurn']);
    expect(maxTurn).toBeGreaterThan(0);
    // Confirm the view never carries everInfected (the bug caught in second review).
    expect('everInfected' in rawView).toBe(false);

    // Clear board past maxTurn -> true (using real ViewState keys only)
    expect(
      willEndTurnWin({ ...rawView, turn: maxTurn + 1, invaders: [] }),
      'WIN BUTTON MISSING WHEN ENGINE WILL WIN',
    ).toBe(true);
    // Not a turn before:
    expect(
      willEndTurnWin({ ...rawView, turn: maxTurn, invaders: [] }),
      'WIN BUTTON SHOWN A TURN TOO EARLY',
    ).toBe(false);
    // Not with an invader left:
    expect(willEndTurnWin({ ...rawView, turn: maxTurn + 1, invaders: [{ id: 'x' }] })).toBe(false);
    // Not outside command:
    expect(
      willEndTurnWin({ ...rawView, phase: 'infection', turn: maxTurn + 1, invaders: [] }),
    ).toBe(false);
    base.dispose();
  });

  it('names Gut and Blood entry coins apart from the organ and bloodstream', () => {
    expect(entryDisplayName('gut'), 'GUT ENTRY LABEL MATCHES PLAIN ORGAN NAME').not.toBe(
      organDisplayName('gut'),
    );
    expect(entryDisplayName('blood'), 'BLOOD ENTRY LABEL MATCHES PLAIN ROUTE NAME').not.toBe(
      routeDisplayName('blood'),
    );
    expect(entryDisplayName('nose')).toBe(routeDisplayName('nose'));
    expect(t('play.endTurnWin').startsWith(t('play.endCommand'))).toBe(true);
  });
});
