import gsap from 'gsap';
import { createViewportGuard } from '../../../shared/motion-core.js';
import { initCursorHUD } from './cursor-hud.js';

export function mountLevel2Flagship(rootEl, { lenis = null, enabled = true, skipPreloader = false, loadWebGL }) {
  const cleanups = [];
  let webgl = null;
  let unmounted = false;

  const curtainWrap = rootEl.querySelector('.l2-curtain');
  const curtainPath = rootEl.querySelector('.l2-curtain-path');
  const greetingEl = rootEl.querySelector('.l2-greeting-word');
  const apertureEl = rootEl.querySelector('[data-l2-aperture]');
  const apertureImg = rootEl.querySelector('.l2-inline-media');
  const hiddenEls = rootEl.querySelectorAll('[data-animate-hidden]');
  const headerBar = rootEl.querySelector('[data-l2-header-bar]');

  const bandA = rootEl.querySelector('[data-l2-band="a"]');
  const bandB = rootEl.querySelector('[data-l2-band="b"]');
  const folioCards = [...rootEl.querySelectorAll('.l2-folio-card')];
  const horizRunway = rootEl.querySelector('.l2-horiz-runway');
  const horizViewport = rootEl.querySelector('.l2-horiz-viewport');
  const horizTrack = rootEl.querySelector('.l2-horiz-track');
  const plateCards = [...rootEl.querySelectorAll('.l2-plate-card')];

  const horizontalState = { currentX: 0, maxTravelX: 0 };

  if (!enabled) {
    if (curtainWrap) curtainWrap.style.display = 'none';
    const canvas = document.getElementById('kuro-webgl-canvas');
    if (canvas) canvas.style.display = 'none';
    gsap.set(hiddenEls, { autoAlpha: 1, opacity: 1, clearProps: 'transform' });
    gsap.set(apertureEl, { clipPath: 'inset(0% 0% 0% 0% round 14px)' });
    gsap.set([bandA, bandB, folioCards, horizTrack, plateCards], { clearProps: 'transform', opacity: 1 });
    return {
      getStats: () => ({ tier: 2, theme: 'travertine-daylight', enabled: false, pinSpacers: 0, webgl: null }),
      refresh: () => {},
      unmount: () => {},
    };
  }

  const canvas = document.getElementById('kuro-webgl-canvas');
  if (canvas) canvas.style.display = 'block';

  if (loadWebGL) {
    loadWebGL({
      canvas,
      lenis,
      getHorizontalState: () => horizontalState,
    }).then((inst) => {
      if (unmounted) {
        inst?.destroy?.();
        return;
      }
      webgl = inst;
      if (webgl && skipPreloader) {
        webgl.setApertureUniforms?.({ zoom: 1.0, clipInset: [0, 0, 0, 0] });
      }
    });
  }

  // Interactive Accordion Cupping Rows
  rootEl.querySelectorAll('.l2-row-trigger').forEach((btn) => {
    const onToggleRow = () => {
      const panel = btn.nextElementSibling;
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      if (panel) panel.hidden = expanded;
    };
    btn.addEventListener('click', onToggleRow);
    cleanups.push(() => btn.removeEventListener('click', onToggleRow));
  });

  // Layout Measurement (Cached, never read per-frame)
  const metrics = {
    vh: window.innerHeight,
    maxDoc: 1,
    horizTop: 0,
    horizH: 0,
    bandTop: 0,
    stackTops: [],
  };
  const measureLayout = () => {
    const sy = window.scrollY;
    metrics.vh = Math.max(1, window.innerHeight);
    metrics.maxDoc = Math.max(1, document.documentElement.scrollHeight - metrics.vh);
    if (horizRunway) {
      const r = horizRunway.getBoundingClientRect();
      metrics.horizTop = r.top + sy;
      metrics.horizH = r.height;
    }
    const bandEl = rootEl.querySelector('.l2-kinetic-bands');
    if (bandEl) metrics.bandTop = bandEl.getBoundingClientRect().top + sy;
    metrics.stackTops = folioCards.map((c) => c.parentElement.offsetTop + c.offsetTop);
    if (horizTrack && horizViewport) {
      horizontalState.maxTravelX = Math.max(0, horizTrack.scrollWidth - horizViewport.clientWidth + 64);
    }
    webgl?.measure?.();
  };

  measureLayout();
  let rTimer = null;
  const onResize = () => {
    clearTimeout(rTimer);
    rTimer = setTimeout(measureLayout, 60);
  };
  window.addEventListener('resize', onResize, { passive: true });
  const ro = new ResizeObserver(onResize);
  ro.observe(document.body);
  cleanups.push(() => {
    clearTimeout(rTimer);
    window.removeEventListener('resize', onResize);
    ro.disconnect();
  });

  cleanups.push(initCursorHUD(lenis));

  const ctx = gsap.context(() => {
    if (skipPreloader) {
      if (curtainWrap) curtainWrap.style.display = 'none';
      gsap.set(apertureEl, { clipPath: 'inset(0% 0% 0% 0% round 14px)' });
      gsap.set(apertureImg, { scale: 1 });
      gsap.set(hiddenEls, { autoAlpha: 1, y: 0 });
    } else {
      if (curtainWrap) curtainWrap.style.display = 'grid';
      const greetings = ['OHAYŌ', 'BONJOUR', 'KURO ARCHIVE'];
      const apertureState = { zoom: 1.22, insetX: 0.5 };
      const tl = gsap.timeline({
        defaults: { ease: 'cinematic' },
        onComplete: () => {
          if (curtainWrap) curtainWrap.style.display = 'none';
        },
      });

      greetings.forEach((word, idx) => {
        tl.call(() => {
          if (greetingEl) greetingEl.textContent = word;
        }, null, idx * 0.24);
      });

      tl.to('.l2-curtain-copy', { autoAlpha: 0, y: -16, duration: 0.25 }, 0.72)
        .to(curtainPath, { attr: { d: 'M0 0 L100 0 L100 84 Q50 100 0 84 Z' }, duration: 0.35, ease: 'power2.in' }, 0.75)
        .to(curtainPath, { attr: { d: 'M0 0 L100 0 L100 0 Q50 0 0 0 Z' }, duration: 0.55, ease: 'cinematic' }, 1.05)
        .fromTo('.l2-hero-word--left', { xPercent: 18, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.95, ease: 'editorial' }, 1.05)
        .fromTo('.l2-hero-word--right', { xPercent: -18, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.95, ease: 'editorial' }, 1.05)
        .fromTo('.l2-hero-word--sub', { yPercent: 85, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: 'editorial' }, 1.2)
        .fromTo(apertureEl, { clipPath: 'inset(0% 50% 0% 50% round 14px)' }, { clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 1.05 }, 1.1)
        .fromTo(apertureImg, { scale: 1.22 }, { scale: 1.0, duration: 1.2, ease: 'editorial' }, 1.1)
        .to(apertureState, {
          zoom: 1.0,
          insetX: 0,
          duration: 1.05,
          onUpdate: () => webgl?.setApertureUniforms?.({ zoom: apertureState.zoom, clipInset: [0, apertureState.insetX, 0, apertureState.insetX] }),
        }, 1.1)
        .fromTo(hiddenEls, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.75, stagger: 0.08, ease: 'editorial' }, 1.35);
    }

    // Scroll reveal ledger rows smoothly
    rootEl.querySelectorAll('.l2-ledger-row').forEach((row) => {
      gsap.set(row, { opacity: 0, y: 20 });
      cleanups.push(
        createViewportGuard(row, {
          onEnter: () => gsap.to(row, { opacity: 1, y: 0, duration: 0.65, ease: 'editorial', overwrite: 'auto' }),
          onLeave: () => {},
        })
      );
    });

    // Desktop Magnetic Buttons
    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine)', () => {
      rootEl.querySelectorAll('[data-l2-magnetic]').forEach((btn) => {
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });
        let rect = null;
        btn.addEventListener('mouseenter', () => (rect = btn.getBoundingClientRect()));
        btn.addEventListener('pointermove', (e) => {
          if (!rect) return;
          xTo(gsap.utils.clamp(-10, 10, (e.clientX - (rect.left + rect.width / 2)) * 0.24));
          yTo(gsap.utils.clamp(-10, 10, (e.clientY - (rect.top + rect.height / 2)) * 0.24));
        }, { passive: true });
        btn.addEventListener('mouseleave', () => {
          rect = null;
          gsap.to(btn, { x: 0, y: 0, duration: 0.65, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
        });
      });
    });
  }, rootEl);
  cleanups.push(() => ctx.revert());

  let smoothVel = 0;
  let lastY = lenis ? lenis.scroll : window.scrollY;
  let smoothHorizX = 0;

  const tick = () => {
    const sy = lenis ? lenis.scroll : window.scrollY;
    const rawDelta = sy - lastY;
    lastY = sy;
    const vel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : rawDelta;
    smoothVel += (gsap.utils.clamp(-16, 16, vel) - smoothVel) * 0.12;

    const docP = gsap.utils.clamp(0, 1, sy / metrics.maxDoc);
    if (headerBar) headerBar.style.transform = `scaleX(${docP.toFixed(4)})`;

    // Opposing Kinetic Oversized Typography Bands
    const bandShift = gsap.utils.clamp(-18, 18, ((sy - metrics.bandTop + metrics.vh) / Math.max(1, metrics.vh * 2)) * 28 - 14);
    if (bandA) bandA.style.transform = `translate3d(${bandShift.toFixed(2)}%, 0, 0)`;
    if (bandB) bandB.style.transform = `translate3d(${(-bandShift).toFixed(2)}%, 0, 0)`;

    // Sticky Depth-Stacking Archive Deck Recession
    folioCards.forEach((card, i) => {
      const next = folioCards[i + 1];
      if (!next) return;
      const nextTopViewport = metrics.stackTops[i + 1] - sy;
      const overlap = gsap.utils.clamp(0, 1, 1 - (nextTopViewport - 110) / (metrics.vh * 0.65));
      const scale = 1 - overlap * 0.07;
      card.style.transform = `scale(${scale.toFixed(4)})`;
    });

    // Sticky Horizontal Exhibition Track
    const horizRel = sy - metrics.horizTop;
    const horizTravel = Math.max(1, metrics.horizH - metrics.vh);
    const hP = gsap.utils.clamp(0, 1, (horizRel - metrics.vh * 0.05) / Math.max(1, horizTravel * 0.86));
    smoothHorizX += (-horizontalState.maxTravelX * hP - smoothHorizX) * 0.14;
    horizontalState.currentX = smoothHorizX;
    if (horizTrack) horizTrack.style.transform = `translate3d(${smoothHorizX.toFixed(2)}px, 0, 0)`;

    const skewDeg = gsap.utils.clamp(-4, 4, smoothVel * 0.28);
    plateCards.forEach((card, idx) => {
      card.style.transform = `skewX(${skewDeg.toFixed(2)}deg)`;
      const panShift = (hP - idx / Math.max(1, plateCards.length - 1)) * 0.07;
      webgl?.setHorizontalCardPan?.(idx, gsap.utils.clamp(-0.07, 0.07, panShift));
    });
  };

  gsap.ticker.add(tick);
  cleanups.push(() => gsap.ticker.remove(tick));

  return {
    getStats: () => ({
      tier: 2,
      theme: 'travertine-daylight',
      enabled: true,
      pinSpacers: document.querySelectorAll('.pin-spacer').length,
      apertureClip: apertureEl ? getComputedStyle(apertureEl).clipPath : null,
      bandTransform: bandA ? getComputedStyle(bandA).transform : null,
      stackScaleFirst: folioCards[0] ? getComputedStyle(folioCards[0]).transform : null,
      horizontalX: Number(smoothHorizX.toFixed(2)),
      webgl: webgl ? webgl.getStats() : null,
    }),
    refresh: measureLayout,
    unmount: () => {
      unmounted = true;
      webgl?.destroy?.();
      webgl = null;
      cleanups.forEach((fn) => fn());
    },
  };
}
