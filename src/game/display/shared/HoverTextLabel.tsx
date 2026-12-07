import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactElement,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { HoverPanelFrame } from './HoverPanelFrame';
import { useHoverPanelPresence } from './useHoverPanelPresence';

type HoverTextLabelPlacement = 'top' | 'bottom';

interface HoverTextLabelPosition {
  left: number;
  top: number;
  tailOffset: number;
}

interface HoverTextLabelTriggerProps extends Pick<ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-describedby' | 'onPointerEnter' | 'onPointerLeave' | 'onPointerDown' |
  'onFocus' | 'onBlur' | 'onClickCapture'
> {
  ref: RefObject<HTMLButtonElement | null>;
}

interface HoverTextLabelProps {
  text: string;
  placement: HoverTextLabelPlacement;
  renderTrigger: (props: HoverTextLabelTriggerProps) => ReactElement;
}

const VIEWPORT_PADDING_PX = 12;
const HOVER_GAP_PX = 8;
const TAIL_PROTRUSION_PX = 12 / Math.sqrt(2);
const MIN_TAIL_INSET_PX = 12;

export function getHoverTextLabelPosition(
  anchor: Pick<DOMRect, 'left' | 'width' | 'top' | 'bottom'>,
  card: { width: number; height: number },
  viewport: { width: number; height: number },
  placement: HoverTextLabelPlacement
): HoverTextLabelPosition {
  const anchorCenterX = anchor.left + anchor.width / 2;
  const left = Math.min(
    Math.max(VIEWPORT_PADDING_PX, viewport.width - VIEWPORT_PADDING_PX - card.width),
    Math.max(VIEWPORT_PADDING_PX, anchorCenterX - card.width / 2)
  );
  const preferredTop = placement === 'top'
    ? anchor.top - HOVER_GAP_PX - TAIL_PROTRUSION_PX - card.height
    : anchor.bottom + HOVER_GAP_PX + TAIL_PROTRUSION_PX;
  const top = Math.min(
    Math.max(VIEWPORT_PADDING_PX, viewport.height - VIEWPORT_PADDING_PX - card.height),
    Math.max(VIEWPORT_PADDING_PX, preferredTop)
  );
  const tailOffset = Math.min(
    Math.max(MIN_TAIL_INSET_PX, card.width - MIN_TAIL_INSET_PX),
    Math.max(MIN_TAIL_INSET_PX, anchorCenterX - left)
  );

  return { left, top, tailOffset };
}

export function HoverTextLabel({ text, placement, renderTrigger }: HoverTextLabelProps) {
  const tooltipId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const lastInputWasTouchRef = useRef(false);
  const [touchSuppressed, setTouchSuppressed] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState<DOMRect | null>(null);
  const { presentValue, motionState } = useHoverPanelPresence(activeAnchor);
  const [position, setPosition] = useState<HoverTextLabelPosition | null>(null);
  const portalTarget = typeof document === 'undefined'
    ? null
    : document.getElementById('ship-hover-layer');
  const hasTooltip = presentValue !== null && !touchSuppressed && portalTarget !== null;

  const dismiss = () => setActiveAnchor(null);
  const show = (button: HTMLButtonElement) => {
    setTouchSuppressed(false);
    setActiveAnchor(button.getBoundingClientRect());
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      lastInputWasTouchRef.current = false;
      if (event.key === 'Escape') {
        setActiveAnchor(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const card = cardRef.current;
    if (!trigger || !card) {
      return;
    }

    const next = getHoverTextLabelPosition(
      trigger.getBoundingClientRect(),
      card.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      placement
    );
    setPosition((current) => current !== null &&
      current.left === next.left && current.top === next.top && current.tailOffset === next.tailOffset
      ? current
      : next);
  }, [placement]);

  // Re-read the anchor after parent layout changes, including caption wrapping.
  useLayoutEffect(() => {
    if (hasTooltip) {
      updatePosition();
    }
  });

  useLayoutEffect(() => {
    if (!hasTooltip) {
      return;
    }

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updatePosition);
    if (triggerRef.current) observer?.observe(triggerRef.current);
    if (cardRef.current) observer?.observe(cardRef.current);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      observer?.disconnect();
    };
  }, [hasTooltip, updatePosition]);

  return (
    <>
      {renderTrigger({
        ref: triggerRef,
        'aria-describedby': hasTooltip && position !== null ? tooltipId : undefined,
        onPointerEnter: (event) => {
          if (event.pointerType !== 'touch') {
            lastInputWasTouchRef.current = false;
            show(event.currentTarget);
          }
        },
        onPointerLeave: dismiss,
        onPointerDown: (event) => {
          lastInputWasTouchRef.current = event.pointerType === 'touch';
          if (lastInputWasTouchRef.current) {
            setTouchSuppressed(true);
            dismiss();
          }
        },
        onFocus: (event) => {
          if (!lastInputWasTouchRef.current && event.currentTarget.matches(':focus-visible')) {
            show(event.currentTarget);
          }
        },
        onBlur: dismiss,
        onClickCapture: dismiss,
      })}
      {hasTooltip && createPortal(
        <div
          className="absolute pointer-events-none"
          style={{
            left: position?.left ?? 0,
            top: position?.top ?? 0,
            visibility: position === null ? 'hidden' : undefined,
          }}
        >
          <HoverPanelFrame
            ref={cardRef}
            id={tooltipId}
            role="tooltip"
            placement={placement}
            motionDirection={placement}
            motionState={motionState}
            tailOffset={position?.tailOffset ?? '50%'}
            className="w-max max-w-[calc(100vw-24px)] px-3 py-1.5 text-[16px] font-normal leading-normal text-[var(--shapeships-white)]"
          >
            {text}
          </HoverPanelFrame>
        </div>,
        portalTarget
      )}
    </>
  );
}
