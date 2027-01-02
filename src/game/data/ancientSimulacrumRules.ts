import { isShipDefId } from './ShipDefinitions.core';
import { getShipDefinitionById } from './ShipDefinitions.engine';
import { ShipType, Species } from '../types/ShipTypes.engine';

/** Client copy of the server's Simulacrum rule. The server always decides. */
export const SIMULACRUM_COPIES = 2;
const SIMULACRUM_EXTRA_BLUE = 1;

/** Must match the sentence in Simulacrum's extraRules, in ShipDefinitions.json.ts. */
export const ANCIENT_SHIPS_CANNOT_BE_COPIED = 'Ancient ships cannot be copied.';

/** Blue Energy to copy this ship, or null if Simulacrum can't copy it. */
export function getSimulacrumBlueCost(shipDefId: string): number | null {
  const definition = isShipDefId(shipDefId) ? getShipDefinitionById(shipDefId) : undefined;
  const lineCost = definition?.basicCost?.totalLines;
  return definition?.type === ShipType.BASIC &&
    definition.species !== Species.ANCIENT &&
    typeof lineCost === 'number' && Number.isInteger(lineCost) && lineCost > 0
    ? lineCost + SIMULACRUM_EXTRA_BLUE
    : null;
}
