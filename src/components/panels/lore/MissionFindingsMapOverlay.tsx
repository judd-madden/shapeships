import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { CloseIcon } from '../../ui/primitives/icons/CloseIcon';
import { isPageScrollbarPress, useOverlayClickToClose } from '../../ui/overlay/overlayClickToClose';
import type { MissionFinding } from './loreContent';
import { MissionFindingsMap } from './MissionFindingsMap';
import { computeMissionMapZoom, MISSION_MAP_ZOOM_DESIGN_WIDTH } from './missionFindingsMapZoom';

export interface MissionMapZoomSession {
  scrollY: number;
  trigger: HTMLButtonElement;
}

interface MapContentProps {
  findings: readonly MissionFinding[];
  completedFindingIds: ReadonlySet<string>;
  renderCard: (finding: MissionFinding) => ReactNode;
}

interface MapOverlayFrameProps extends MapContentProps {
  scale: number | null;
  onClose: () => void;
  frameRef?: Ref<HTMLElement>;
  closeRef?: Ref<HTMLButtonElement>;
}

/** Fixed-scale rendering seam; all measurements and page effects stay in the live wrapper. */
export function MissionFindingsMapOverlayFrame({
  findings, completedFindingIds, renderCard, scale, onClose, frameRef, closeRef,
}: MapOverlayFrameProps) {
  return (
    <section ref={frameRef} role="dialog" aria-modal="true" aria-label="Mission Findings map"
      className="relative w-full overflow-visible rounded-[10px] border-2 border-[var(--shapeships-grey-70)] bg-[#101010] px-[20px] pb-[20px] pt-[12px]"
      style={{ visibility: scale === null ? 'hidden' : 'visible' }}>
      {/* 12 + 50 + 12 gives a 74px map inset. The full row height bounds sticky Close. */}
      <div className="sticky top-[20px] z-10 mr-[4px] flex h-[50px] justify-end">
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close Mission Findings map"
          className="flex size-[50px] shrink-0 items-center justify-center rounded-[8px] text-[var(--shapeships-white)] opacity-75 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shapeships-white)]">
          <CloseIcon className="!size-[50px]" />
        </button>
      </div>
      <div className="mt-[12px]">
        {scale !== null && <div className="@container/findings" style={{ width: MISSION_MAP_ZOOM_DESIGN_WIDTH, zoom: scale }}>
          <MissionFindingsMap findings={findings} completedFindingIds={completedFindingIds}
            loreWidth={MISSION_MAP_ZOOM_DESIGN_WIDTH} renderCard={renderCard} measureScale={scale} />
        </div>}
      </div>
    </section>
  );
}

export function MissionFindingsMapOverlay({ session, onClose, ...content }: MapContentProps & {
  session: MissionMapZoomSession;
  onClose: () => void;
}) {
  const frameRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const didOpenRef = useRef(false);
  const [scale, setScale] = useState<number | null>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      const style = getComputedStyle(frame);
      const available = frame.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const next = computeMissionMapZoom(available);
      setScale((previous) => previous === next ? previous : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (scale === null || didOpenRef.current) return;
    didOpenRef.current = true;
    const top = frameRef.current!.getBoundingClientRect().top;
    if (top < 0) window.scrollTo({ top: Math.max(0, window.scrollY + top - 20), behavior: 'instant' });
    closeRef.current?.focus({ preventScroll: true });
  }, [scale]);

  useLayoutEffect(() => () => {
    window.scrollTo({ top: session.scrollY, behavior: 'instant' });
    requestAnimationFrame(() => {
      if (session.trigger.isConnected && !session.trigger.closest('[inert]')) {
        session.trigger.focus({ preventScroll: true });
      }
    });
  }, [session]);

  useOverlayClickToClose({
    onClose,
    isScrollbarPress: (event) => isPageScrollbarPress(event.clientX, document.documentElement.clientWidth),
  });

  useLayoutEffect(() => {
    const desktop = window.matchMedia('(min-width: 1280px)');
    const handleResize = () => { if (!desktop.matches) onClose(); };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    handleResize();
    desktop.addEventListener('change', handleResize);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      desktop.removeEventListener('change', handleResize);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return <MissionFindingsMapOverlayFrame {...content} scale={scale} onClose={onClose} frameRef={frameRef} closeRef={closeRef} />;
}
