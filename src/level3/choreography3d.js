import gsap from 'gsap';
import { createViewportGuard } from '../shared/motion-core.js';
import { restoreSplitText, splitText3D, splitWordsOnly } from '../shared/text-splitter.js';
import { initCursorHUD } from './cursor-hud.js';

const CHAPTERS = [
  { id: 1, title: 'EXTRACTION', hexA: '#0A0908', hexB: '#382314', hexRim: '#C8A87E' },
  { id: 2, title: 'THE STORY', hexA: '#0E0B09', hexB: '#332114', hexRim: '#DCC8B0' },
  { id: 3, title: 'CHRONICLE', hexA: '#120E0B', hexB: '#3D2716', hexRim: '#E2C49A' },
  { id: 4, title: 'ATELIER MENU', hexA: '#0B0908', hexB: '#2A1D13', hexRim: '#C8A87E' },
  { id: 5, title: 'TASTING ROOM', hexA: '#080706', hexB: '#312014', hexRim: '#DCC8B0' },
];

export const ORIGIN_MOODS = {
  ethiopia: {
    id: 'ethiopia',
    label: 'GUJI URAGA · 2,150M',
    accent: '#C8A87E',
    glow: 'rgba(200, 168, 126, 0.24)',
    temp: '93.0°C',
    altitude: '2,150m',
    process: 'Washed Heirloom',
    tds: 'TDS 1.44%',
    base: '#0A0908',
    crest: '#3D2514',
    rim: '#C8A87E',
    curve: 'M0,76 C55,74 88,28 145,22 C205,16 250,48 320,30',
    heroCurve: 'M0,48 C55,46 88,16 145,12 C205,9 250,30 320,18',
    heroFill: 'M0,48 C55,46 88,16 145,12 C205,9 250,30 320,18 L320,56 L0,56 Z',
  },
  colombia: {
    id: 'colombia',
    label: 'HUILA PINK BOURBON · 1,880M',
    accent: '#D97E54',
    glow: 'rgba(217, 126, 84, 0.25)',
    temp: '91.5°C',
    altitude: '1,880m',
    process: 'Thermal Shock',
    tds: 'TDS 1.52%',
    base: '#0D0707',
    crest: '#461C14',
    rim: '#E0875C',
    curve: 'M0,78 C55,66 95,40 150,18 C210,10 265,24 320,16',
    heroCurve: 'M0,49 C55,41 95,25 150,11 C210,6 265,15 320,10',
    heroFill: 'M0,49 C55,41 95,25 150,11 C210,6 265,15 320,10 L320,56 L0,56 Z',
  },
  geisha: {
    id: 'geisha',
    label: 'BOQUETE GEISHA · 1,950M',
    accent: '#9EC5A8',
    glow: 'rgba(158, 197, 168, 0.22)',
    temp: '92.0°C',
    altitude: '1,950m',
    process: 'Slow Natural',
    tds: 'TDS 1.39%',
    base: '#070B09',
    crest: '#153428',
    rim: '#A6D4B2',
    curve: 'M0,74 C50,52 98,16 155,14 C215,12 260,34 320,24',
    heroCurve: 'M0,46 C50,32 98,10 155,8 C215,7 260,21 320,14',
    heroFill: 'M0,46 C50,32 98,10 155,8 C215,7 260,21 320,14 L320,56 L0,56 Z',
  },
};

