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

export function isShipPowersButtonShown(phaseKey?: string): boolean {
  return typeof phaseKey === 'string' && !phaseKey.startsWith('setup.');
}

export function computeShipPowersTop({ rowTop, slot, hud }: {
  rowTop: number;
  slot: { top: number; height: number } | null;
  hud: { top: number; firstTrackHeight: number } | null;
}): number | null {
  if (!Number.isFinite(rowTop)) return null;
  if (slot && (!Number.isFinite(slot.height) || slot.height < 0)) return null;

  let top: number;
  if (slot && slot.height > 0) {
    top = slot.top - rowTop + 4;
  } else {
    if (!hud || !Number.isFinite(hud.firstTrackHeight) || hud.firstTrackHeight <= 0) return null;
    top = hud.top - rowTop + hud.firstTrackHeight + 8;
  }
  return Number.isFinite(top) && top >= 0 ? top : null;
}

export interface ShipPowersPointerPress {
  clientX: number;
  clientY: number;
  startedOnScrollbar: boolean;
  movedBeyondThreshold?: boolean;
}

export function shouldCloseShipPowersOnClick(
  press: ShipPowersPointerPress | null,
  click: { clientX: number; clientY: number },
): boolean {
  return press !== null &&
    !press.startedOnScrollbar &&
    !press.movedBeyondThreshold &&
    Math.hypot(click.clientX - press.clientX, click.clientY - press.clientY) <= 5;
}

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
