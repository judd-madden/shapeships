// src/components/ui/primitives/dice/Dice.tsx
import { useEffect, useRef, useState } from "react";
import { DICE_VISUAL_ROLL_DURATION_MS, getDiceFaceFlashCount, getDiceFaceStepMs } from "../../../../game/client/gameSession/clienteffects/turnPhasePresentationTiming";
import { usePrefersReducedMotion } from "../../../../game/display/shared/usePrefersReducedMotion";

import imgD1 from "../../../../graphics/global/d1.png";
import imgD2 from "../../../../graphics/global/d2.png";
import imgD3 from "../../../../graphics/global/d3.png";
import imgD4 from "../../../../graphics/global/d4.png";
import imgD5 from "../../../../graphics/global/d5.png";
import imgD6 from "../../../../graphics/global/d6.png";

type DiceFace = 1 | 2 | 3 | 4 | 5 | 6;

export const DICE_ROLL_SPIN_CONFIG = Object.freeze({
    minDeg: 20,
    maxDeg: 200,
    swellPeak: 1.2,
    swellPeakAt: 0.22,
    enterEasing: "cubic-bezier(0.16, 1, 0.3, 1)",
    returnEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    tiltMinDeg: 2,
    tiltMaxDeg: 7,
    zeroTiltChance: 1 / 3,
});

export function getDiceRollTargetDeg(
    currentDeg: number,
    random = Math.random,
    config: Readonly<{ minDeg: number; maxDeg: number; tiltMinDeg: number; tiltMaxDeg: number; zeroTiltChance: number }> = DICE_ROLL_SPIN_CONFIG,
): number {
    const tilt = random() < config.zeroTiltChance ? 0
        : (config.tiltMinDeg + random() * (config.tiltMaxDeg - config.tiltMinDeg)) * (random() < 0.5 ? -1 : 1);
    const direction = random() < 0.5 ? -1 : 1;
    const targets: number[] = [];
    for (let k = Math.ceil((currentDeg - config.maxDeg - tilt) / 90);
        k <= Math.floor((currentDeg + config.maxDeg - tilt) / 90); k++) {
        const target = k * 90 + tilt;
        if (Math.abs(target - currentDeg) >= config.minDeg) targets.push(target);
    }
    const preferred = targets.filter((target) => Math.sign(target - currentDeg) === direction);
    const candidates = preferred.length > 0 ? preferred : targets;
    if (candidates.length === 0) throw new RangeError("No dice resting angle fits the spin limits");
    return candidates[Math.floor(random() * candidates.length)];
}

export function getDiceRollSwellKeyframes(): Keyframe[] {
    const config = DICE_ROLL_SPIN_CONFIG;
    return [
        { transform: "scale(1)", offset: 0, easing: config.enterEasing },
        { transform: `scale(${config.swellPeak})`, offset: config.swellPeakAt, easing: config.returnEasing },
        { transform: "scale(1)", offset: 1 },
    ];
}

export function getDiceFaceSchedule(
    finalFace: DiceFace,
    previousFace: DiceFace,
    rollDurationMs: number,
    random = Math.random,
): Array<{ face: DiceFace; atMs: number }> {
    const schedule: Array<{ face: DiceFace; atMs: number }> = [];
    const stepMs = getDiceFaceStepMs(rollDurationMs);
    for (let i = 0; i < getDiceFaceFlashCount(rollDurationMs); i++) {
        const candidates = ([1, 2, 3, 4, 5, 6] as const).filter((face) => face !== previousFace && face !== finalFace);
        previousFace = candidates[Math.floor(random() * candidates.length)];
        schedule.push({ face: previousFace, atMs: i * stepMs });
    }
    return [...schedule, { face: finalFace, atMs: rollDurationMs }];
}

const diceImages: Record<DiceFace, string> = {
    1: imgD1,
    2: imgD2,
    3: imgD3,
    4: imgD4,
    5: imgD5,
    6: imgD6,
};


interface DiceProps {
    value: DiceFace;
    animateKey?: number | string;
    animateOnMount?: boolean;
    rollDurationMs?: number;
    className?: string;

    rollSpin?: boolean;
}