const LOT_PROFILES = {
  'Guji Uraga Washed': { origin: 'Ethiopia · 2,150m', temp: '93.0°C', ratio: '1 : 16', duration: '2m 55s', curve: ORIGIN_MOODS.ethiopia.curve, notes: 'Bergamot zest, white nectarine & jasmine floral finish.' },
  'Chiriquí Geisha Natural': { origin: 'Panama · 1,950m', temp: '91.5°C', ratio: '1 : 15.5', duration: '2m 45s', curve: ORIGIN_MOODS.geisha.curve, notes: 'Honeysuckle nectar, blood orange oil & lingering cacao nib.' },
  'Golden Crema Ristretto': { origin: 'Colombia · 1,880m', temp: '93.5°C', ratio: '1 : 1.9', duration: '31s', curve: ORIGIN_MOODS.colombia.curve, notes: 'Caramelized cane sugar, dark fig & velvety cacao crema.' },
  'Botanical Quinine Tonic': { origin: 'Kenya · 1,900m', temp: '4.0°C', ratio: 'Double Espresso', duration: '28s', curve: ORIGIN_MOODS.geisha.curve, notes: 'Crisp blackcurrant lift paired with artisanal cinchona tonic.' },
  'Smoked Cardamom Brioche': { origin: 'Deck Oven · Morning', temp: '205°C', ratio: '48h Cultured', duration: '18m', curve: ORIGIN_MOODS.ethiopia.curve, notes: 'Toasted green cardamom pod infused into cultured brown butter.' },
  'Tahitian Vanilla Canelé': { origin: 'Copper Mold · 18/day', temp: '240°C', ratio: 'Espresso Leaf', duration: '52m', curve: ORIGIN_MOODS.colombia.curve, notes: 'Caramelized beeswax crust around silky warm custard center.' },
};

