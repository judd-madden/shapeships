import { useEffect, useRef, useState } from 'react';
import type { FleetAreaHealthDeltaFlashVm } from '../../../client/useGameSession';
import { usePrefersReducedMotion } from '../../shared/usePrefersReducedMotion';

export type FleetAreaHealthDeltaFlashShape = 'contained' | 'fill';

interface FleetAreaHealthDeltaFlashProps {
  vm?: FleetAreaHealthDeltaFlashVm;
  shape?: FleetAreaHealthDeltaFlashShape;
}

import { NORMAL } from '../../../client/gameSession/clienteffects/turnPhasePresentationTiming';

const EXIT_START_MS = NORMAL.fleetFlash.holdMs;
const FLASH_TRANSITION_MS = NORMAL.fleetFlash.fadeMs;

function getFlashBackground(
  tone: FleetAreaHealthDeltaFlashVm['tone'],
  shape: FleetAreaHealthDeltaFlashShape = 'contained'
): string {
  const color =
    tone === 'max'
      ? 'white'
      : tone === 'heal'
        ? 'var(--shapeships-green)'
        : 'var(--shapeships-red)';

  if (shape === 'fill') {
    return `radial-gradient(ellipse farthest-corner at center, ${color} 0%, transparent 72%)`;
  }

  return `radial-gradient(circle closest-side at center, ${color} 0%, transparent 72%)`;
}

export function FleetAreaHealthDeltaFlash({
  vm,
  shape = 'contained',
}: FleetAreaHealthDeltaFlashProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [isVisible, setIsVisible] = useState(false);
  const suppressedKey = useRef<string | null>(null);

  useEffect(() => {
    setIsVisible(false);

    if (!vm) return;
    if (prefersReducedMotion) { suppressedKey.current = vm.presentationKey; return; }
    if (suppressedKey.current === vm.presentationKey) return;

    const timeoutIds: number[] = [];
    let raf1: number | null = null;
    let raf2: number | null = null;

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setIsVisible(true);
        timeoutIds.push(window.setTimeout(() => setIsVisible(false), EXIT_START_MS));
      });
    });

    return () => {
      if (raf1 !== null) {
        window.cancelAnimationFrame(raf1);
      }
      if (raf2 !== null) {
        window.cancelAnimationFrame(raf2);
      }
      for (const timeoutId of timeoutIds) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [vm?.presentationKey, prefersReducedMotion]);

  if (!vm || prefersReducedMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none transition-opacity ease-out"
      style={{
        background: getFlashBackground(vm.tone, shape),
        opacity: isVisible ? vm.peakOpacity : 0,
        transitionDuration: `${prefersReducedMotion ? 0 : FLASH_TRANSITION_MS}ms`,
      }}
    />
  );
}