export function Dice({
    value,
    animateKey,
    animateOnMount = false,
    rollDurationMs = DICE_VISUAL_ROLL_DURATION_MS,
    className = "",
    rollSpin = false,
}: DiceProps) {
    const [displayValue, setDisplayValue] = useState<DiceFace>(value);
    const [isRolling, setIsRolling] = useState(false);
    const [restAngleDeg, setRestAngleDeg] = useState(0);
    const angleRef = useRef(0);
    const spinLayerRef = useRef<HTMLDivElement | null>(null);
    const swellLayerRef = useRef<HTMLDivElement | null>(null);
    const motionRef = useRef<{ spin: Animation; swell: Animation; fromDeg: number; targetDeg: number } | null>(null);
    const prefersReducedMotion = usePrefersReducedMotion();
    const motionEnabledRef = useRef(false);
    motionEnabledRef.current = rollSpin && !prefersReducedMotion;

    const durationRef = useRef(rollDurationMs);
    durationRef.current = rollDurationMs;
    const prevAnimateKeyRef = useRef<number | string | undefined>(animateKey);
    const isMountedRef = useRef(false);

    const timersRef = useRef<{ timeouts: number[]; finalTimeoutId: number | null }>({
        timeouts: [],
        finalTimeoutId: null,
    });

    function clearTimers() {
        for (const id of timersRef.current.timeouts) clearTimeout(id);
        timersRef.current.timeouts = [];

        if (timersRef.current.finalTimeoutId != null) {
            clearTimeout(timersRef.current.finalTimeoutId);
            timersRef.current.finalTimeoutId = null;
        }
    }

    function stopRollMotion(settle = false) {
        const motion = motionRef.current;
        if (!motion) return angleRef.current;
        // WAAPI reports eased progress, preserving the visible, unwrapped angle on interruption.
        const progress = settle ? 1 : (motion.spin.effect?.getComputedTiming().progress ?? 0);
        const angle = motion.fromDeg + (motion.targetDeg - motion.fromDeg) * progress;
        angleRef.current = angle;
        setRestAngleDeg(angle);
        if (spinLayerRef.current) spinLayerRef.current.style.transform = `rotate(${angle}deg)`;
        motion.spin.cancel();
        motion.swell.cancel();
        motionRef.current = null;
        return angle;
    }

    useEffect(() => {
        if (prefersReducedMotion || !rollSpin) stopRollMotion();
    }, [prefersReducedMotion, rollSpin]);

    useEffect(() => () => {
        motionRef.current?.spin.cancel();
        motionRef.current?.swell.cancel();
    }, []);

    useEffect(() => {
        // Preserve the existing first-mount posture unless the caller explicitly opts in.
        if (!isMountedRef.current) {
            isMountedRef.current = true;
            setDisplayValue(value);
            prevAnimateKeyRef.current = animateKey;
            if (!animateOnMount || animateKey === undefined) {
                return;
            }
        } else {
            const animateKeyChanged = animateKey !== prevAnimateKeyRef.current;
            prevAnimateKeyRef.current = animateKey;

            // Only animate when animateKey changes.
            if (!animateKeyChanged) {
                // Still keep displayValue in sync if server updates it.
                setDisplayValue(value);
                setIsRolling(false);
                stopRollMotion();
                return;
            }
        }

        clearTimers();

        const capturedDurationMs = durationRef.current;
        const fromDeg = stopRollMotion();
        if (motionEnabledRef.current && spinLayerRef.current && swellLayerRef.current) {
            const targetDeg = getDiceRollTargetDeg(fromDeg);
            const spin = spinLayerRef.current.animate([
                { transform: `rotate(${fromDeg}deg)` },
                { transform: `rotate(${targetDeg}deg)` },
            ], { duration: capturedDurationMs, easing: DICE_ROLL_SPIN_CONFIG.enterEasing, fill: "forwards" });
            const swell = swellLayerRef.current.animate(getDiceRollSwellKeyframes(), {
                duration: capturedDurationMs, fill: "forwards",
            });
            motionRef.current = { spin, swell, fromDeg, targetDeg };
        }

        const schedule = getDiceFaceSchedule(value, displayValue, capturedDurationMs);

        setIsRolling(true);

        // Immediate first face
        setDisplayValue(schedule[0].face);

        // Schedule the remaining faces with a fixed cadence
        for (const { face, atMs } of schedule.slice(1, -1)) {
            const t = window.setTimeout(() => {
                setDisplayValue(face);
            }, atMs);

            timersRef.current.timeouts.push(t);
        }

        // Final settle + stop pulse
        timersRef.current.finalTimeoutId = window.setTimeout(() => {
            clearTimers();
            stopRollMotion(true);
            setDisplayValue(value);
            setIsRolling(false);
        }, capturedDurationMs);

        return () => clearTimers();
    }, [value, animateKey, animateOnMount]);

    return (
        <div className={["relative size-[164px]", className].join(" ")}>
            {/* Separate scale and rotation layers; transforms never change layout. */}
            <div ref={swellLayerRef} className={isRolling && !rollSpin ? "absolute inset-0 ss-dice-roll-pulse" : "absolute inset-0"}>
                <div ref={spinLayerRef} className="absolute inset-0" style={{ transform: `rotate(${rollSpin ? restAngleDeg : 0}deg)` }}>
                    {([1, 2, 3, 4, 5, 6] as const).map((face) => (
                        <img
                            key={face}
                            alt=""
                            src={diceImages[face]}
                            className="absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full"
                            style={{ opacity: displayValue === face ? 1 : 0 }}
                            loading="eager"
                            decoding="async"
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
