import { useLayoutEffect, useRef } from 'react';

export interface OverlayPointerPress {
  clientX: number;
  clientY: number;
  startedOnScrollbar: boolean;
  movedBeyondThreshold?: boolean;
}

export function shouldCloseOverlayOnClick(
  press: OverlayPointerPress | null,
  click: { clientX: number; clientY: number },
): boolean {
  return press !== null &&
    !press.startedOnScrollbar &&
    !press.movedBeyondThreshold &&
    Math.hypot(click.clientX - press.clientX, click.clientY - press.clientY) <= 5;
}

export function isPageScrollbarPress(clientX: number, pageClientWidth: number): boolean {
  return clientX >= pageClientWidth;
}

export function useOverlayClickToClose({ onClose, isScrollbarPress }: {
  onClose: () => void;
  isScrollbarPress: (event: PointerEvent) => boolean;
}) {
  const callbacksRef = useRef({ onClose, isScrollbarPress });
  useLayoutEffect(() => {
    callbacksRef.current = { onClose, isScrollbarPress };
  }, [onClose, isScrollbarPress]);

  useLayoutEffect(() => {
    // Only a pointerdown observed during this open lifetime can arm a click.
    let press: (OverlayPointerPress & { pointerId: number }) | null = null;

    function handlePointerDown(event: PointerEvent) {
      if (event.button !== 0) {
        press = null;
        return;
      }
      press = {
        clientX: event.clientX,
        clientY: event.clientY,
        pointerId: event.pointerId,
        startedOnScrollbar: callbacksRef.current.isScrollbarPress(event),
      };
    }

    function handlePointerMove(event: PointerEvent) {
      if (press && press.pointerId === event.pointerId &&
        Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 5) {
        // Returning to the starting point must not turn a drag into a click.
        press.movedBeyondThreshold = true;
      }
    }

    function handlePointerCancel(event: PointerEvent) {
      if (press?.pointerId === event.pointerId) press = null;
    }

    function handleClick(event: MouseEvent) {
      const shouldClose = shouldCloseOverlayOnClick(press, event);
      press = null;
      if (shouldClose) callbacksRef.current.onClose();
    }

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('pointermove', handlePointerMove, true);
    document.addEventListener('pointercancel', handlePointerCancel, true);
    document.addEventListener('click', handleClick, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('pointermove', handlePointerMove, true);
      document.removeEventListener('pointercancel', handlePointerCancel, true);
      document.removeEventListener('click', handleClick, true);
    };
  }, []);
}
