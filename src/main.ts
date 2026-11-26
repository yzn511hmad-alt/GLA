import { initSmoothScroll } from '@/core/scroll';
import { attachAdaptiveHeroVideo, detectQualityProfile } from '@/core/quality';
import { initHeroChoreography } from '@/motion/heroChoreography';

type Lang = 'en' | 'zh';

const COPY: Record<Lang, Record<string, string>> = {
  en: {
    'nav.horses': 'Sport Horses',
    'nav.perspective': 'Perspective',
    'nav.origins': 'Origins',
    'nav.inquiries': 'Inquiries',
    'nav.cta': 'Private Viewing',
    'hero.positioning': 'THE NEW EQUESTRIAN ERA',
    'hero.copy':
      'Based in Hangzhou, GALOPADORÉ SPORT HORSES brings a rider’s perspective to international show jumping, with ties to Belgium and the Middle East.',
    'hero.primaryCta': 'Explore horses',
    'hero.secondaryCta': 'Our perspective',
    'hero.presence': 'Hangzhou · Belgium · Middle East',
    'meta.originsLabel': 'Origins',
    'meta.disciplineLabel': 'Discipline',
    'meta.disciplineValue': 'International Show Jumping',
    'hero.scrollCue': 'Scroll to explore',
    'statement.label': '01 / RIDER’S PERSPECTIVE',
    'statement.title':
      'Calm precision in every stride. Each horse is chosen for its character in the ring and its clarity of mind at home.',
    'statement.meta': 'GALOPADORÉ SPORT HORSES — 嘉洛帕多睿',
  },
  zh: {
    'nav.horses': '运动马匹',
    'nav.perspective': '骑手视角',
    'nav.origins': '血统渊源',
    'nav.inquiries': '私人洽询',
    'nav.cta': '预约品鉴',
    'hero.positioning': '马术新纪元',
    'hero.copy':
      '立足杭州，嘉洛帕多睿（GALOPADORÉ SPORT HORSES）以骑手视角甄选国际场地障碍运动马，连接比利时与中东马术资源。',
    'hero.primaryCta': '探索马匹',
    'hero.secondaryCta': '了解视角',
    'hero.presence': '杭州 · 比利时 · 中东',
    'meta.originsLabel': '国际网络',
    'meta.disciplineLabel': '专注领域',
    'meta.disciplineValue': '国际场地障碍赛',
    'hero.scrollCue': '向下探索',
    'statement.label': '01 / 骑手视角',
    'statement.title':
      '每一步皆见沉着与精准。我们以赛场表现与日常心态为尺度，甄选真正契合骑手的伙伴。',
    'statement.meta': 'GALOPADORÉ SPORT HORSES — 嘉洛帕多睿',
  },
};

const HERO_TITLE_HTML: Record<Lang, string> = {
  en: '<span class="hero__title-line">Selected with <em>purpose.</em></span><span class="hero__title-line">Presented with <em>pride.</em></span>',
  zh: '<span class="hero__title-line">匠心甄选。</span><span class="hero__title-line">荣耀呈献。</span>',
};

function setupLanguageToggle(onBeforeTitleSwap: () => void): void {
  const toggleBtn = document.querySelector<HTMLButtonElement>('#lang-toggle');
  if (!toggleBtn) return;

  let currentLang: Lang = 'en';

  const applyLanguage = (lang: Lang) => {
    currentLang = lang;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    const dict = COPY[lang];

    const heroTitle = document.querySelector<HTMLElement>('#hero-title');
    if (heroTitle) {
      onBeforeTitleSwap();
      heroTitle.innerHTML = HERO_TITLE_HTML[lang];
      heroTitle.style.opacity = '1';
    }

    document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (!key || !(key in dict)) return;
      if (key === 'hero.secondaryCta' || key === 'hero.scrollCue') {
        const span = el.querySelector('span');
        if (span) span.textContent = dict[key];
      } else {
        el.textContent = dict[key];
      }
    });

    toggleBtn.querySelectorAll<HTMLElement>('[data-lang]').forEach((opt) => {
      opt.classList.toggle('is-active', opt.dataset.lang === lang);
    });
  };

  toggleBtn.addEventListener('click', () => {
    applyLanguage(currentLang === 'en' ? 'zh' : 'en');
  });
}

async function bootstrap(): Promise<void> {
  const quality = detectQualityProfile();

  // 1. Lenis smooth scrolling tied to the shared GSAP ticker
  initSmoothScroll();

  // 2. Lazy / dynamic load of the Three.js WebGL atmospheric light shimmer overlay
  let setWebGLReveal: ((v: number) => void) | undefined;
  let setWebGLSuspended: ((suspended: boolean) => void) | undefined;
  const canvas = document.querySelector<HTMLCanvasElement>('#webgl-canvas');
  if (canvas) {
    const { initWebGL } = await import('@/webgl/scene');
    const webgl = initWebGL(canvas);
    setWebGLReveal = webgl.setReveal;
    setWebGLSuspended = webgl.setSuspended;
  }

  // 3. Adaptive quality-tier video attachment + Cutout Depth Layering + GSAP choreography
  let revertSplitText: (() => void) | undefined;
  const videoEl = document.querySelector<HTMLVideoElement>('#hero-video');
  if (videoEl) {
    attachAdaptiveHeroVideo(videoEl, quality);
    const hero = initHeroChoreography({
      videoEl,
      reducedMotion: quality.reducedMotion,
      onWebGLReveal: (v) => setWebGLReveal?.(v),
      onWebGLSuspend: (s) => setWebGLSuspended?.(s),
    });
    revertSplitText = hero.revertSplitText;
  }

  // 4. Bilingual EN / Simplified Chinese switcher
  setupLanguageToggle(() => revertSplitText?.());
}

void bootstrap();
