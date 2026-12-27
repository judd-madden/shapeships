interface VolumeProbe {
  volume: number;
  matches?(selector: string): boolean;
}

export function isVolumeLocked(audio: VolumeProbe): boolean {
  try {
    if (audio.matches?.(':volume-locked')) return true;
  } catch { /* Unsupported selectors fall back to the write/read probe. */ }

  let previous: number | undefined;
  let locked = true;
  try {
    previous = audio.volume;
    audio.volume = 0.5;
    locked = audio.volume !== 0.5;
  } catch { /* Failed volume access uses instant cuts. */ }
  finally {
    if (previous !== undefined) {
      try { audio.volume = previous; } catch { locked = true; }
    }
  }
  return locked;
}

let slidersAvailable: boolean | undefined;

export function areVolumeSlidersAvailable(): boolean {
  if (slidersAvailable !== undefined) return slidersAvailable;
  if (typeof Audio === 'undefined') return true;
  try {
    slidersAvailable = !isVolumeLocked(new Audio());
    return slidersAvailable;
  } catch {
    // Optional capability detection must never prevent a guest menu rendering.
    return true;
  }
}
