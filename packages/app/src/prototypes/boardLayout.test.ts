import { MODES } from '@immunity-wars/content';
import { LocalSession, MemoryStorage, poolFor, seededDice } from '@immunity-wars/session';
import { offeredActions } from '@immunity-wars/ui';
import { describe, expect, it } from 'vitest';

import {
  BUSY_PLACED,
  BUSY_WRITTEN,
  SIZE_PRESETS,
  buildLanes,
  computeLaneStatuses,
  entryDisplayLabel,
  invaderArtPath,
  laneRowWeight,
  laneStepsLeftToRight,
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

  it('orders route steps 5→1→hub and branch steps branch→1→organ(0) left-to-right', () => {
    const route = buildLanes(['heart']).find((l) => l.id === 'route:nose')!;
    const rSteps = laneStepsLeftToRight(route);
    expect(rSteps.map((s) => s.step)).toEqual([5, 4, 3, 2, 1]);
    expect(rSteps[0]?.key).toBe('route:nose:5');
    expect(rSteps[4]?.key).toBe('route:nose:1');

    const branch = buildLanes(['lungs']).find((l) => l.id === 'organ:lungs')!;
    const bSteps = laneStepsLeftToRight(branch);
    expect(bSteps.map((s) => s.step)).toEqual([3, 2, 1, 0]);
    expect(bSteps[0]?.key).toBe('organ:lungs:3');
    expect(bSteps[3]?.key).toBe('organ:lungs:0');

    // Every germ step maps to its exact box left-to-right
    for (const s of rSteps) {
      expect(locationKey({ zone: 'route', lane: 'nose', step: s.step })).toBe(s.key);
    }
    for (const s of bSteps) {
      expect(locationKey({ zone: 'branch', organ: 'lungs', step: s.step })).toBe(s.key);
    }
  });

  it('starts the busy opening alive with whole organs on BOTH 7-organ and 16-organ pools', async () => {
    for (const modeId of ['standard', 'fullBody'] as const) {
      const mode = MODES.find((m) => m.id === modeId);
      const pool = mode && mode.id !== 'standard' ? poolFor(mode.packs) : undefined;
      const s = LocalSession.createGame(
        {
          difficulty: 'normal',
          ...(pool ? { pool } : {}),
          placed: [...BUSY_PLACED],
          written: [...BUSY_WRITTEN],
        },
        {
          storage: new MemoryStorage(),
          saveId: `busy-${modeId}`,
          rails: { dice: seededDice(20261226) },
        },
      );
      await s.sendAction({ action: 'draw' });
      const g = s.getView().game;
      expect(g['won'], `${modeId} should not be won`).not.toBe(true);
      expect(g['lost'], `${modeId} should not be lost`).toBeFalsy();
      const invs = (g['invaders'] as unknown[] | undefined) ?? [];
      expect(invs.length, `${modeId} should be crowded`).toBeGreaterThanOrEqual(6);
      const organs = (g['organs'] as Record<string, { hp: number; max: number }> | undefined) ?? {};
      for (const [k, o] of Object.entries(organs)) {
        expect(o.hp, `${modeId} organ ${k} should start whole`).toBe(o.max);
      }
      s.dispose();
    }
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
      [{ zone: 'branch', organ: 'brain', step: 0 }],
      [{ zone: 'route', lane: 'nose', step: 4 }],
      { heart: { hp: 3, max: 3 }, brain: { hp: 1, max: 2 } },
      'route:gut',
    );
    expect(statuses['organ:brain']?.critical).toBe(true);
    expect(statuses['organ:brain']?.urgent).toBe(true);
    // Step 4 on a route is far from the bloodstream, NOT urgent!
    expect(statuses['route:nose']?.urgent).toBe(false);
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
