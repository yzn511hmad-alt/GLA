import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { ScrollTrigger } from '@/motion/gsap';
import { sharedLoop } from '@/core/loop';

export interface ScrollState {
  scroll: number;
  limit: number;
  progress: number;
  velocity: number;
  direction: number;
}

export const scrollState: ScrollState = {
  scroll: 0,
  limit: 0,
  progress: 0,
  velocity: 0,
  direction: 0,
};

let lenisInstance: Lenis | null = null;

export function initSmoothScroll(): Lenis {
  if (lenisInstance) return lenisInstance;

  const lenis = new Lenis({
    autoRaf: false,
    lerp: 0.1,
    smoothWheel: true,
  });

  const header = document.querySelector<HTMLElement>('.site-header');
  const syncHeaderState = (scrollY: number) => {
    header?.classList.toggle('is-scrolled', scrollY > 40);
  };
  syncHeaderState(window.scrollY);

  lenis.on('scroll', (e) => {
    scrollState.scroll = e.scroll;
    scrollState.limit = e.limit;
    scrollState.progress = e.progress;
    scrollState.velocity = e.velocity;
    scrollState.direction = e.direction;
    syncHeaderState(e.scroll);
    ScrollTrigger.update();
  });

  // Smooth Lenis navigation for all in-page anchor links (header, CTAs, Scroll to explore)
  document.addEventListener('click', (event) => {
    const link = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;
    const targetEl = document.querySelector<HTMLElement>(hash);
    if (!targetEl) return;
    event.preventDefault();
    lenis.scrollTo(targetEl, {
      duration: 1.4,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
  });

  // Driven by the shared GSAP ticker loop
  sharedLoop.add((timeSec) => {
    lenis.raf(timeSec * 1000);
  });

  lenisInstance = lenis;
  return lenis;
}

export function getLenis(): Lenis | null {
  return lenisInstance;
}
