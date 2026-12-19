export const MISSION_MAP_ZOOM_DESIGN_WIDTH = 1040;

export function computeMissionMapZoom(availableWidth: number): number | null {
  const width = Math.floor(availableWidth);
  return Number.isFinite(width) && width > 0 ? width / MISSION_MAP_ZOOM_DESIGN_WIDTH : null;
}
