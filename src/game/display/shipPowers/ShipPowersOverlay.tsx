import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import {
  AncientEnergyNote,
  BasicShipsSection,
  SpeciesRulesHeader,
  UpgradedOrSolarSection,
} from '../../../components/panels/SpeciesRulesPanel';
import { CloseIcon } from '../../../components/ui/primitives/icons/CloseIcon';
import { useOverlayClickToClose } from '../../../components/ui/overlay/overlayClickToClose';
import {
  computeShipPowersLayout,
  computeShipPowersTop,
  SPECIES_NAMES,
  type ShipPowersLayout,
  type ShipPowersSpecies,
} from './shipPowersLayout';

interface ShipPowersContentProps {
  species: ShipPowersSpecies;
  layout: ShipPowersLayout;
}

function columnStyles(layout: ShipPowersLayout): CSSProperties {
  return {
    width: layout.layoutWidth,
    zoom: layout.scale,
    gridTemplateColumns: `${layout.columnWidth}px ${layout.columnWidth}px`,
    columnGap: layout.space,
    paddingLeft: layout.space,
    paddingRight: layout.space,
  };
}

export function ShipPowersHeadingStrip({ species, layout }: ShipPowersContentProps) {
  return (
    <div className="flex min-h-[74px] shrink-0 flex-col justify-end">
      <div className="grid items-end pt-[40px] pb-[20px]" style={columnStyles(layout)}>
        <SpeciesRulesHeader species={SPECIES_NAMES[species.left]} showTagline={false} />
        {species.left !== species.right ? (
          <SpeciesRulesHeader species={SPECIES_NAMES[species.right]} showTagline={false} />
        ) : null}
      </div>
    </div>
  );
}

export function ShipPowersBodyContent({ species, layout }: ShipPowersContentProps) {
  const sameSpecies = species.left === species.right;
  const left = SPECIES_NAMES[species.left];
  const right = SPECIES_NAMES[species.right];

  return (
    <div className="grid items-start pt-[8px] pb-[48px]" style={columnStyles(layout)}>
      <div data-ship-powers-column="left" className="flex min-w-0 flex-col gap-[24px] sm:gap-[48px]">
        <BasicShipsSection species={left} />
        {!sameSpecies ? (
          <>
            {left === 'Ancient' && <AncientEnergyNote />}
            <UpgradedOrSolarSection species={left} />
          </>
        ) : null}
      </div>
      <div data-ship-powers-column="right" className="flex min-w-0 flex-col gap-[24px] sm:gap-[48px]">
        {!sameSpecies && <BasicShipsSection species={right} />}
        {right === 'Ancient' && <AncientEnergyNote />}
        <UpgradedOrSolarSection species={right} />
      </div>
    </div>
  );
}

interface ShipPowersOverlayProps {
  species: ShipPowersSpecies;
  rowRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
}

type Measurements = { top: number | null; availableWidth: number | null };

export function ShipPowersOverlay({ species, rowRef, onClose }: ShipPowersOverlayProps) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const didFocusCloseRef = useRef(false);
  const measurementsRef = useRef<Measurements>({ top: null, availableWidth: null });
  const [measurements, setMeasurements] = useState(measurementsRef.current);
  const layout = measurements.availableWidth === null
    ? null
    : computeShipPowersLayout(measurements.availableWidth);
  const isMeasured = measurements.top !== null && layout !== null;

  useLayoutEffect(() => {
    const previousFocus = document.activeElement;
    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const body = bodyRef.current;
    if (!row || !body) return;

    function measure() {
      const board = row!.querySelector<HTMLElement>('[data-name="Board Stage"]');
      // TopHud is a fragment. Its first resolved grid track is the live row boundary.
      const firstTrack = board
        ? /^(\d+(?:\.\d+)?)px(?:\s|$)/.exec(getComputedStyle(board).gridTemplateRows)
        : null;
      const trackHeight = firstTrack ? Number(firstTrack[1]) : null;
      const slot = row!.querySelector<HTMLElement>('[data-name="Left Rail Panel Slot"]');
      const slotRect = slot?.getBoundingClientRect();
      const top = computeShipPowersTop({
        rowTop: row!.getBoundingClientRect().top,
        slot: slotRect ? { top: slotRect.top, height: slotRect.height } : null,
        hud: board && trackHeight !== null
          ? { top: board.getBoundingClientRect().top, firstTrackHeight: trackHeight }
          : null,
      });
      const width = Math.floor(body!.clientWidth);
      const next: Measurements = {
        top: top !== null && Number.isFinite(top) ? top : null,
        availableWidth: width > 0 ? width : null,
      };
      const current = measurementsRef.current;
      if (current.top !== next.top || current.availableWidth !== next.availableWidth) {
        measurementsRef.current = next;
        setMeasurements((previous) => previous.top === next.top && previous.availableWidth === next.availableWidth
          ? previous
          : next);
      }
    }

    body.scrollTop = 0;
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(row);
    observer?.observe(body);
    const board = row.querySelector<HTMLElement>('[data-name="Board Stage"]');
    if (board) observer?.observe(board);
    const slot = row.querySelector<HTMLElement>('[data-name="Left Rail Panel Slot"]');
    if (slot) observer?.observe(slot);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [rowRef]);

  useLayoutEffect(() => {
    if (isMeasured && !didFocusCloseRef.current) {
      didFocusCloseRef.current = true;
      closeRef.current?.focus({ preventScroll: true });
    }
  }, [isMeasured]);

  useOverlayClickToClose({
    onClose,
    isScrollbarPress(event) {
      const body = bodyRef.current;
      const rect = body?.getBoundingClientRect();
      const isWithinBody = rect && event.clientX >= rect.left && event.clientX < rect.right &&
        event.clientY >= rect.top && event.clientY < rect.bottom;
      return Boolean(body && rect && isWithinBody &&
        event.clientX >= rect.left + body.clientLeft + body.clientWidth);
    },
  });

  useLayoutEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="All Ship Powers"
      className="absolute left-[30px] right-[30px] bottom-[25px] z-[80] flex min-h-0 flex-col overflow-hidden rounded-[10px] border-2 border-[var(--shapeships-grey-70)] bg-[#101010] min-[768px]:max-[1599px]:left-[16px] min-[768px]:max-[1599px]:right-[16px] min-[768px]:max-[1599px]:bottom-[16px]"
      style={{ top: measurements.top ?? undefined, visibility: isMeasured ? 'visible' : 'hidden' }}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close All Ship Powers"
        className="absolute top-[16px] right-[24px] z-10 flex size-[50px] shrink-0 items-center justify-center rounded-[8px] text-[var(--shapeships-white)] opacity-75 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shapeships-white)]"
      >
        <CloseIcon className="!size-[50px]" />
      </button>
      {layout && <ShipPowersHeadingStrip species={species} layout={layout} />}
      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden" style={{ scrollbarGutter: 'stable' }}>
        {layout && <ShipPowersBodyContent species={species} layout={layout} />}
      </div>
    </section>
  );
}
