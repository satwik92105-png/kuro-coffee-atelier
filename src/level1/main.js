import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createViewportGuard, initMotionCore, wireCommonUI } from '../shared/motion-core.js';

let motionEnabled = true;
let core = initMotionCore({ enabled: true });
let cleanups = [];

function mountLevel1({ skipHero = false } = {}) {
  cleanups.forEach((fn) => fn());
  cleanups = [];

  if (!motionEnabled) {
    gsap.set('[data-animate-hidden], [data-l1-reveal], [data-l1-card]', {
      autoAlpha: 1,
      opacity: 1,
      clearProps: 'transform',
    });
    gsap.set('[data-l1-hero-line], .l1-hero-img, .l1-parallax-img, [data-l1-marquee-track]', {
      clearProps: 'transform',
    });
    return;
  }

  const ctx = gsap.context(() => {
    // 1. Clean Hero Editorial Entrance
    const lines = gsap.utils.toArray('[data-l1-hero-line]');
    const reveals = gsap.utils.toArray('.l1-header, .l1-hero-meta, .l1-hero-foot');
    const heroImg = document.querySelector('.l1-hero-img');

    if (skipHero) {
      gsap.set(lines, { yPercent: 0, opacity: 1 });
      gsap.set(reveals, { autoAlpha: 1, y: 0 });
      gsap.set(heroImg, { scale: 1 });
    } else {
      const tl = gsap.timeline({ defaults: { ease: 'editorial' } });
      tl.fromTo(heroImg, { scale: 1.1 }, { scale: 1.0, duration: 1.35, ease: 'cinematic' }, 0)
        .fromTo(lines, { yPercent: 108, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.0, stagger: 0.1 }, 0.12)
        .fromTo(reveals, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.85, stagger: 0.08 }, 0.35);
    }

    // 2. Smooth Scroll Editorial Reveals
    gsap.utils.toArray('[data-l1-reveal]').forEach((block) => {
      gsap.set(block, { force3D: true });
      gsap.from(block, {
        y: 34,
        autoAlpha: 0,
        duration: 0.9,
        force3D: true,
        ease: 'editorial',
        scrollTrigger: {
          trigger: block,
          start: 'top 84%',
          once: true,
        },
      });
    });

    gsap.set('[data-l1-card]', { force3D: true });
    gsap.from('[data-l1-card]', {
      y: 28,
      autoAlpha: 0,
      duration: 0.75,
      stagger: 0.07,
      force3D: true,
      ease: 'editorial',
      scrollTrigger: {
        trigger: '#menu-cards-grid',
        start: 'top 82%',
        once: true,
      },
    });

    // 3. Soft Image Parallax inside Overflow Containers
    gsap.utils.toArray('[data-l1-parallax]').forEach((box) => {
      const amp = Number(box.dataset.l1Parallax || 28);
      const img = box.querySelector('.l1-parallax-img');
      if (!img) return;
      gsap.fromTo(
        img,
        { y: -amp, force3D: true },
        {
          y: amp,
          force3D: true,
          ease: 'none',
          scrollTrigger: {
            trigger: box,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.85,
          },
        }
      );
    });
  });
  cleanups.push(() => ctx.revert());

  // 4. Viewport-Guarded Editorial Marquee
  const marqueeContainer = document.querySelector('[data-l1-marquee]');
  const marqueeTrack = document.querySelector('[data-l1-marquee-track]');
  if (marqueeContainer && marqueeTrack) {
    let xPct = 0;
    let active = true;
    const stepMarquee = () => {
      if (!active) return;
      xPct -= 0.035;
      if (xPct <= -50) xPct += 50;
      gsap.set(marqueeTrack, { xPercent: xPct, force3D: true });
    };
    gsap.ticker.add(stepMarquee);
    const stopGuard = createViewportGuard(marqueeContainer, {
      onEnter: () => (active = true),
      onLeave: () => (active = false),
    });
    cleanups.push(() => {
      gsap.ticker.remove(stepMarquee);
      stopGuard();
    });
  }
}

mountLevel1({ skipHero: false });
document.querySelectorAll('img').forEach((img) => img.decode?.().catch(() => {}));

wireCommonUI({
  getLenis: () => core.lenis,
  onToggleMotion: (next) => {
    motionEnabled = next;
    core.destroy();
    core = initMotionCore({ enabled: next });
    mountLevel1({ skipHero: true });
  },
  onFilterRefresh: () => ScrollTrigger.refresh(),
});

// Smooth Anchor Links
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const id = anchor.getAttribute('href');
    if (!id || id === '#') return;
    const el = document.querySelector(id);
    if (el && core.lenis) {
      e.preventDefault();
      core.lenis.scrollTo(el, { offset: -64 });
    }
  });
});

window.__kuroTier = {
  tier: 1,
  getStats: () => ({
    tier: 1,
    enabled: motionEnabled,
    pinSpacers: document.querySelectorAll('.pin-spacer').length,
    marqueeTransform: document.querySelector('[data-l1-marquee-track]')
      ? getComputedStyle(document.querySelector('[data-l1-marquee-track]')).transform
      : null,
  }),
};
