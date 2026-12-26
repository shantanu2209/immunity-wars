import { describe, expect, it } from 'vitest';

import {
  SIZE_PRESETS,
  buildLanes,
  computeLaneStatuses,
  entryDisplayLabel,
  laneRowWeight,
  locationKey,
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
