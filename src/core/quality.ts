export type QualityTier = 'low' | 'medium' | 'high';

export interface QualityProfile {
  tier: QualityTier;
  maxDpr: number;
  antialias: boolean;
  shadows: boolean;
  reducedMotion: boolean;
  saveData: boolean;
}

interface NetworkInfo {
  saveData?: boolean;
  effectiveType?: string;
}

export function detectQualityProfile(): QualityProfile {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency ?? 4;
  const conn = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  const saveData =
    Boolean(conn?.saveData) ||
    conn?.effectiveType === '2g' ||
    conn?.effectiveType === 'slow-2g' ||
    conn?.effectiveType === '3g';

  if (saveData || isMobile || cores <= 4) {
    return {
      tier: 'low',
      maxDpr: 1.5,
      antialias: false,
      shadows: false,
      reducedMotion,
      saveData,
    };
  }

  if (cores <= 8) {
    return {
      tier: 'medium',
      maxDpr: 2,
      antialias: true,
      shadows: false,
      reducedMotion,
      saveData,
    };
  }

  return {
    tier: 'high',
    maxDpr: 2,
    antialias: true,
    shadows: true,
    reducedMotion,
    saveData,
  };
}

export function getCappedDpr(maxDpr: number): number {
  return Math.min(window.devicePixelRatio || 1, maxDpr);
}

export function attachAdaptiveHeroVideo(
  videoEl: HTMLVideoElement,
  profile: QualityProfile
): void {
  const base = import.meta.env.BASE_URL;
  // Prioritize hardware-decoded H.264 (+faststart) for zero-stutter GPU playback across all desktops
  const sources: Array<{ src: string; type: string }> =
    profile.tier === 'low' || profile.saveData
      ? [{ src: `${base}assets/hero-horse-720p.mp4`, type: 'video/mp4' }]
      : [
          { src: `${base}assets/hero-horse-1080p.mp4`, type: 'video/mp4' },
          { src: `${base}assets/hero-horse-1080p.webm`, type: 'video/webm; codecs="vp9, opus"' },
        ];

  videoEl.innerHTML = '';
  for (const s of sources) {
    const el = document.createElement('source');
    el.src = s.src;
    el.type = s.type;
    videoEl.appendChild(el);
  }
  videoEl.load();
}
