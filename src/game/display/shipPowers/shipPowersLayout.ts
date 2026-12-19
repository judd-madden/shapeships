import type { SpeciesName } from '../../../components/panels/SpeciesRulesPanel';
import type { ActionPanelViewModel } from '../../client/gameSession/types';
import type { SpeciesId } from '../../../components/ui/primitives/buttons/SpeciesCardButton';

export type ShipPowersSpecies = NonNullable<ActionPanelViewModel['menu']['shipPowersSpecies']>;

export const SPECIES_NAMES: Record<SpeciesId, SpeciesName> = {
  human: 'Human',
  xenite: 'Xenite',
  centaur: 'Centaur',
  ancient: 'Ancient',
};

export const COLUMN_DESIGN_WIDTH = 850;
export const COLUMN_MAX_WIDTH = 1000;
export const MIN_SPACE = 48;

export interface ShipPowersLayout {
  scale: number;
  layoutWidth: number;
  columnWidth: number;
  space: number;
}

export function computeShipPowersLayout(availableWidth: number): ShipPowersLayout | null {
  if (!Number.isFinite(availableWidth) || availableWidth <= 0) return null;

  const designWidth = 2 * COLUMN_DESIGN_WIDTH + 3 * MIN_SPACE;
  const scale = Math.min(1, availableWidth / designWidth);
  const layoutWidth = availableWidth / scale;
  const columnWidth = Math.min(COLUMN_MAX_WIDTH, (layoutWidth - 3 * MIN_SPACE) / 2);
  const space = (layoutWidth - 2 * columnWidth) / 3;

  return { scale, layoutWidth, columnWidth, space };
}
