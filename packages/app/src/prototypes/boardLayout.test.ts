import { LocalSession, MemoryStorage, seededDice } from '@immunity-wars/session';
import { offeredActions } from '@immunity-wars/ui';
import { describe, expect, it } from 'vitest';

import {
  SIZE_PRESETS,
  buildLanes,
  computeLaneStatuses,
  entryDisplayLabel,
  invaderArtPath,
  laneRowWeight,
  locationKey,
  nextPhaseButton,
} from './boardLayout';

describe('boardLayout helpers', () => {
  it('builds 22 lanes for the full 16-organ body and renames gut/blood entries', () => {
    const organs = [
      'heart',
      'lungs',
      'liver',
      'marrow',
      'brain',
      'spleen',
      'kidneys',
      'skin',
      'gut',
      'tract',
      'eyes',
      'bones',
      'mouth',
      'ears',
      'muscles',
      'throat',
    ];
    const lanes = buildLanes(organs);
    expect(lanes).toHaveLength(22);
    expect(entryDisplayLabel('gut')).toBe('Swallowed');
    expect(entryDisplayLabel('blood')).toBe('Bloodstream');
    expect(locationKey({ zone: 'route', lane: 'nose', step: 2 })).toBe('route:nose:2');
    expect(locationKey({ zone: 'branch', organ: 'brain', step: 1 })).toBe('organ:brain:1');
    expect(locationKey({ zone: 'hub' })).toBe('hub');
  });

  it('maps real engine phases to the right lab button (draw -> beginCommand -> endCommand)', () => {
    expect(nextPhaseButton('infection', false)?.action).toBe('draw');
    expect(nextPhaseButton('infection', true)?.action).toBe('beginCommand');
    expect(nextPhaseButton('command', false)?.action).toBe('endCommand');
    expect(nextPhaseButton('command', true)?.action).toBe('endCommand');
    expect(nextPhaseButton('ended', false)).toBeNull();
  });

  it('plays a complete real turn through the lab buttons and offeredActions', async () => {
    const session = LocalSession.createGame(
      { difficulty: 'normal' },
      { storage: new MemoryStorage(), saveId: 'turn-test', rails: { dice: seededDice(20261226) } },
    );

    // 1. Draw
    const b1 = nextPhaseButton(
      String(session.getView().game['phase']),
      session.getView().game['drawn'] !== null,
    );
    expect(b1?.action).toBe('draw');
    expect((await session.sendAction({ action: b1!.action })).ok).toBe(true);
    expect(session.getView().game['phase']).toBe('infection');
    expect(session.getView().game['drawn']).not.toBeNull();

    // 2. Begin command
    const b2 = nextPhaseButton(
      String(session.getView().game['phase']),
      session.getView().game['drawn'] !== null,
    );
    expect(b2?.action).toBe('beginCommand');
    expect((await session.sendAction({ action: b2!.action })).ok).toBe(true);
    expect(session.getView().game['phase']).toBe('command');

    // 3. Select a cell and make a legal move from offeredActions
    session.setSelection({ cell: 'macrophage', family: null, resident: null });
    const move = offeredActions(session.getView()).board.find(
      (o) => o.kind === 'move' || o.kind === 'hop',
    );
    expect(move).toBeDefined();
    expect((await session.sendAction(move!.params)).ok).toBe(true);

    // 4. End command advances to turn 2 infection
    const b3 = nextPhaseButton(
      String(session.getView().game['phase']),
      session.getView().game['drawn'] !== null,
    );
    expect(b3?.action).toBe('endCommand');
    expect((await session.sendAction({ action: b3!.action })).ok).toBe(true);
    expect(Number(session.getView().game['turn'])).toBe(2);
    expect(session.getView().game['phase']).toBe('infection');

    session.dispose();
  });

  it('reaches a crowded ~turn 7 opening deterministically across replays', async () => {
    const run = async (): Promise<number> => {
      const s = LocalSession.createGame(
        { difficulty: 'normal' },
        { storage: new MemoryStorage(), saveId: 't7', rails: { dice: seededDice(20261226) } },
      );
      for (let guard = 0; guard < 24 && Number(s.getView().game['turn']) < 7; guard += 1) {
        const g = s.getView().game;
        const btn = nextPhaseButton(String(g['phase']), g['drawn'] !== null);
        if (!btn) break;
        await s.sendAction({ action: btn.action });
      }
      const g = s.getView().game;
      const count = Array.isArray(g['invaders']) ? g['invaders'].length : 0;
      s.dispose();
      return count;
    };
    const a = await run();
    const b = await run();
    expect(a).toBe(b);
    expect(a).toBeGreaterThanOrEqual(2);
  });

  it('maps diseases to real clay board artwork paths', () => {
    expect(invaderArtPath('virus', 'Influenza', false, false)).toBe(
      '/art/clay/board/virus-ENV@3x.webp',
    );
    expect(invaderArtPath('virus', 'Influenza', true, false)).toBe(
      '/art/clay/board/unknown@3x.webp',
    );
    expect(invaderArtPath('toxin', 'Anthrax toxin', false, false)).toBe(
      '/art/clay/board/toxin-TOX@3x.webp',
    );
  });

  it('expands selected, urgent, and occupied lanes over quiet lanes', () => {
    const lanes = buildLanes(['heart', 'brain']);
    const statuses = computeLaneStatuses(
      lanes,
      [{ zone: 'branch', organ: 'brain', step: 2 }],
      [{ zone: 'route', lane: 'nose', step: 1 }],
      { heart: { hp: 3, max: 3 }, brain: { hp: 1, max: 2 } },
      'route:gut',
    );
    expect(statuses['organ:brain']?.critical).toBe(true);
    expect(statuses['organ:brain']?.urgent).toBe(true);
    expect(statuses['route:nose']?.busy).toBe(true);
    expect(statuses['organ:heart']?.busy).toBe(false);

    expect(laneRowWeight('route:gut', statuses['route:gut'], 'route:gut')).toBeGreaterThan(
      laneRowWeight('organ:brain', statuses['organ:brain'], 'route:gut'),
    );
    expect(laneRowWeight('organ:brain', statuses['organ:brain'], 'route:gut')).toBeGreaterThan(
      laneRowWeight('route:nose', statuses['route:nose'], 'route:gut'),
    );
    expect(laneRowWeight('route:nose', statuses['route:nose'], 'route:gut')).toBeGreaterThan(
      laneRowWeight('organ:heart', statuses['organ:heart'], 'route:gut'),
    );
  });

  it('includes the 697x274 S25 Chrome landscape floor preset', () => {
    const floor = SIZE_PRESETS.find((p) => p.id === 's25-274');
    expect(floor?.width).toBe(697);
    expect(floor?.height).toBe(274);
  });
});
