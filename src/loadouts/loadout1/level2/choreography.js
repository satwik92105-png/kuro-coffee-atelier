import gsap from 'gsap';
import { createViewportGuard } from '../../../shared/motion-core.js';
import { restoreSplitText, splitText3D, splitWordsOnly } from '../../../shared/text-splitter.js';
import { initCursorHUD } from './cursor-hud.js';

const CHAPTERS = [
  { id: 1, title: 'EXTRACTION', hexA: '#0A0908', hexB: '#382314', hexRim: '#C8A87E' },
  { id: 2, title: 'THE STORY', hexA: '#0E0B09', hexB: '#332114', hexRim: '#DCC8B0' },
  { id: 3, title: 'CHRONICLE', hexA: '#120E0B', hexB: '#3D2716', hexRim: '#E2C49A' },
  { id: 4, title: 'ATELIER MENU', hexA: '#0B0908', hexB: '#2A1D13', hexRim: '#C8A87E' },
  { id: 5, title: 'TASTING ROOM', hexA: '#080706', hexB: '#312014', hexRim: '#DCC8B0' },
];

export function mountStickyAtelier(rootEl, { lenis = null, enabled = true, skipPreloader = false, loadWebGL }) {
  const cleanups = [];
  const splitEls = [...rootEl.querySelectorAll('[data-split-3d]')];
  const storyCopyEl = rootEl.querySelector('[data-story-copy]');

  if (!enabled) {
    splitEls.forEach(restoreSplitText);
    if (storyCopyEl?.dataset.wordsDone === '1') {
      storyCopyEl.textContent = storyCopyEl.dataset.originalText || storyCopyEl.textContent;
      delete storyCopyEl.dataset.splitDone;
      delete storyCopyEl.dataset.wordsDone;
    }
    const preloader = rootEl.querySelector('.liquid-preloader');
    if (preloader) preloader.style.display = 'none';
    const canvas = document.getElementById('kuro-webgl-canvas');
    if (canvas) canvas.style.display = 'none';

    gsap.set('.hud-chrome, [data-animate-hidden]', { autoAlpha: 1, opacity: 1, clearProps: 'transform' });
    gsap.set('.hero-curtain-shell', { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
    gsap.set('.sticky-stage', { opacity: 1, clearProps: 'transform' });
    gsap.set('.h-gallery-track, .h-card, .story-glass-card, .parallax-col, .ledger-card', {
      clearProps: 'transform',
      opacity: 1,
    });
    return {
      getStats: () => ({ enabled: false, activeChapter: 1, progress: 0, pinSpacers: 0, webgl: null }),
      getJumpTarget: (chNum) => {
        const el = rootEl.querySelector(`[data-chapter="${chNum}"]`);
        return el ? el.getBoundingClientRect().top + window.scrollY : 0;
      },
      refresh: () => {},
      unmount: () => {},
    };
  }

  const canvas = document.getElementById('kuro-webgl-canvas');
  if (canvas) canvas.style.display = 'block';

  const heroChars = [];
  rootEl.querySelectorAll('.hero-title [data-split-3d]').forEach((el) => heroChars.push(...splitText3D(el)));

  const sectionSplits = [];
  rootEl.querySelectorAll('.editorial-h2[data-split-3d]').forEach((el) => {
    sectionSplits.push({ el, words: splitWordsOnly(el) });
  });

  const storyWords = splitWordsOnly(storyCopyEl);
  if (storyCopyEl) storyCopyEl.dataset.wordsDone = '1';

  const horizontalState = { currentX: 0, maxTravelX: 0 };
  const parallaxState = { ys: [0, 0] };
  let webgl = null;
  let unmounted = false;
  let lastDocProgress = 0;

  if (loadWebGL) {
    loadWebGL({
      canvas,
      lenis,
      getHorizontalState: () => horizontalState,
      getParallaxY: (idx) => parallaxState.ys[idx] || 0,
      getDocProgress: () => lastDocProgress,
    }).then((inst) => {
      if (unmounted) {
        inst?.destroy?.();
        return;
      }
      webgl = inst;
      if (webgl && skipPreloader) {
        webgl.setHeroUniforms?.({ zoom: 1.0, clipInset: [0, 0, 0, 0], radiusPx: 0 });
      }
    });
  }

  const preloaderEl = rootEl.querySelector('.liquid-preloader');
  const goldFillEl = rootEl.querySelector('.preloader-gold-fill');
  const counterEl = rootEl.querySelector('.preloader-counter');
  const curtainEl = rootEl.querySelector('[data-hero-curtain]');
  const heroMedia = rootEl.querySelector('.hero-media');
  const hiddenEls = rootEl.querySelectorAll('[data-animate-hidden]');

  const heroRunway = rootEl.querySelector('.chapter-runway--hero');
  const storyRunway = rootEl.querySelector('.chapter-runway--story');
  const chronicleRunway = rootEl.querySelector('.chapter-runway--chronicle');
  const menuSection = rootEl.querySelector('.menu-atelier-section');
  const visitRunway = rootEl.querySelector('.chapter-runway--visit');

  const heroStage = rootEl.querySelector('[data-chapter-stage="1"]');
  const storyStage = rootEl.querySelector('[data-chapter-stage="2"]');
  const chronicleStage = rootEl.querySelector('[data-chapter-stage="3"]');

  const storyCards = [...rootEl.querySelectorAll('[data-story-card]')];
  const hTrack = document.getElementById('h-gallery-track');
  const hViewport = rootEl.querySelector('.h-gallery-viewport');
  const hCards = [...rootEl.querySelectorAll('.h-card')];
  const chronicleStepEl = document.getElementById('chronicle-step-count');
  const chronicleBarEl = document.getElementById('chronicle-bar-fill');
  const parallaxCols = [...rootEl.querySelectorAll('[data-parallax-col]')];

  const hudDigitRail = document.getElementById('hud-digit-rail');
  const hudChapterName = document.getElementById('hud-chapter-name');
  const hudProgressFill = document.getElementById('hud-progress-fill');
  const hudPercent = document.getElementById('hud-percent');
  const hudNavLinks = [...rootEl.querySelectorAll('[data-jump-chapter]')];

  const metrics = {
    vh: window.innerHeight,
    maxDocScroll: 1,
    heroTop: 0,
    heroH: 0,
    storyTop: 0,
    storyH: 0,
    chronicleTop: 0,
    chronicleH: 0,
    menuTop: 0,
    menuH: 0,
    visitTop: 0,
    visitH: 0,
  };

  const measureLayout = () => {
    const sy = window.scrollY;
    metrics.vh = Math.max(1, window.innerHeight);
    metrics.maxDocScroll = Math.max(1, document.documentElement.scrollHeight - metrics.vh);

    const readBox = (el) => {
      if (!el) return { top: 0, height: metrics.vh };
      const r = el.getBoundingClientRect();
      return { top: r.top + sy, height: r.height };
    };

    const hB = readBox(heroRunway);
    const sB = readBox(storyRunway);
    const cB = readBox(chronicleRunway);
    const mB = readBox(menuSection);
    const vB = readBox(visitRunway);

    metrics.heroTop = hB.top;
    metrics.heroH = hB.height;
    metrics.storyTop = sB.top;
    metrics.storyH = sB.height;
    metrics.chronicleTop = cB.top;
    metrics.chronicleH = cB.height;
    metrics.menuTop = mB.top;
    metrics.menuH = mB.height;
    metrics.visitTop = vB.top;
    metrics.visitH = vB.height;

    if (hTrack && hViewport) {
      horizontalState.maxTravelX = Math.max(0, hTrack.scrollWidth - hViewport.clientWidth + 64);
    }
    webgl?.measure?.();
  };

  measureLayout();
  let resizeTimer = null;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measureLayout, 60);
  };
  window.addEventListener('resize', onResize, { passive: true });
  const ro = new ResizeObserver(onResize);
  ro.observe(document.body);
  cleanups.push(() => {
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    ro.disconnect();
  });

  cleanups.push(initCursorHUD(lenis));

  const ctx = gsap.context(() => {
    if (skipPreloader) {
      if (preloaderEl) preloaderEl.style.display = 'none';
      gsap.set(curtainEl, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
      gsap.set(heroMedia, { scale: 1 });
      gsap.set(heroChars, { rotateX: 0, yPercent: 0, opacity: 1 });
      gsap.set(hiddenEls, { autoAlpha: 1, y: 0 });
    } else {
      if (preloaderEl) preloaderEl.style.display = 'grid';
      const bootState = { zoom: 1.24, insetY: 0.36, insetX: 0.34, radius: 999 };
      const counterObj = { val: 0 };

      const heroTl = gsap.timeline({
        defaults: { ease: 'cinematic' },
        onComplete: () => {
          if (preloaderEl) preloaderEl.style.display = 'none';
        },
      });

      heroTl
        .fromTo(goldFillEl, { scaleX: 0 }, { scaleX: 1, transformOrigin: 'left center', duration: 1.0, ease: 'power2.inOut' }, 0)
        .to(
          counterObj,
          {
            val: 100,
            duration: 1.0,
            ease: 'power2.inOut',
            onUpdate: () => {
              if (counterEl) counterEl.textContent = String(Math.round(counterObj.val)).padStart(2, '0');
            },
          },
          0
        )
        .to('.preloader-pill', { scale: 0.92, autoAlpha: 0, duration: 0.22 }, 0.96)
        .to(preloaderEl, { autoAlpha: 0, duration: 0.32, ease: 'power2.out' }, 1.02)
        .fromTo(
          curtainEl,
          { clipPath: 'inset(36% 34% 36% 34% round 999px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.1 },
          1.02
        )
        .fromTo(heroMedia, { scale: 1.24 }, { scale: 1.0, duration: 1.25, ease: 'editorial' }, 1.02)
        .to(
          bootState,
          {
            zoom: 1.0,
            insetY: 0,
            insetX: 0,
            radius: 0,
            duration: 1.1,
            ease: 'cinematic',
            onUpdate: () => {
              webgl?.setHeroUniforms?.({
                zoom: bootState.zoom,
                clipInset: [bootState.insetY, bootState.insetX, bootState.insetY, bootState.insetX],
                radiusPx: bootState.radius,
              });
            },
          },
          1.02
        )
        .fromTo(
          heroChars,
          { rotateX: -72, yPercent: 115, opacity: 0 },
          { rotateX: 0, yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.018, ease: 'editorial' },
          1.3
        )
        .fromTo(
          hiddenEls,
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'editorial' },
          1.52
        );
    }

    sectionSplits.forEach(({ el, words }) => {
      gsap.set(words, { rotateX: -35, yPercent: 75, opacity: 0 });
      cleanups.push(
        createViewportGuard(el, {
          onEnter: () => {
            gsap.to(words, {
              rotateX: 0,
              yPercent: 0,
              opacity: 1,
              duration: 0.82,
              stagger: 0.045,
              ease: 'editorial',
              overwrite: 'auto',
            });
          },
          onLeave: () => {},
        })
      );
    });

    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine)', () => {
      rootEl.querySelectorAll('[data-magnetic]').forEach((btn) => {
        const label = btn.querySelector('.magnetic-label') || btn;
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });
        const lxTo = gsap.quickTo(label, 'x', { duration: 0.35, ease: 'power3.out' });
        const lyTo = gsap.quickTo(label, 'y', { duration: 0.35, ease: 'power3.out' });
        let rect = null;
        btn.addEventListener('mouseenter', () => (rect = btn.getBoundingClientRect()));
        btn.addEventListener(
          'pointermove',
          (e) => {
            if (!rect) return;
            const dx = e.clientX - (rect.left + rect.width / 2);
            const dy = e.clientY - (rect.top + rect.height / 2);
            xTo(gsap.utils.clamp(-10, 10, dx * 0.24));
            yTo(gsap.utils.clamp(-10, 10, dy * 0.24));
            lxTo(gsap.utils.clamp(-5, 5, dx * 0.1));
            lyTo(gsap.utils.clamp(-5, 5, dy * 0.1));
          },
          { passive: true }
        );
        btn.addEventListener('mouseleave', () => {
          rect = null;
          gsap.to([btn, label], { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
        });
      });

      rootEl.querySelectorAll('[data-tilt-card]').forEach((card) => {
        gsap.set(card, { transformPerspective: 900 });
        const rXTo = gsap.quickTo(card, 'rotateX', { duration: 0.45, ease: 'power3.out' });
        const rYTo = gsap.quickTo(card, 'rotateY', { duration: 0.45, ease: 'power3.out' });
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
          gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
        });
      });
    });
  }, rootEl);

  cleanups.push(() => ctx.revert());

  let activeChapter = 1;
  let lastPercent = -1;
  let smoothVel = 0;
  let lastScroll = lenis ? lenis.scroll : window.scrollY;
  let smoothHorizontalX = 0;
  let smoothStoryZoom = 1.04;
  const wordOpacities = new Float32Array(storyWords.length).fill(-1);
  let lastHeroA = -1;
  let lastStoryA = -1;
  let lastChronA = -1;

  const updateHUD = (nextChapter, docProgress) => {
    const clampedPct = Math.round(gsap.utils.clamp(0, 1, docProgress) * 100);
    if (clampedPct !== lastPercent) {
      lastPercent = clampedPct;
      if (hudPercent) hudPercent.textContent = `${String(clampedPct).padStart(2, '0')}%`;
      if (hudProgressFill) hudProgressFill.style.transform = `scaleX(${gsap.utils.clamp(0, 1, docProgress)})`;
    }

    if (nextChapter !== activeChapter) {
      activeChapter = nextChapter;
      const meta = CHAPTERS[activeChapter - 1] || CHAPTERS[0];
      if (hudChapterName) hudChapterName.textContent = meta.title;
      if (hudDigitRail) {
        gsap.to(hudDigitRail, { yPercent: -(activeChapter - 1) * 20, duration: 0.45, ease: 'editorial', overwrite: 'auto' });
      }
      hudNavLinks.forEach((lnk) => lnk.classList.toggle('is-active', Number(lnk.dataset.jumpChapter) === activeChapter));
      webgl?.setThemeColors?.(meta.hexA, meta.hexB, meta.hexRim);
    }
  };

  const tick = () => {
    const sy = lenis ? lenis.scroll : window.scrollY;
    const rawDelta = sy - lastScroll;
    lastScroll = sy;
    const sourceVel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : rawDelta;
    smoothVel += (gsap.utils.clamp(-16, 16, sourceVel) - smoothVel) * 0.12;

    const vh = metrics.vh;
    const docProgress = gsap.utils.clamp(0, 1, sy / metrics.maxDocScroll);
    lastDocProgress = docProgress;

    const heroMaxTravel = Math.max(1, metrics.heroH - vh);
    const heroExitP = gsap.utils.clamp(0, 1, (sy - heroMaxTravel * 0.25) / Math.max(1, vh * 0.34));
    const heroAlpha = 1 - heroExitP;
    if (heroStage && Math.abs(heroAlpha - lastHeroA) > 0.002) {
      lastHeroA = heroAlpha;
      heroStage.style.opacity = String(heroAlpha.toFixed(3));
      heroStage.style.pointerEvents = heroAlpha > 0.2 ? 'auto' : 'none';
    }
    webgl?.setRunwayAlpha?.(heroRunway, heroAlpha);

    const storyRel = sy - metrics.storyTop;
    const storyTravel = Math.max(1, metrics.storyH - vh);
    const storyFadeIn = gsap.utils.clamp(0, 1, (storyRel + vh * 0.22) / (vh * 0.34));
    const storyFadeOut = gsap.utils.clamp(0, 1, (sy - (metrics.storyTop + storyTravel * 0.62)) / (vh * 0.34));
    const storyAlpha = storyFadeIn * (1 - storyFadeOut);

    if (storyStage && Math.abs(storyAlpha - lastStoryA) > 0.002) {
      lastStoryA = storyAlpha;
      storyStage.style.opacity = String(storyAlpha.toFixed(3));
      storyStage.style.pointerEvents = storyAlpha > 0.2 ? 'auto' : 'none';
    }
    webgl?.setRunwayAlpha?.(storyRunway, storyAlpha);

    const storyP = gsap.utils.clamp(0, 1, storyRel / Math.max(1, storyTravel * 0.68));
    smoothStoryZoom += (1.04 + storyP * 0.14 - smoothStoryZoom) * 0.12;
    webgl?.setStoryUniforms?.({ zoom: smoothStoryZoom, panY: (storyP - 0.5) * 0.045 });

    if (storyWords.length > 0 && storyAlpha > 0.01) {
      const litSpan = 0.08 + storyP * 0.72;
      for (let i = 0; i < storyWords.length; i++) {
        const wStart = (i / storyWords.length) * 0.72;
        const wP = gsap.utils.clamp(0, 1, (litSpan - wStart) / 0.12);
        const op = Number((0.14 + wP * 0.86).toFixed(3));
        if (Math.abs(op - wordOpacities[i]) > 0.002) {
          wordOpacities[i] = op;
          storyWords[i].style.opacity = String(op);
        }
      }
    }

    if (storyAlpha > 0.01) {
      storyCards.forEach((card, i) => {
        const cP = gsap.utils.clamp(0, 1, (storyP - i * 0.16) / 0.36);
        card.style.transform = `translate3d(0, ${((1 - cP) * (46 + i * 16)).toFixed(2)}px, 0)`;
        card.style.opacity = String((0.15 + cP * 0.85).toFixed(3));
      });
    }

    const chronRel = sy - metrics.chronicleTop;
    const chronTravel = Math.max(1, metrics.chronicleH - vh);
    const chronAlpha = gsap.utils.clamp(0, 1, (chronRel + vh * 0.32) / (vh * 0.36));

    if (chronicleStage && Math.abs(chronAlpha - lastChronA) > 0.002) {
      lastChronA = chronAlpha;
      chronicleStage.style.opacity = String(chronAlpha.toFixed(3));
      chronicleStage.style.pointerEvents = chronAlpha > 0.2 ? 'auto' : 'none';
    }
    webgl?.setRunwayAlpha?.(chronicleRunway, chronAlpha);

    const hP = gsap.utils.clamp(0, 1, (chronRel - vh * 0.05) / Math.max(1, chronTravel * 0.86));
    smoothHorizontalX += (-horizontalState.maxTravelX * hP - smoothHorizontalX) * 0.14;
    horizontalState.currentX = smoothHorizontalX;
    if (hTrack) hTrack.style.transform = `translate3d(${smoothHorizontalX.toFixed(2)}px, 0, 0)`;

    const skewDeg = gsap.utils.clamp(-4.5, 4.5, smoothVel * 0.32);
    hCards.forEach((card, idx) => {
      card.style.transform = `skewX(${skewDeg.toFixed(2)}deg)`;
      const cardShift = (hP - idx / Math.max(1, hCards.length - 1)) * 0.08;
      webgl?.setHorizontalCardPan?.(idx, gsap.utils.clamp(-0.08, 0.08, cardShift));
    });

    if (chronicleBarEl) chronicleBarEl.style.transform = `scaleX(${hP.toFixed(4)})`;
    if (chronicleStepEl) {
      chronicleStepEl.textContent = `${String(Math.min(4, Math.max(1, Math.floor(hP * 3.99) + 1))).padStart(2, '0')} — 04`;
    }

    const menuCenter = metrics.menuTop + metrics.menuH * 0.45;
    const menuViewProgress = gsap.utils.clamp(-1, 1, (sy + vh * 0.5 - menuCenter) / Math.max(1, vh));
    parallaxCols.forEach((col, idx) => {
      const yShift = menuViewProgress * Number(col.dataset.parallaxCol || 0);
      parallaxState.ys[idx] = yShift;
      col.style.transform = `translate3d(0, ${yShift.toFixed(2)}px, 0)`;
      webgl?.setParallaxPan?.(idx, menuViewProgress * 0.045 * (idx === 0 ? -1 : 1));
    });

    let nextChapter = 1;
    if (sy >= metrics.visitTop - vh * 0.35) nextChapter = 5;
    else if (sy >= metrics.menuTop - vh * 0.45) nextChapter = 4;
    else if (sy >= metrics.chronicleTop - vh * 0.15) nextChapter = 3;
    else if (sy >= metrics.storyTop - vh * 0.15) nextChapter = 2;

    updateHUD(nextChapter, docProgress);
  };

  gsap.ticker.add(tick);
  cleanups.push(() => gsap.ticker.remove(tick));

  return {
    getStats: () => ({
      enabled: true,
      activeChapter,
      progress: Number((lastPercent / 100).toFixed(2)),
      pinSpacers: document.querySelectorAll('.pin-spacer').length,
      hudChapter: hudChapterName?.textContent || '',
      hudPercent: hudPercent?.textContent || '',
      horizontalX: Number(smoothHorizontalX.toFixed(2)),
      storyFirstWordOpacity: storyWords[0] ? Number(storyWords[0].style.opacity || 0.14) : null,
      parallaxLeftY: Number((parallaxState.ys[0] || 0).toFixed(2)),
      parallaxRightY: Number((parallaxState.ys[1] || 0).toFixed(2)),
      webgl: webgl ? webgl.getStats() : null,
    }),
    getJumpTarget: (chNum) => {
      const vh = metrics.vh;
      if (chNum === 1) return 0;
      if (chNum === 2) return metrics.storyTop + Math.max(0, (metrics.storyH - vh) * 0.55);
      if (chNum === 3) return metrics.chronicleTop + Math.max(0, (metrics.chronicleH - vh) * 0.45);
      if (chNum === 4) return metrics.menuTop - 20;
      return metrics.visitTop + Math.max(0, (metrics.visitH - vh) * 0.6);
    },
    refresh: measureLayout,
    unmount: () => {
      unmounted = true;
      webgl?.destroy?.();
      webgl = null;
      cleanups.forEach((fn) => fn());
    },
  };
}
