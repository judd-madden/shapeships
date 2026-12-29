import type { ComponentType, ReactNode } from 'react';
import { getShipById } from '../../game/data/ShipDefinitions.core';
import { ShipAnimationWrapper, type ShipAnimToken } from '../../game/display/graphics/animation';
import { HoverTextLabel } from '../../game/display/shared/HoverTextLabel';
import { usePrefersReducedMotion } from '../../game/display/shared/usePrefersReducedMotion';

export type MenuShipId = 'DEF' | 'FIG' | 'ORB' | 'TAC' | 'BAT';

const ENTRY_TOKEN: ShipAnimToken = { entryNonce: 1, activationNonce: 0, stackAddNonce: 0, stackCount: 1 };

/** Written by hand; a test checks them against the ship definitions. */
const UPGRADE_RECIPES: Partial<Record<MenuShipId, string>> = {
  TAC: '1 Fighter, 2 Defenders and 3 joining lines',
  BAT: '1 Defender, 2 Fighters, 1 Orbital and 6 joining lines',
};

export function getShipTooltip(shipId: MenuShipId): ReactNode {
  const ship = getShipById(shipId);
  if (!ship) return null;
  const recipe = UPGRADE_RECIPES[shipId];
  return (
    <>
      <span className="font-black">
        {recipe ? ship.name : `${ship.totalLineCost} lines = ${ship.name}`}
      </span>
      {recipe && <><br /><em>{recipe}</em></>}
      {ship.powers.map((power) => (
        <span key={power.text}><br />{power.text}</span>
      ))}
    </>
  );
}

/** A ship on a menu page: plays its entry animation, grows on hover and shows a short tooltip. */
export function MenuShip({ shipId, graphic: Graphic, graphicClassName, entryDelayMs, className = '' }: {
  shipId: MenuShipId;
  graphic: ComponentType<{ className?: string }>;
  graphicClassName: string;
  entryDelayMs: number;
  className?: string;
}) {
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <HoverTextLabel<HTMLDivElement>
      text={getShipTooltip(shipId)}
      size="roomy"
      placement="top"
      renderTrigger={(triggerProps) => (
        <div
          {...triggerProps}
          data-catalogue-graphic-hover="1"
          className={`ss-catalogueShipSlot leading-[0] ${className}`}
        >
          <div className="ss-catalogueShipGraphic">
            <ShipAnimationWrapper
              shipDefId={shipId}
              token={prefersReducedMotion ? undefined : ENTRY_TOKEN}
              entryDelayMs={entryDelayMs}
            >
              <Graphic className={`block h-auto ${graphicClassName}`} />
            </ShipAnimationWrapper>
          </div>
        </div>
      )}
    />
  );
}