export function mountLevel3Studio(rootEl, { lenis = null, enabled = true, skipPreloader = false, loadWebGL, audio }) {
  const cleanups = [];
  const splitEls = [...rootEl.querySelectorAll('[data-split-3d]')];
  const storyCopyEl = rootEl.querySelector('[data-story-copy]');

  let activeOrigin = 'ethiopia';
  let dragOffset = 0;
  let dragVel = 0;
  let webgl = null;
  let unmounted = false;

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
      setOriginMood: () => {},
      runLiquidTransition: (fn) => fn?.(),
      getStats: () => ({ enabled: false, activeOrigin, activeChapter: 1, progress: 0, pinSpacers: 0, webgl: null }),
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
  rootEl.querySelectorAll('.editorial-h2[data-split-3d]').forEach((el) => sectionSplits.push({ el, words: splitWordsOnly(el) }));
  const storyWords = splitWordsOnly(storyCopyEl);
  if (storyCopyEl) storyCopyEl.dataset.wordsDone = '1';

  const horizontalState = { currentX: 0, maxTravelX: 0 };
  const parallaxState = { ys: [0, 0] };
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
      if (webgl) {
        webgl.setOriginMood?.(ORIGIN_MOODS[activeOrigin]);
        if (skipPreloader) webgl.setHeroUniforms?.({ zoom: 1.0, clipInset: [0, 0, 0, 0], radiusPx: 0 });
      }
    });
  }

  const preloaderEl = rootEl.querySelector('.liquid-preloader');
  const goldFillEl = rootEl.querySelector('.preloader-gold-fill');
  const counterEl = rootEl.querySelector('.preloader-counter');
  const curtainEl = rootEl.querySelector('[data-hero-curtain]');
  const heroMedia = rootEl.querySelector('.hero-media');
  const ghostWord = rootEl.querySelector('.l3-hero-ghost-word');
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

  const originTempEl = document.getElementById('l3-origin-temp');
  const originAltEl = document.getElementById('l3-origin-alt');
  const originProcEl = document.getElementById('l3-origin-process');
  const originTdsEl = document.getElementById('l3-origin-tds');
  const heroCurvePathEl = document.getElementById('l3-hero-curve-path');
  const heroCurveFillEl = document.getElementById('l3-hero-curve-fill');
  const pulseBtn = rootEl.querySelector('[data-l3-pulse-btn]');
  const originBtns = [...rootEl.querySelectorAll('[data-origin-id]')];

  const liquidPath = document.querySelector('.l3-liquid-path');

  const triggerShockwave = () => {
    webgl?.triggerShockwave?.();
    audio?.playShockwavePulse?.();
  };

  if (pulseBtn) {
    pulseBtn.addEventListener('click', triggerShockwave);
    cleanups.push(() => pulseBtn.removeEventListener('click', triggerShockwave));
  }

  const runLiquidTransition = (midCallback) => {
    webgl?.triggerShockwave?.();
    audio?.playWhoosh?.();
    if (!liquidPath) {
      midCallback?.();
      return;
    }
    const tl = gsap.timeline();
    tl.set(liquidPath, { attr: { d: 'M0,100 Q50,100 100,100 L100,100 L0,100 Z' } })
      .to(liquidPath, {
        attr: { d: 'M0,38 Q50,0 100,38 L100,100 L0,100 Z' },
        duration: 0.28,
        ease: 'power2.in',
      })
      .to(liquidPath, {
        attr: { d: 'M0,0 Q50,0 100,0 L100,100 L0,100 Z' },
        duration: 0.22,
        ease: 'power2.out',
        onComplete: () => midCallback?.(),
      })
      .to(liquidPath, {
        attr: { d: 'M0,0 Q50,45 100,0 L100,0 L0,0 Z' },
        duration: 0.36,
        delay: 0.05,
        ease: 'cinematic',
      })
      .set(liquidPath, { attr: { d: 'M0,100 Q50,100 100,100 L100,100 L0,100 Z' } });
  };

  const setOriginMood = (id, { playSound = true } = {}) => {
    const cfg = ORIGIN_MOODS[id];
    if (!cfg) return;
    activeOrigin = id;
    document.documentElement.style.setProperty('--accent-gold', cfg.accent);
    document.documentElement.style.setProperty('--l3-glow', cfg.glow);
    originBtns.forEach((btn) => {
      const active = btn.dataset.originId === id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (originTempEl) originTempEl.textContent = cfg.temp;
    if (originAltEl) originAltEl.textContent = cfg.altitude;
    if (originProcEl) originProcEl.textContent = cfg.process;
    if (originTdsEl && cfg.tds) originTdsEl.textContent = cfg.tds;
    if (heroCurvePathEl && cfg.heroCurve) {
      gsap.to(heroCurvePathEl, { attr: { d: cfg.heroCurve }, duration: 0.65, ease: 'editorial' });
    }
    if (heroCurveFillEl && cfg.heroFill) {
      gsap.to(heroCurveFillEl, { attr: { d: cfg.heroFill }, duration: 0.65, ease: 'editorial' });
    }
    webgl?.setOriginMood?.(cfg);
    if (playSound) audio?.playOriginChord?.(id);
  };

  originBtns.forEach((btn) => {
    const onActivate = () => setOriginMood(btn.dataset.originId, { playSound: true });
    btn.addEventListener('click', onActivate);
    cleanups.push(() => btn.removeEventListener('click', onActivate));
  });

  // Wire Lot Extraction Inspector Dialog
  const lotDialog = document.getElementById('l3-lot-dialog');
  const lotClose = document.querySelector('[data-l3-lot-close]');
  const lotTitle = document.getElementById('l3-lot-title');
  const lotMeta = document.getElementById('l3-lot-meta');
  const lotNotes = document.getElementById('l3-lot-notes');
  const lotTemp = document.getElementById('l3-lot-temp');
  const lotRatio = document.getElementById('l3-lot-ratio');
  const lotDur = document.getElementById('l3-lot-dur');
  const lotCurvePath = document.getElementById('l3-lot-curve-path');

  if (lotDialog) {
    rootEl.querySelectorAll('.ledger-card').forEach((card) => {
      const onInspect = () => {
        const name = card.querySelector('h3')?.textContent?.trim() || 'Guji Uraga Washed';
        const info = LOT_PROFILES[name] || LOT_PROFILES['Guji Uraga Washed'];
        runLiquidTransition(() => {
          if (lotTitle) lotTitle.textContent = name;
          if (lotMeta) lotMeta.textContent = info.origin;
          if (lotNotes) lotNotes.textContent = info.notes;
          if (lotTemp) lotTemp.textContent = info.temp;
          if (lotRatio) lotRatio.textContent = info.ratio;
          if (lotDur) lotDur.textContent = info.duration;
          if (lotCurvePath) {
            lotCurvePath.setAttribute('d', info.curve);
            const len = lotCurvePath.getTotalLength?.() || 360;
            gsap.fromTo(lotCurvePath, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.9, ease: 'cinematic' });
          }
          lotDialog.hidden = false;
          lenis?.stop();
          lotClose?.focus();
        });
      };
      card.addEventListener('click', onInspect);
      cleanups.push(() => card.removeEventListener('click', onInspect));
    });

    const closeLot = () => {
      runLiquidTransition(() => {
        lotDialog.hidden = true;
        lenis?.start();
      });
    };
    lotClose?.addEventListener('click', closeLot);
    lotDialog.addEventListener('click', (e) => {
      if (e.target === lotDialog) closeLot();
    });
    cleanups.push(() => lotClose?.removeEventListener('click', closeLot));
  }

  // Hover Acoustic Micro-Feedback
  rootEl.querySelectorAll('a, button, .ledger-card, .story-glass-card').forEach((el, idx) => {
    const onHov = () => audio?.playHover?.(0.95 + (idx % 5) * 0.04);
    el.addEventListener('mouseenter', onHov);
    cleanups.push(() => el.removeEventListener('mouseenter', onHov));
  });

  // Draggable Momentum Physics on Horizontal Showcase
  let isDragging = false;
  let dragStartX = 0;
  let dragStartOffset = 0;
  let lastPointerX = 0;

  if (hViewport) {
    const onDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      dragStartX = e.clientX;
      lastPointerX = e.clientX;
      dragStartOffset = dragOffset;
      dragVel = 0;
      hViewport.classList.add('is-grabbing');
      hViewport.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      const stepDx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      dragOffset = gsap.utils.clamp(-horizontalState.maxTravelX, horizontalState.maxTravelX, dragStartOffset + dx * 1.15);
      dragVel = stepDx * 0.9;
    };
    const onUp = () => {
      if (!isDragging) return;
      isDragging = false;
      hViewport.classList.remove('is-grabbing');
    };
    hViewport.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    cleanups.push(() => {
      hViewport.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    });
  }

  document.querySelectorAll('[data-chronicle-step]').forEach((btn) => {
    const onStep = () => {
      const dir = Number(btn.dataset.chronicleStep || 0);
      dragVel -= dir * 24;
      audio?.playHover?.(1.1);
    };
    btn.addEventListener('click', onStep);
    cleanups.push(() => btn.removeEventListener('click', onStep));
  });

  const metrics = { vh: window.innerHeight, maxDocScroll: 1, heroTop: 0, heroH: 0, storyTop: 0, storyH: 0, chronicleTop: 0, chronicleH: 0, menuTop: 0, menuH: 0, visitTop: 0, visitH: 0 };
  const measureLayout = () => {
    const sy = window.scrollY;
    metrics.vh = Math.max(1, window.innerHeight);
    metrics.maxDocScroll = Math.max(1, document.documentElement.scrollHeight - metrics.vh);
    const readBox = (el) => (!el ? { top: 0, height: metrics.vh } : { top: el.getBoundingClientRect().top + sy, height: el.getBoundingClientRect().height });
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

      gsap.timeline({
        defaults: { ease: 'cinematic' },
        onComplete: () => {
          if (preloaderEl) preloaderEl.style.display = 'none';
        },
      })
        .fromTo(goldFillEl, { scaleX: 0 }, { scaleX: 1, transformOrigin: 'left center', duration: 0.95, ease: 'power2.inOut' }, 0)
        .to(counterObj, {
          val: 100,
          duration: 0.95,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (counterEl) counterEl.textContent = String(Math.round(counterObj.val)).padStart(2, '0');
          },
        }, 0)
        .to('.preloader-pill', { scale: 0.92, autoAlpha: 0, duration: 0.2 }, 0.9)
        .to(preloaderEl, { autoAlpha: 0, duration: 0.3, ease: 'power2.out' }, 0.95)
        .fromTo(curtainEl, { clipPath: 'inset(36% 34% 36% 34% round 999px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.1 }, 0.95)
        .fromTo(heroMedia, { scale: 1.24 }, { scale: 1.0, duration: 1.25, ease: 'editorial' }, 0.95)
        .to(bootState, {
          zoom: 1.0,
          insetY: 0,
          insetX: 0,
          radius: 0,
          duration: 1.1,
          ease: 'cinematic',
          onUpdate: () => webgl?.setHeroUniforms?.({ zoom: bootState.zoom, clipInset: [bootState.insetY, bootState.insetX, bootState.insetY, bootState.insetX], radiusPx: bootState.radius }),
        }, 0.95)
        .fromTo(heroChars, { rotateX: -72, yPercent: 115, opacity: 0 }, { rotateX: 0, yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.018, ease: 'editorial' }, 1.22)
        .fromTo(hiddenEls, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'editorial' }, 1.44);
    }

    sectionSplits.forEach(({ el, words }) => {
      gsap.set(words, { rotateX: -35, yPercent: 75, opacity: 0 });
      cleanups.push(
        createViewportGuard(el, {
          onEnter: () => gsap.to(words, { rotateX: 0, yPercent: 0, opacity: 1, duration: 0.82, stagger: 0.045, ease: 'editorial', overwrite: 'auto' }),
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
        btn.addEventListener('pointermove', (e) => {
          if (!rect) return;
          const dx = e.clientX - (rect.left + rect.width / 2);
          const dy = e.clientY - (rect.top + rect.height / 2);
          xTo(gsap.utils.clamp(-11, 11, dx * 0.24));
          yTo(gsap.utils.clamp(-11, 11, dy * 0.24));
          lxTo(gsap.utils.clamp(-5, 5, dx * 0.1));
          lyTo(gsap.utils.clamp(-5, 5, dy * 0.1));
        }, { passive: true });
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
        card.addEventListener('pointermove', (e) => {
          if (!rect || !rect.width || !rect.height) return;
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          rYTo(gsap.utils.clamp(-7, 7, nx * 14));
          rXTo(gsap.utils.clamp(-7, 7, -ny * 14));
        }, { passive: true });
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

  const tick = () => {
    const sy = lenis ? lenis.scroll : window.scrollY;
    const rawDelta = sy - lastScroll;
    lastScroll = sy;
    const sourceVel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : rawDelta;
    smoothVel += (gsap.utils.clamp(-16, 16, sourceVel) - smoothVel) * 0.12;

    if (!isDragging) {
      dragOffset += dragVel;
      dragVel *= 0.91;
      if (Math.abs(dragVel) < 0.05) dragVel = 0;
    }

    const vh = metrics.vh;
    const docProgress = gsap.utils.clamp(0, 1, sy / metrics.maxDocScroll);
    lastDocProgress = docProgress;

    // Ch 1 3D Depth Exit
    const heroMaxTravel = Math.max(1, metrics.heroH - vh);
    const heroExitP = gsap.utils.clamp(0, 1, (sy - heroMaxTravel * 0.25) / Math.max(1, vh * 0.34));
    const heroAlpha = 1 - heroExitP;
    if (heroStage) {
      heroStage.style.opacity = String(heroAlpha.toFixed(3));
      heroStage.style.transform = `translate3d(0, ${(-heroExitP * 24).toFixed(2)}px, 0) scale(${(1 - heroExitP * 0.06).toFixed(4)})`;
      heroStage.style.pointerEvents = heroAlpha > 0.2 ? 'auto' : 'none';
    }
    if (ghostWord) {
      ghostWord.style.transform = `translate3d(-50%, calc(-50% + ${(docProgress * -90).toFixed(1)}px), 0) scale(${(1 + heroExitP * 0.24).toFixed(4)})`;
    }
    webgl?.setRunwayAlpha?.(heroRunway, heroAlpha);

    // Ch 2 3D Depth Transition + Word Highlight
    const storyRel = sy - metrics.storyTop;
    const storyTravel = Math.max(1, metrics.storyH - vh);
    const storyFadeIn = gsap.utils.clamp(0, 1, (storyRel + vh * 0.22) / (vh * 0.34));
    const storyFadeOut = gsap.utils.clamp(0, 1, (sy - (metrics.storyTop + storyTravel * 0.62)) / (vh * 0.34));
    const storyAlpha = storyFadeIn * (1 - storyFadeOut);

    if (storyStage) {
      storyStage.style.opacity = String(storyAlpha.toFixed(3));
      const depthScale = 0.94 + storyFadeIn * 0.06 - storyFadeOut * 0.06;
      storyStage.style.transform = `translate3d(0, ${((1 - storyFadeIn) * 24 - storyFadeOut * 20).toFixed(2)}px, 0) scale(${depthScale.toFixed(4)})`;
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

    // Ch 3 Draggable + Scroll-Combined Momentum Horizontal Showcase
    const chronRel = sy - metrics.chronicleTop;
    const chronTravel = Math.max(1, metrics.chronicleH - vh);
    const chronAlpha = gsap.utils.clamp(0, 1, (chronRel + vh * 0.32) / (vh * 0.36));
    if (chronicleStage) {
      chronicleStage.style.opacity = String(chronAlpha.toFixed(3));
      chronicleStage.style.transform = `translate3d(0, ${((1 - chronAlpha) * 20).toFixed(2)}px, 0) scale(${(0.95 + chronAlpha * 0.05).toFixed(4)})`;
      chronicleStage.style.pointerEvents = chronAlpha > 0.2 ? 'auto' : 'none';
    }
    webgl?.setRunwayAlpha?.(chronicleRunway, chronAlpha);

    const hP = gsap.utils.clamp(0, 1, (chronRel - vh * 0.05) / Math.max(1, chronTravel * 0.86));
    const scrollTargetX = -horizontalState.maxTravelX * hP;
    const combinedTargetX = gsap.utils.clamp(-horizontalState.maxTravelX, 0, scrollTargetX + dragOffset);
    smoothHorizontalX += (combinedTargetX - smoothHorizontalX) * 0.14;
    horizontalState.currentX = smoothHorizontalX;
    if (hTrack) hTrack.style.transform = `translate3d(${smoothHorizontalX.toFixed(2)}px, 0, 0)`;

    const effectiveProg = horizontalState.maxTravelX > 1 ? gsap.utils.clamp(0, 1, -smoothHorizontalX / horizontalState.maxTravelX) : hP;
    const skewDeg = gsap.utils.clamp(-5.0, 5.0, smoothVel * 0.32 - dragVel * 0.14);
    hCards.forEach((card, idx) => {
      card.style.transform = `skewX(${skewDeg.toFixed(2)}deg)`;
      const cardShift = (effectiveProg - idx / Math.max(1, hCards.length - 1)) * 0.08;
      webgl?.setHorizontalCardPan?.(idx, gsap.utils.clamp(-0.08, 0.08, cardShift));
    });

    if (chronicleBarEl) chronicleBarEl.style.transform = `scaleX(${effectiveProg.toFixed(4)})`;
    if (chronicleStepEl) {
      chronicleStepEl.textContent = `${String(Math.min(4, Math.max(1, Math.floor(effectiveProg * 3.99) + 1))).padStart(2, '0')} — 04`;
    }

    // Ch 4 Parallax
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

    const clampedPct = Math.round(docProgress * 100);
    if (clampedPct !== lastPercent) {
      lastPercent = clampedPct;
      if (hudPercent) hudPercent.textContent = `${String(clampedPct).padStart(2, '0')}%`;
      if (hudProgressFill) hudProgressFill.style.transform = `scaleX(${docProgress})`;
    }
    if (nextChapter !== activeChapter) {
      activeChapter = nextChapter;
      const meta = CHAPTERS[activeChapter - 1] || CHAPTERS[0];
      if (hudChapterName) hudChapterName.textContent = meta.title;
      if (hudDigitRail) gsap.to(hudDigitRail, { yPercent: -(activeChapter - 1) * 20, duration: 0.45, ease: 'editorial', overwrite: 'auto' });
      hudNavLinks.forEach((lnk) => lnk.classList.toggle('is-active', Number(lnk.dataset.jumpChapter) === activeChapter));
      webgl?.setThemeColors?.(meta.hexA, meta.hexB, meta.hexRim);
      audio?.playWhoosh?.();
    }
  };

  gsap.ticker.add(tick);
  cleanups.push(() => gsap.ticker.remove(tick));

  return {
    setOriginMood,
    runLiquidTransition,
    triggerShockwave,
    triggerDragImpulse: (px) => {
      dragVel += px;
    },
    getStats: () => ({
      enabled: true,
      activeOrigin,
      activeChapter,
      progress: Number((lastPercent / 100).toFixed(2)),
      pinSpacers: document.querySelectorAll('.pin-spacer').length,
      hudChapter: hudChapterName?.textContent || '',
      hudPercent: hudPercent?.textContent || '',
      horizontalX: Number(smoothHorizontalX.toFixed(2)),
      dragOffset: Number(dragOffset.toFixed(2)),
      storyFirstWordOpacity: storyWords[0] ? Number(storyWords[0].style.opacity || 0.14) : null,
      parallaxLeftY: Number((parallaxState.ys[0] || 0).toFixed(2)),
      parallaxRightY: Number((parallaxState.ys[1] || 0).toFixed(2)),
      audio: audio?.getStats?.() || null,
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
