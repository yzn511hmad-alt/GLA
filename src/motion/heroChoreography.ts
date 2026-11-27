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
  const wordmarkLayers = document.querySelectorAll<HTMLElement>('[data-wordmark-layer]');
  const wordmarks = document.querySelectorAll<HTMLElement>('[data-hero-wordmark]');
  const endStill = document.querySelector<HTMLElement>('[data-hero-end-still]');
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
    if (endStill) endStill.style.opacity = '1';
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
  let decelerating = false;
  let decelTween: gsap.core.Tween | null = null;
  let breathTween: gsap.core.Tween | null = null;
  let revealTl: gsap.core.Timeline | null = null;
  let uiTl: gsap.core.Timeline | null = null;

  const mediaEls = [videoEl, endStill, cutout].filter((el): el is HTMLElement => Boolean(el));

  // Phase B: Seamless 2.5K Frequency-Separated Depth Reveal + Subtle Living Camera Drift
  const triggerWordmarkDepthReveal = () => {
    if (wordmarkRevealed) return;
    wordmarkRevealed = true;
    decelTween?.kill();
    videoEl.playbackRate = 1;
    options.onWebGLSuspend?.(false);
    revealTl?.kill();
    revealTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // Cutout locks smoothly before GALOP · ADORÉ rises; 2.5K backdrop dissolves invisibly over 1.25s;
    // gentle living camera breathing keeps the settled 2.5K portrait alive (no abrupt dead freeze!)
    revealTl
      .to(cutout, { opacity: 1, duration: 0.25, ease: 'sine.out' }, 0)
      .to(endStill, { opacity: 1, duration: 1.25, ease: 'sine.inOut' }, 0)
      .to(
        webglState,
        {
          reveal: 1,
          duration: 1.4,
          ease: 'power2.out',
          onUpdate: () => options.onWebGLReveal?.(webglState.reveal),
        },
        0.15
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
        0.24
      );

    // Subtle living camera breathing applied to the media layers (separate from .hero__stage ScrollTrigger!)
    breathTween?.kill();
    breathTween = gsap.to(mediaEls, {
      scale: 1.016,
      duration: 8.5,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    });
  };

  const onPlaying = () => {
    // Hard guard: NEVER allow the static final-frame cutout to show while the horse is still walking
    const nearEnd =
      Number.isFinite(videoEl.duration) &&
      videoEl.duration > 0 &&
      videoEl.currentTime >= videoEl.duration - 0.12;
    if (!nearEnd && wordmarkRevealed) {
      wordmarkRevealed = false;
      decelerating = false;
      decelTween?.kill();
      breathTween?.kill();
      videoEl.playbackRate = 1;
      options.onWebGLSuspend?.(true);
      revealTl?.kill();
      gsap.set(mediaEls, { scale: 1 });
      gsap.set([endStill, cutout], { opacity: 0 });
      gsap.set(wordmarks, { opacity: 0, yPercent: 18, scale: 0.97 });
    }
  };

  const onTimeUpdate = () => {
    if (videoEl.paused || !Number.isFinite(videoEl.duration) || videoEl.duration <= 0) return;
    const remaining = videoEl.duration - videoEl.currentTime;

    // Gentle 60fps -> 33fps ease-out in the final 0.85s (stays >33fps so 100% silky with zero stutter!)
    if (!decelerating && remaining <= 0.85 && remaining > 0.08) {
      decelerating = true;
      decelTween?.kill();
      const rateProxy = { rate: videoEl.playbackRate };
      decelTween = gsap.to(rateProxy, {
        rate: 0.55,
        duration: 1.0,
        ease: 'power2.out',
        onUpdate: () => {
          if (!videoEl.ended) {
            videoEl.playbackRate = rateProxy.rate;
          }
        },
      });
    }

    if (remaining <= 0.04) {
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
    decelerating = false;
    decelTween?.kill();
    breathTween?.kill();
    gsap.set(mediaEls, { scale: 1 });
    options.onWebGLSuspend?.(true);
    videoEl.playbackRate = 1;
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
      .set([endStill, cutout], { opacity: 0 })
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
      decelTween?.kill();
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
