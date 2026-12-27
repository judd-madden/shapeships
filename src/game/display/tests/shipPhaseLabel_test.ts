import { describe, expect, it } from 'vitest';
import { SHIP_DEFINITIONS_CORE, getShipById } from '../../data/ShipDefinitions.core';
import { getShipPhaseLabel, getShipPowerTimingIconKind } from '../../data/ShipPowerPresentation';

describe('ship card phase label', () => {
  it('shows the Drawing timing as BUILDING', () => {
    expect(getShipPhaseLabel(getShipById('CAR')!.powers)).toBe('BUILDING');
    expect(getShipPhaseLabel(getShipById('FRI')!.powers)).toBe('BUILDING, AUTOMATIC');
  });

  it('never shows players the internal timing name', () => {
    const labels = SHIP_DEFINITIONS_CORE.map((ship) => getShipPhaseLabel(ship.powers));
    expect(labels.filter((label) => label.includes('DRAWING'))).toEqual([]);
    expect(labels.filter((label) => label.includes('BUILDING'))).toHaveLength(7);
  });

  it('keeps the internal timing and its icon', () => {
    expect(getShipById('CAR')!.powers[0].subphase).toBe('Drawing');
    expect(getShipPowerTimingIconKind('Drawing')).toBe('drawing');
  });
});
