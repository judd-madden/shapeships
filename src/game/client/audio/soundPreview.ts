import { levelToGain } from '../preferences/audioLevels';
import { getSoundManifestEntry } from './soundManifest';

type PreviewAudio = Pick<HTMLAudioElement, 'preload' | 'volume' | 'currentTime' | 'play' | 'pause' | 'load'>;

export function createSoundPreview({ createAudio = (src: string): PreviewAudio => new Audio(src) }: {
  createAudio?: (src: string) => PreviewAudio;
} = {}) {
  let audio: PreviewAudio | null = null;

  function prepare(): void {
    if (audio) return;
    try {
      const { src } = getSoundManifestEntry('dice');
      if (!src) return;
      audio = createAudio(src);
      audio.preload = 'auto';
      audio.load();
    } catch { /* Optional preview loading must never interrupt a menu action. */ }
  }

  function stop(): void {
    if (!audio) return;
    try { audio.pause(); audio.currentTime = 0; }
    catch { /* Media failures remain quiet. */ }
  }

  return {
    prepare,
    stop,
    play(level: number): void {
      prepare();
      if (!audio) return;
      stop();
      try { audio.volume = levelToGain(level); }
      catch { /* Locked devices still support the toggle's audible preview. */ }
      try { void audio.play().catch(() => {}); }
      catch { /* Both synchronous failures and autoplay refusals stay quiet. */ }
    },
  };
}

let preview: ReturnType<typeof createSoundPreview> | undefined;

export function getSoundPreview(): ReturnType<typeof createSoundPreview> {
  return preview ??= createSoundPreview();
}
