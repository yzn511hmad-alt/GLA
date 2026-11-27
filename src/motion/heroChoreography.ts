import { gsap, ScrollTrigger, SplitText } from '@/motion/gsap';

export interface HeroChoreographyOptions {
  videoEl: HTMLVideoElement;
  reducedMotion: boolean;
  onWebGLReveal?: (value: number) => void;
  onWebGLSuspend?: (suspended: boolean) => void;
}

export interface HeroChoreographyController {
  revertSplitText: () => void;
  dispose: () => void;
}

export function initHeroChoreography(
  options: HeroChoreographyOptions
): HeroChoreographyController {
  const { videoEl } = options;
  const nav = document.querySelector<HTMLElement>('[data-hero-nav]');
  const crestPaths = document.querySelectorAll<SVGPathElement>('[data-crest-row] path');
  const brandDivider = document.querySelector<HTMLElement>('[data-brand-divider]');
  const brandWordmark = document.querySelector<HTMLElement>('[data-brand-wordmark]');
  const brandChars = document.querySelectorAll<HTMLElement>('.brand__char');
  const brandRuleLeft = document.querySelector<HTMLElement>('[data-brand-rule-left]');
  const brandRuleRight = document.querySelector<HTMLElement>('[data-brand-rule-right]');
  const brandSub = document.querySelector<HTMLElement>('[data-brand-sub]');
  const navLinks = document.querySelector<HTMLElement>('.nav-links');
  const navActions = document.querySelector<HTMLElement>('.nav-actions');
  const stage = document.querySelector<HTMLElement>('[data-hero-stage]');
  const camera = document.querySelector<HTMLElement>('[data-hero-camera]');
  const wordmarkLayers = document.querySelectorAll<HTMLElement>('[data-wordmark-layer]');
  const wordmarks = document.querySelectorAll<HTMLElement>('[data-hero-wordmark]');
  const cutout = document.querySelector<HTMLElement>('[data-hero-cutout]');
  const eyebrow = document.querySelector<HTMLElement>('[data-hero-eyebrow]');
  const title = document.querySelector<HTMLElement>('[data-split-text]');
  const copy = document.querySelector<HTMLElement>('[data-hero-copy]');
  const actions = document.querySelector<HTMLElement>('[data-hero-actions]');
  const meta = document.querySelector<HTMLElement>('[data-hero-meta]');
  const heroSection = document.querySelector<HTMLElement>('.hero');

  videoEl.muted = true;
  videoEl.playsInline = true;

  const playFromStart = (onNotAllowed?: () => void) => {
    videoEl.currentTime = 0;
    const promise = videoEl.play();
    if (promise) {
      promise.catch((err: unknown) => {
        // Only treat as hard autoplay block when the tab is actually visible
        const name = err instanceof DOMException ? err.name : '';
        if (!document.hidden && name === 'NotAllowedError') {
          onNotAllowed?.();
        }
      });
    }
  };

  if (options.reducedMotion) {
    options.onWebGLReveal?.(1);
    if (cutout) cutout.style.opacity = '1';
    return {
      revertSplitText: () => {},
      dispose: () => {},
    };
  }

  let split: ReturnType<typeof SplitText.create> | null = title
    ? SplitText.create(title, { type: 'words,chars' })
    : null;
  const webglState = { reveal: 0 };
  let wordmarkRevealed = false;
  let breathTween: gsap.core.Tween | null = null;
  let revealTl: gsap.core.Timeline | null = null;
  let uiTl: gsap.core.Timeline | null = null;

  // Phase B: Zero-Jump 2.5K Depth Reveal + Unified Living Camera Drift
  // Video itself is already true 2.5K (2560x1440) @ 60fps from frame 0 to 469, and .hero__camera
  // scales video + wordmark + cutout as ONE shared GPU compositor layer (0.000px subpixel drift!).
  const triggerWordmarkDepthReveal = () => {
    if (wordmarkRevealed) return;
    wordmarkRevealed = true;
    options.onWebGLSuspend?.(false);
    revealTl?.kill();
    revealTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    revealTl
      .set(cutout, { opacity: 1 }, 0)
      .to(
        webglState,
        {
          reveal: 1,
          duration: 1.4,
          ease: 'power2.out',
          onUpdate: () => options.onWebGLReveal?.(webglState.reveal),
        },
        0.1
      )
      .to(
        wordmarks,
        {
          opacity: 1,
          yPercent: 0,
          scale: 1,
          duration: 1.45,
          ease: 'expo.out',
        },
        0.04
      );

    // Subtle living camera breathing on the unified .hero__camera wrapper (separate from .hero__stage ScrollTrigger)
    breathTween?.kill();
    if (camera) {
      breathTween = gsap.to(camera, {
        scale: 1.012,
        duration: 9,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        force3D: true,
      });
    }
  };

  const onPlaying = () => {
    // Hard guard: NEVER allow the static final-frame cutout to show while the horse is still walking
    const nearEnd =
      Number.isFinite(videoEl.duration) &&
      videoEl.duration > 0 &&
      videoEl.currentTime >= videoEl.duration - 0.12;
    if (!nearEnd && wordmarkRevealed) {
      wordmarkRevealed = false;
      breathTween?.kill();
      options.onWebGLSuspend?.(true);
      revealTl?.kill();
      if (camera) gsap.set(camera, { scale: 1 });
      gsap.set(cutout, { opacity: 0 });
      gsap.set(wordmarks, { opacity: 0, yPercent: 18, scale: 0.97 });
    }
  };

  const onTimeUpdate = () => {
    if (
      !videoEl.paused &&
      Number.isFinite(videoEl.duration) &&
      videoEl.duration > 0 &&
      videoEl.currentTime >= videoEl.duration - 0.04
    ) {
      triggerWordmarkDepthReveal();
    }
  };

  const onEnded = () => {
    triggerWordmarkDepthReveal();
  };

  videoEl.addEventListener('playing', onPlaying);
  videoEl.addEventListener('timeupdate', onTimeUpdate);
  videoEl.addEventListener('ended', onEnded);

  // Off-screen playback suspension
  const videoObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries[0]?.isIntersecting ?? true;
      if (!visible && !videoEl.paused) {
        videoEl.pause();
      } else if (visible && videoEl.paused && !videoEl.ended) {
        void videoEl.play().catch(() => {});
      }
    },
    { threshold: 0.05 }
  );
  videoObserver.observe(videoEl);

  const runSequence = () => {
    wordmarkRevealed = false;
    breathTween?.kill();
    if (camera) gsap.set(camera, { scale: 1 });
    options.onWebGLSuspend?.(true);
    revealTl?.kill();
    uiTl?.kill();

    playFromStart(() => {
      triggerWordmarkDepthReveal();
    });

    uiTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // Prepare exact SVG stroke lengths for cascading row-by-row drawing of the full 2x4 crest
    crestPaths.forEach((path) => {
      const len = path.getTotalLength();
      gsap.set(path, {
        strokeDasharray: len,
        strokeDashoffset: len,
        opacity: 0,
      });
    });

    uiTl
      .set(webglState, { reveal: 0 })
      .set(cutout, { opacity: 0 })
      .set(wordmarks, { opacity: 0, yPercent: 18, scale: 0.97 })
      .set(nav, { opacity: 1, y: 0 })
      .set([navLinks, navActions, eyebrow, copy, actions, meta], {
        opacity: 0,
        y: 18,
      })
      // Artistic Logo Initial States
      .set(brandDivider, { scaleY: 0, opacity: 0 })
      .set(brandWordmark, { letterSpacing: '0.28em' })
      .set(brandChars, { yPercent: 118, opacity: 0 })
      .set([brandRuleLeft, brandRuleRight], { scaleX: 0, opacity: 0 })
      .set(brandSub, { opacity: 0, letterSpacing: '0.4em' });

    if (split) {
      uiTl.set(title, { opacity: 1 }).set(split.chars, { opacity: 0, yPercent: 46 });
    }

    uiTl
      // Artistic Top-Left Full 2x4 Signature Crest + Wordmark Choreography (0.2s -> 2.1s)
      // 1. All 4 rows of the 2x4 crest draw downward in a smooth architectural cascade
      .to(
        crestPaths,
        {
          strokeDashoffset: 0,
          opacity: 1,
          duration: 1.05,
          stagger: 0.08,
          ease: 'expo.out',
        },
        0.22
      )
      // 2. Hairline vertical divider drops cleanly between crest & wordmark
      .to(
        brandDivider,
        {
          scaleY: 1,
          opacity: 1,
          duration: 0.75,
          ease: 'expo.out',
        },
        0.65
      )
      // 4. Letters of GALOPADORÉ rise through baseline curtain as tracking settles
      .to(
        brandChars,
        {
          yPercent: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.042,
          ease: 'expo.out',
        },
        0.82
      )
      .to(
        brandWordmark,
        {
          letterSpacing: '0.16em',
          duration: 1.3,
          ease: 'expo.out',
          clearProps: 'letterSpacing',
        },
        0.82
      )
      // 5. Symmetrical rules bloom outward from center around SPORT HORSES
      .to(
        [brandRuleLeft, brandRuleRight],
        {
          scaleX: 1,
          opacity: 1,
          duration: 0.9,
          ease: 'expo.out',
        },
        1.25
      )
      .to(
        brandSub,
        {
          opacity: 1,
          letterSpacing: '0.26em',
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'letterSpacing',
        },
        1.32
      )
      // 6. Navigation links & CTA glide in harmoniously
      .to(
        [navLinks, navActions],
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.12,
        },
        1.3
      )
      // 7. Editorial headline, CTAs, and bottom-right signature arrive right as the horse reaches center (~2.2s)
      .to(eyebrow, { opacity: 1, y: 0, duration: 0.7 }, 2.15);

    if (split) {
      uiTl.to(
        split.chars,
        {
          opacity: 1,
          yPercent: 0,
          duration: 0.85,
          stagger: 0.015,
          ease: 'power3.out',
        },
        2.22
      );
    }

    uiTl
      .to([copy, actions], { opacity: 1, y: 0, duration: 0.8, stagger: 0.1 }, 2.52)
      .to(meta, { opacity: 1, y: 0, duration: 0.85 }, 2.58);
  };

  let started = false;
  const startWhenVisible = () => {
    if (started || document.hidden) return;
    started = true;
    runSequence();
  };

  const onVisibilityChange = () => {
    if (!document.hidden) {
      if (!started) {
        startWhenVisible();
      } else if (videoEl.paused && !videoEl.ended && !wordmarkRevealed) {
        void videoEl.play().catch(() => {});
      }
    }
  };

  document.addEventListener('visibilitychange', onVisibilityChange);
  if (!document.hidden) {
    startWhenVisible();
  }

  // ScrollTrigger depth zoom on scroll
  const scrollCtx = gsap.context(() => {
    if (!heroSection) return;

    if (stage) {
      gsap.to(stage, {
        scale: 1.09,
        yPercent: -4,
        ease: 'none',
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }

    // Animate the outer wrappers ([data-wordmark-layer]) on scroll so ScrollTrigger never
    // conflicts with the inner [data-hero-wordmark] entrance opacity/yPercent!
    if (wordmarkLayers.length > 0) {
      gsap.fromTo(
        wordmarkLayers,
        { yPercent: 0, opacity: 1 },
        {
          yPercent: 22,
          opacity: 0.15,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }

    const statement = document.querySelector('.statement-band__inner');
    if (statement) {
      gsap.from(statement, {
        opacity: 0,
        y: 36,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: statement,
          start: 'top 82%',
          once: true,
        },
      });
    }
  });

  return {
    revertSplitText() {
      split?.revert();
      split = null;
    },
    dispose() {
      breathTween?.kill();
      revealTl?.kill();
      uiTl?.kill();
      scrollCtx.revert();
      videoObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      videoEl.removeEventListener('playing', onPlaying);
      videoEl.removeEventListener('timeupdate', onTimeUpdate);
      videoEl.removeEventListener('ended', onEnded);
      split?.revert();
      ScrollTrigger.refresh();
    },
  };
}
