import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createViewportGuard, initMotionCore, wireCommonUI } from '../../../shared/motion-core.js';

let motionEnabled = true;
let core = initMotionCore({ enabled: true });
let cleanups = [];

function mountLevel1({ skipHero = false } = {}) {
  cleanups.forEach((fn) => fn());
  cleanups = [];

  const preloader = document.querySelector('[data-l1-preloader]');
  const preFill = document.querySelector('[data-l1-fill]');
  const preCount = document.querySelector('[data-l1-count]');
  const heroBgWrap = document.querySelector('.l1-hero-bg-wrap');
  const heroImg = document.querySelector('.l1-hero-img');
  const progressHairline = document.querySelector('[data-l1-progress]');
  const marqueeContainer = document.querySelector('[data-l1-marquee]');
  const marqueeTrack = document.querySelector('[data-l1-marquee-track]');

  if (!motionEnabled) {
    if (preloader) preloader.style.display = 'none';
    gsap.set('[data-animate-hidden], [data-l1-reveal], [data-l1-card]', {
      autoAlpha: 1,
      opacity: 1,
      clearProps: 'transform',
    });
    gsap.set(heroBgWrap, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
    gsap.set('[data-l1-mask]', { clipPath: 'inset(0% 0% 0% 0% round 14px)' });
    gsap.set('[data-l1-hero-line], .l1-hero-img, .l1-parallax-img, [data-l1-marquee-track], [data-l1-magnetic], [data-l1-tilt]', {
      clearProps: 'transform',
    });
    return;
  }

  const ctx = gsap.context(() => {
    const lines = gsap.utils.toArray('[data-l1-hero-line]');
    const reveals = gsap.utils.toArray('.l1-header, .l1-hero-meta, .l1-hero-foot');

    if (skipHero) {
      if (preloader) preloader.style.display = 'none';
      gsap.set(heroBgWrap, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
      gsap.set(heroImg, { scale: 1 });
      gsap.set(lines, { yPercent: 0, opacity: 1 });
      gsap.set(reveals, { autoAlpha: 1, y: 0 });
    } else {
      if (preloader) preloader.style.display = 'grid';
      const counter = { val: 0 };
      const tl = gsap.timeline({
        defaults: { ease: 'editorial' },
        onComplete: () => {
          if (preloader) preloader.style.display = 'none';
        },
      });
      tl.fromTo(preFill, { scaleX: 0 }, { scaleX: 1, duration: 0.72, ease: 'power2.inOut' }, 0)
        .to(
          counter,
          {
            val: 100,
            duration: 0.72,
            ease: 'power2.inOut',
            onUpdate: () => {
              if (preCount) preCount.textContent = `${String(Math.round(counter.val)).padStart(2, '0')}%`;
            },
          },
          0
        )
        .to('.l1-preloader-pill', { scale: 0.92, autoAlpha: 0, duration: 0.22 }, 0.68)
        .to(preloader, { autoAlpha: 0, duration: 0.28, ease: 'power2.out' }, 0.74)
        .fromTo(
          heroBgWrap,
          { clipPath: 'inset(34% 30% 34% 30% round 999px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.05, ease: 'cinematic' },
          0.74
        )
        .fromTo(heroImg, { scale: 1.18 }, { scale: 1.0, duration: 1.25, ease: 'editorial', force3D: true }, 0.74)
        .fromTo(lines, { yPercent: 112, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.95, stagger: 0.11 }, 0.98)
        .fromTo(reveals, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08 }, 1.18);
    }

    // Scroll Narrative Staggers
    gsap.utils.toArray('[data-l1-reveal]').forEach((block) => {
      gsap.set(block, { force3D: true });
      gsap.from(block, {
        y: 44,
        autoAlpha: 0,
        duration: 0.92,
        force3D: true,
        ease: 'editorial',
        scrollTrigger: {
          trigger: block,
          start: 'top 86%',
          once: true,
        },
      });
    });

    // Clip-Path Mask Reveals (Curtain + Diagonal Polygon)
    gsap.utils.toArray('[data-l1-mask]').forEach((frame, idx) => {
      const kind = frame.dataset.l1Mask;
      const fromClip =
        kind === 'diagonal'
          ? 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)'
          : 'inset(100% 0% 0% 0% round 14px)';
      const toClip =
        kind === 'diagonal'
          ? 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'
          : 'inset(0% 0% 0% 0% round 14px)';
      gsap.fromTo(
        frame,
        { clipPath: fromClip },
        {
          clipPath: toClip,
          duration: 1.1,
          delay: (idx % 2) * 0.12,
          ease: 'cinematic',
          scrollTrigger: {
            trigger: frame,
            start: 'top 85%',
            once: true,
          },
        }
      );
    });

    // Staggered Offering Ledger Cards
    gsap.set('[data-l1-card]', { force3D: true });
    gsap.from('[data-l1-card]', {
      y: 34,
      scale: 0.96,
      autoAlpha: 0,
      duration: 0.8,
      stagger: 0.075,
      force3D: true,
      ease: 'editorial',
      scrollTrigger: {
        trigger: '#menu-cards-grid',
        start: 'top 84%',
        once: true,
      },
    });

    // Unmistakable Multi-Depth Parallax (±70px)
    gsap.utils.toArray('[data-l1-parallax]').forEach((box) => {
      const amp = Number(box.dataset.l1Parallax || 70);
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
            scrub: 0.8,
          },
        }
      );
    });

    // Interactive Desktop Polish (Magnetic Buttons & Clamped 3D Tilt Cards)
    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine)', () => {
      gsap.utils.toArray('[data-l1-magnetic]').forEach((btn) => {
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });
        let rect = null;
        btn.addEventListener('mouseenter', () => (rect = btn.getBoundingClientRect()));
        btn.addEventListener(
          'pointermove',
          (e) => {
            if (!rect) return;
            const dx = e.clientX - (rect.left + rect.width / 2);
            const dy = e.clientY - (rect.top + rect.height / 2);
            xTo(gsap.utils.clamp(-11, 11, dx * 0.25));
            yTo(gsap.utils.clamp(-11, 11, dy * 0.25));
          },
          { passive: true }
        );
        btn.addEventListener('mouseleave', () => {
          rect = null;
          gsap.to(btn, { x: 0, y: 0, duration: 0.65, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
        });
      });

      gsap.utils.toArray('[data-l1-tilt]').forEach((card) => {
        gsap.set(card, { transformPerspective: 900 });
        const rXTo = gsap.quickTo(card, 'rotateX', { duration: 0.4, ease: 'power3.out' });
        const rYTo = gsap.quickTo(card, 'rotateY', { duration: 0.4, ease: 'power3.out' });
        let rect = null;
        card.addEventListener('mouseenter', () => (rect = card.getBoundingClientRect()));
        card.addEventListener(
          'pointermove',
          (e) => {
            if (!rect || !rect.width || !rect.height) return;
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            rYTo(gsap.utils.clamp(-6, 6, nx * 12));
            rXTo(gsap.utils.clamp(-6, 6, -ny * 12));
          },
          { passive: true }
        );
        card.addEventListener('mouseleave', () => {
          rect = null;
          gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.55, ease: 'power3.out', overwrite: 'auto' });
        });
      });
    });
  });
  cleanups.push(() => ctx.revert());

  // Velocity-Reactive Marquee & Header Scroll Progress
  let xPct = 0;
  let smoothVel = 0;
  let lastY = core.lenis ? core.lenis.scroll : window.scrollY;
  let marqueeActive = true;

  const tick = () => {
    const sy = core.lenis ? core.lenis.scroll : window.scrollY;
    const rawDelta = sy - lastY;
    lastY = sy;
    const maxDoc = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    if (progressHairline) {
      progressHairline.style.transform = `scaleX(${gsap.utils.clamp(0, 1, sy / maxDoc).toFixed(4)})`;
    }

    if (marqueeTrack && marqueeActive) {
      const sourceVel = core.lenis && Math.abs(core.lenis.velocity) > 0.01 ? core.lenis.velocity : rawDelta;
      const clampedVel = gsap.utils.clamp(-14, 14, sourceVel);
      smoothVel += (clampedVel - smoothVel) * 0.1;
      xPct -= 0.042 + smoothVel * 0.022;
      if (xPct <= -50) xPct += 50;
      if (xPct > 0) xPct -= 50;
      gsap.set(marqueeTrack, {
        xPercent: xPct,
        skewX: gsap.utils.clamp(-4, 4, smoothVel * 0.28),
        force3D: true,
      });
    }
  };
  gsap.ticker.add(tick);
  cleanups.push(() => gsap.ticker.remove(tick));

  if (marqueeContainer) {
    cleanups.push(
      createViewportGuard(marqueeContainer, {
        onEnter: () => (marqueeActive = true),
        onLeave: () => (marqueeActive = false),
      })
    );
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
  getStats: () => {
    const heroBg = document.querySelector('.l1-hero-bg-wrap');
    const heroImg = document.querySelector('.l1-hero-img');
    const originFrame = document.querySelector('[data-l1-mask="curtain"]');
    const pImgs = [...document.querySelectorAll('.l1-parallax-img')];
    return {
      tier: 1,
      enabled: motionEnabled,
      pinSpacers: document.querySelectorAll('.pin-spacer').length,
      heroClipPath: heroBg ? getComputedStyle(heroBg).clipPath : null,
      heroImgTransform: heroImg ? getComputedStyle(heroImg).transform : null,
      originMaskClip: originFrame ? getComputedStyle(originFrame).clipPath : null,
      parallaxTransforms: pImgs.map((el) => getComputedStyle(el).transform),
      marqueeTransform: document.querySelector('[data-l1-marquee-track]')
        ? getComputedStyle(document.querySelector('[data-l1-marquee-track]')).transform
        : null,
    };
  },
};
