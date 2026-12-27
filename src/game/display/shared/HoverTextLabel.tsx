import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { HoverPanelFrame } from './HoverPanelFrame';
import { useHoverPanelPresence } from './useHoverPanelPresence';

type VerticalPlacement = 'top' | 'bottom';
type HoverTextLabelPlacement = VerticalPlacement | 'left' | 'right';

interface HoverTextLabelPosition {
  left: number;
  top: number;
  tailOffset: number;
  /** The side actually used, after any fallback. */
  placement: HoverTextLabelPlacement;
}

interface HoverTextLabelTriggerProps<T extends HTMLElement> extends Pick<HTMLAttributes<T>,
  'aria-describedby' | 'onPointerEnter' | 'onPointerLeave' | 'onPointerDown' |
  'onFocus' | 'onBlur' | 'onClickCapture'
> {
  ref: RefObject<T | null>;
}

interface HoverTextLabelProps<T extends HTMLElement> {
  text: ReactNode;
  placement: HoverTextLabelPlacement;
  /** Used when a left or right label doesn't fit the viewport. */
  fallbackPlacement?: VerticalPlacement;
  /** Compact suits short in-game labels; roomy suits menu explanations. */
  size?: 'compact' | 'roomy';
  /** Keeps the trigger mounted but never shows the label. */
  disabled?: boolean;
  renderTrigger: (props: HoverTextLabelTriggerProps<T>) => ReactElement;
}

const VIEWPORT_PADDING_PX = 12;
const HOVER_GAP_PX = 8;
const TAIL_PROTRUSION_PX = 12 / Math.sqrt(2);
const MIN_TAIL_INSET_PX = 12;
// HoverPanelFrame draws its left and right tails this far below the offset it is given.
const SIDE_TAIL_CORRECTION_PX = 1.76;

const SIZE_CLASSES = {
  compact: 'max-w-[calc(100vw-24px)] px-3 py-1.5',
  roomy: 'max-w-[min(460px,calc(100vw-24px))] px-[16px] py-[10px] text-left',
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(min, max), Math.max(min, value));
}

export function getHoverTextLabelPosition(
  anchor: Pick<DOMRect, 'left' | 'width' | 'top' | 'bottom'>,
  card: { width: number; height: number },
  viewport: { width: number; height: number },
  placement: HoverTextLabelPlacement,
  fallbackPlacement: VerticalPlacement = 'top'
): HoverTextLabelPosition {
  if (placement === 'left' || placement === 'right') {
    const left = placement === 'left'
      ? anchor.left - HOVER_GAP_PX - TAIL_PROTRUSION_PX - card.width
      : anchor.left + anchor.width + HOVER_GAP_PX + TAIL_PROTRUSION_PX;
    const fits = left >= VIEWPORT_PADDING_PX &&
      left + card.width <= viewport.width - VIEWPORT_PADDING_PX;
    if (!fits) {
      return getHoverTextLabelPosition(anchor, card, viewport, fallbackPlacement);
    }

    const anchorCenterY = (anchor.top + anchor.bottom) / 2;
    const top = clamp(
      anchorCenterY - card.height / 2,
      VIEWPORT_PADDING_PX,
      viewport.height - VIEWPORT_PADDING_PX - card.height
    );
    const tailOffset = clamp(
      anchorCenterY - top,
      MIN_TAIL_INSET_PX,
      card.height - MIN_TAIL_INSET_PX
    ) - SIDE_TAIL_CORRECTION_PX;
    return { left, top, tailOffset, placement };
  }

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

  return { left, top, tailOffset, placement };
}

export function HoverTextLabel<T extends HTMLElement = HTMLButtonElement>({
  text,
  placement,
  fallbackPlacement = 'top',
  size = 'compact',
  disabled = false,
  renderTrigger,
}: HoverTextLabelProps<T>) {
  const tooltipId = useId();
  const triggerRef = useRef<T | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const lastInputWasTouchRef = useRef(false);
  const [touchSuppressed, setTouchSuppressed] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState<DOMRect | null>(null);
  const { presentValue, motionState } = useHoverPanelPresence(activeAnchor);
  const [position, setPosition] = useState<HoverTextLabelPosition | null>(null);
  const portalTarget = typeof document === 'undefined'
    ? null
    : document.getElementById('ship-hover-layer');
  const hasTooltip = !disabled && presentValue !== null && !touchSuppressed && portalTarget !== null;
  const resolvedPlacement = position?.placement ?? placement;

  const dismiss = () => setActiveAnchor(null);
  const show = (trigger: T) => {
    if (disabled) return;
    setTouchSuppressed(false);
    setActiveAnchor(trigger.getBoundingClientRect());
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
      // clientWidth leaves out the menu page's scrollbar.
      { width: document.documentElement.clientWidth, height: window.innerHeight },
      placement,
      fallbackPlacement
    );
    setPosition((current) => current !== null &&
      current.left === next.left && current.top === next.top && current.tailOffset === next.tailOffset &&
      current.placement === next.placement
      ? current
      : next);
  }, [placement, fallbackPlacement]);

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
            placement={resolvedPlacement}
            motionDirection={resolvedPlacement}
            motionState={motionState}
            tailOffset={position?.tailOffset ?? '50%'}
            className={`w-max text-[16px] font-normal leading-normal text-[var(--shapeships-white)] ${SIZE_CLASSES[size]}`}
          >
            {text}
          </HoverPanelFrame>
        </div>,
        portalTarget
      )}
    </>
  );
}
