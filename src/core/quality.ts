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
  // Consistent 2.5K (2560x1440) AI @ 60fps (3.97 MB +faststart) across all desktops/laptops
  // so there is ZERO resolution jump at video end; lightweight 720p (1.13 MB) on mobile/save-data.
  const src =
    profile.tier === 'low' || profile.saveData
      ? `${base}assets/hero-horse-720p.mp4`
      : `${base}assets/hero-horse-2k.mp4`;

  videoEl.innerHTML = '';
  const el = document.createElement('source');
  el.src = src;
  el.type = 'video/mp4';
  videoEl.appendChild(el);
  videoEl.load();
}
