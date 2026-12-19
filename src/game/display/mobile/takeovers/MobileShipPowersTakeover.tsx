import { useLayoutEffect, useRef, useState } from 'react';
import {
  AncientEnergyNote,
  BasicShipsSection,
  SpeciesRulesHeader,
  UpgradedOrSolarSection,
} from '../../../../components/panels/SpeciesRulesPanel';
import { SecondaryNavItem } from '../../../../components/ui/primitives/navigation/SecondaryNavItem';
import { SPECIES_NAMES, type ShipPowersSpecies } from '../../shipPowers/shipPowersLayout';
import { MobileTakeoverShell } from './MobileTakeoverShell';

interface MobileShipPowersTakeoverProps {
  species: ShipPowersSpecies;
  onClose: () => void;
}

export function MobileShipPowersTakeover({ species, onClose }: MobileShipPowersTakeoverProps) {
  const [selectedSpecies, setSelectedSpecies] = useState(species.left);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const selectedName = SPECIES_NAMES[selectedSpecies];

  useLayoutEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [selectedSpecies]);

  return (
    <MobileTakeoverShell
      title="All Ship Powers"
      onClose={onClose}
      bodyRef={bodyRef}
      bodyClassName="px-[16px] pt-[8px] pb-[20px]"
    >
      <div className="@container content-stretch relative flex w-full min-w-0 max-w-[1200px] flex-col items-start gap-[32px] sm:gap-[50px] ">
        {species.left !== species.right ? (
          <div className="content-center relative flex w-full flex-wrap items-center gap-[10px] pb-[8px] md:pb-[16px] lg:pb-[24px]">
            {[species.left, species.right].map((id) => (
              <SecondaryNavItem
                key={id}
                label={SPECIES_NAMES[id]}
                selected={selectedSpecies === id}
                onClick={() => {
                  if (selectedSpecies !== id) setSelectedSpecies(id);
                }}
                className="[&_p]:text-[13.5px] sm:[&_p]:text-[18px]"
              />
            ))}
          </div>
        ) : null}
        <div className="content-stretch flex flex-col gap-[24px] sm:gap-[48px] items-start relative shrink-0 w-full">
          <SpeciesRulesHeader species={selectedName} showTagline={false} />
          {selectedName === 'Ancient' && <AncientEnergyNote />}
          <BasicShipsSection species={selectedName} />
          <UpgradedOrSolarSection species={selectedName} />
        </div>
      </div>
    </MobileTakeoverShell>
  );
}
