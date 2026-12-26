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

  it('promises End turn (Win!) only when the engine will declare a win', () => {
    expect(
      willEndTurnWin({
        phase: 'command',
        turn: 16,
        maxTurn: 15,
        everInfected: true,
        invaderCount: 0,
      }),
      'WIN BUTTON MISSING WHEN ENGINE WILL WIN',
    ).toBe(true);
    // Not a turn before:
    expect(
      willEndTurnWin({
        phase: 'command',
        turn: 15,
        maxTurn: 15,
        everInfected: true,
        invaderCount: 0,
      }),
      'WIN BUTTON SHOWN A TURN TOO EARLY',
    ).toBe(false);
    // Not with an invader left:
    expect(
      willEndTurnWin({
        phase: 'command',
        turn: 16,
        maxTurn: 15,
        everInfected: true,
        invaderCount: 1,
      }),
    ).toBe(false);
    // Not outside command:
    expect(
      willEndTurnWin({
        phase: 'infection',
        turn: 16,
        maxTurn: 15,
        everInfected: true,
        invaderCount: 0,
      }),
    ).toBe(false);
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
