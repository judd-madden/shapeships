import { useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { MenuButton } from '../ui/primitives/buttons/MenuButton';
import { Dice } from '../ui/primitives/dice/Dice';
import { getShipById } from '../../game/data/ShipDefinitions.core';
import { ShipAnimationWrapper, type ShipAnimToken } from '../../game/display/graphics/animation';
import { HoverTextLabel } from '../../game/display/shared/HoverTextLabel';
import { usePrefersReducedMotion } from '../../game/display/shared/usePrefersReducedMotion';
import { DefenderShip, FighterShip, TacticalCruiserShip } from '../../graphics/human/assets';
import { WelcomeSpeciesIllustration } from '../../graphics/welcome/WelcomeSpeciesIllustration';
import { useWelcomeLayout, type WelcomeLayout } from './welcome/useWelcomeLayout';

/** Set to true once the tutorial exists. While false, the button isn't rendered. */
export const PLAY_TUTORIAL_ENABLED: boolean = false;

type DiceFace = 1 | 2 | 3 | 4 | 5 | 6;
type WelcomeShipId = 'DEF' | 'FIG' | 'TAC';

const ENTRY_TOKEN: ShipAnimToken = { entryNonce: 1, activationNonce: 0, stackAddNonce: 0, stackCount: 1 };

const SPECIES_TILES = [
  { name: 'Human', text: 'Geometric ships.', side: 'left', fallback: 'top', position: 'left-0 top-0' },
  { name: 'Xenite', text: 'Letter-based ships.', side: 'right', fallback: 'top', position: 'right-0 top-0' },
  { name: 'Centaur', text: 'Circular ships.', side: 'left', fallback: 'bottom', position: 'bottom-0 left-0' },
  { name: 'Ancient', text: 'Glyphs and Solar Powers.', side: 'right', fallback: 'bottom', position: 'bottom-0 right-0' },
] as const;

/**
 * --g is the Tactical Cruiser's width; every graphic is sized from it.
 * On desktop it follows the window height, so the whole page fits without scrolling.
 */
function getDesktopSizes(layout: WelcomeLayout, hasButton: boolean): CSSProperties | undefined {
  if (layout === 'stacked') return undefined;
  const sizes = layout === 'row'
    ? {
        '--g': `clamp(92px, min(17cqw, 100vh - ${hasButton ? 640 : 545}px), 172px)`,
        '--gap': hasButton ? '32px' : '48px',
      }
    : {
        '--g': `clamp(96px, (100vh - ${hasButton ? 714 : 634}px) / 1.9, 172px)`,
        '--gap': hasButton
          ? 'clamp(24px, (100vh - 990px) / 3, 56px)'
          : 'clamp(32px, (100vh - 900px) / 2, 64px)',
      };
  return sizes as CSSProperties;
}

const LAYOUT_CLASSES: Record<WelcomeLayout, { section: string; heading: string; grid: string; step: string; label: string }> = {
  stacked: {
    section: '[--g:80px] [--gap:24px] md:[--g:172px] md:[--gap:48px]',
    heading: 'mb-[32px] md:mb-[56px]',
    grid: 'max-w-[360px] grid-cols-2 gap-x-[8px] gap-y-[var(--gap)] md:max-w-[664px] md:gap-x-[64px]',
    step: 'gap-[8px] md:gap-[16px]',
    label: 'text-[15px] min-[390px]:text-[16px] md:text-[26px]',
  },
  row: {
    section: '',
    heading: 'mb-[var(--gap)]',
    grid: 'max-w-[1100px] grid-cols-4 gap-x-[12px]',
    step: 'gap-[14px]',
    label: 'text-[clamp(16px,2.1cqw,24px)]',
  },
  large: {
    section: '',
    heading: 'mb-[var(--gap)]',
    grid: 'grid-cols-[400px_400px] justify-center gap-x-[8px] gap-y-[var(--gap)]',
    step: 'gap-[12px]',
    label: 'text-[clamp(28px,(100vh_-_780px)/10,36px)]',
  },
};

export function getShipTooltip(shipId: WelcomeShipId): ReactNode {
  const ship = getShipById(shipId);
  if (!ship) return null;
  return (
    <>
      <span className="font-black">
        {shipId === 'TAC' ? ship.name : `${ship.totalLineCost} lines = ${ship.name}`}
      </span>
      {shipId === 'TAC' && <><br /><em>1 Fighter, 2 Defenders and 3 joining lines</em></>}
      <br />
      {ship.powers[0]?.text}
    </>
  );
}

function WelcomeShip({ shipId, graphic: Graphic, graphicClassName, entryDelayMs, className = '' }: {
  shipId: WelcomeShipId;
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

interface WelcomePanelProps {
  showPlayTutorial?: boolean;
  onPlayTutorial?: () => void;
}

export function WelcomePanel({ showPlayTutorial = PLAY_TUTORIAL_ENABLED, onPlayTutorial }: WelcomePanelProps) {
  const [face] = useState<DiceFace>(() => (Math.floor(Math.random() * 6) + 1) as DiceFace);
  const prefersReducedMotion = usePrefersReducedMotion();
  const layout = useWelcomeLayout();
  const isRow = layout === 'row';
  const classes = LAYOUT_CLASSES[layout];
  const stepClass = `flex flex-col items-center ${classes.step}`;
  const labelClass = `font-normal leading-[1.2] ${classes.label}`;
  const tallGraphicClass = 'flex h-[calc(var(--g)*1.006)] items-center justify-center';
  const shipGraphicClass = isRow ? tallGraphicClass : 'flex h-[calc(var(--g)*0.89)] items-center justify-center';

  return (
    <section
      aria-label="Welcome"
      style={getDesktopSizes(layout, showPlayTutorial)}
      className={`flex w-full flex-col items-center text-center text-shapeships-white [container-type:inline-size] max-md:my-auto max-md:shrink-0 ${classes.section}`}
    >
      <h2 className={`text-[34px] font-black italic leading-[0.9] min-[400px]:text-[70px] md:text-[clamp(64px,11cqw,106px)] ${classes.heading}`}>
        Our galaxy at war!
      </h2>
      <div className={`grid w-full ${classes.grid}`}>
        <div className={stepClass}>
          <div aria-hidden="true" className={tallGraphicClass}>
            <div className="relative size-[calc(var(--g)*0.96)]">
              <WelcomeSpeciesIllustration className="size-full" />
              {SPECIES_TILES.map((tile) => (
                <HoverTextLabel<HTMLDivElement>
                  key={tile.name}
                  text={<><span className="font-black">{tile.name}:</span> {tile.text}</>}
                  size="roomy"
                  placement={isRow ? 'top' : tile.side}
                  fallbackPlacement={tile.fallback}
                  renderTrigger={(triggerProps) => (
                    <div {...triggerProps} className={`absolute size-1/2 ${tile.position}`} />
                  )}
                />
              ))}
            </div>
          </div>
          <p className={labelClass}>Choose your species</p>
        </div>
        <div className={stepClass}>
          <div aria-hidden="true" className={tallGraphicClass}>
            <div className="relative size-[calc(var(--g)*1.006)]">
              {/* The die's visible face at its enlarged size, so the label clears it. */}
              <HoverTextLabel<HTMLDivElement>
                text={<>Each turn the dice is rolled.<br />This gives lines to both players.</>}
                size="roomy"
                placement={isRow ? 'top' : 'right'}
                renderTrigger={(triggerProps) => (
                  <div {...triggerProps} className="peer absolute inset-[2.5%] z-10" />
                )}
              />
              <div className="size-full transition-transform duration-[80ms] ease-out peer-hover:scale-105">
                <Dice
                  value={face}
                  animateOnMount={!prefersReducedMotion}
                  animateKey="welcome-mount"
                  rollSpin={false}
                  className="size-full!"
                />
              </div>
            </div>
          </div>
          <p className={labelClass}>The dice makes lines</p>
        </div>
        <div className={stepClass}>
          <div aria-hidden="true" className={shipGraphicClass}>
            {/* Same sizes and spacing as the original combined artwork, with the Fighter centred. */}
            <div className="relative h-[calc(var(--g)*0.8892)] w-[calc(var(--g)*0.9893)]">
              <WelcomeShip shipId="FIG" graphic={FighterShip} graphicClassName="w-[calc(var(--g)*0.4021)]" entryDelayMs={0} className="absolute left-[calc(var(--g)*0.2936)] top-0" />
              <WelcomeShip shipId="DEF" graphic={DefenderShip} graphicClassName="w-[calc(var(--g)*0.4021)]" entryDelayMs={200} className="absolute bottom-0 left-0" />
              <WelcomeShip shipId="DEF" graphic={DefenderShip} graphicClassName="w-[calc(var(--g)*0.4021)]" entryDelayMs={340} className="absolute bottom-0 right-0" />
            </div>
          </div>
          <p className={labelClass}>Lines make ships</p>
        </div>
        <div className={stepClass}>
          <div aria-hidden="true" className={shipGraphicClass}>
            <WelcomeShip shipId="TAC" graphic={TacticalCruiserShip} graphicClassName="w-[var(--g)]" entryDelayMs={700} />
          </div>
          <p className={labelClass}>Ships make bigger ships</p>
        </div>
      </div>
      {showPlayTutorial && (
        <MenuButton variant="join" active onClick={onPlayTutorial} className="mt-[var(--gap)]">
          PLAY TUTORIAL
        </MenuButton>
      )}
    </section>
  );
}
