import gsap from 'gsap';

export const ORIGIN_MOODS = {
  ethiopia: {
    id: 'ethiopia',
    gold: '#e6c38a',
    glow: 'rgba(230, 195, 138, 0.25)',
    temp: '93.0°C',
    alt: '2,150m',
    process: 'Washed Heirloom',
    base: '#050507',
    crest: '#2c1d15',
    rim: '#e6c38a',
    twist: 0.25,
    curve: 'M0,74 C55,70 95,24 150,18 C210,12 260,44 320,26',
  },
  colombia: {
    id: 'colombia',
    gold: '#e5865d',
    glow: 'rgba(229, 134, 93, 0.26)',
    temp: '91.5°C',
    alt: '1,880m',
    process: 'Thermal Shock',
    base: '#090506',
    crest: '#3e1812',
    rim: '#e5865d',
    twist: 0.65,
    curve: 'M0,76 C55,62 100,34 155,16 C215,10 265,24 320,16',
  },
  geisha: {
    id: 'geisha',
    gold: '#9cd1ac',
    glow: 'rgba(156, 209, 172, 0.24)',
    temp: '92.0°C',
    alt: '1,950m',
    process: 'Slow Natural',
    base: '#050907',
    crest: '#153428',
    rim: '#9cd1ac',
    twist: 0.45,
    curve: 'M0,70 C50,48 98,14 155,14 C215,14 260,30 320,22',
  },
};

const SPECIMENS = {
  'Guji Uraga Washed': { origin: 'Ethiopia · 2,150m', temp: '93.0°C', ratio: '1 : 16', dur: '2m 55s', curve: ORIGIN_MOODS.ethiopia.curve, notes: 'Bergamot peel, white peach & jasmine crystalline sweetness.' },
  'Chiriquí Geisha Natural': { origin: 'Panama · 1,950m', temp: '91.5°C', ratio: '1 : 15.5', dur: '2m 45s', curve: ORIGIN_MOODS.geisha.curve, notes: 'Honeysuckle nectar, blood orange oil & silky cacao finish.' },
  'Golden Crema Ristretto': { origin: 'Colombia · 1,880m', temp: '93.5°C', ratio: '1 : 1.9', dur: '31s', curve: ORIGIN_MOODS.colombia.curve, notes: 'Caramelized cane sugar, dark fig & velvety cacao crema.' },
  'Botanical Quinine Tonic': { origin: 'Kenya · 1,900m', temp: '4.0°C', ratio: 'Double Espresso', dur: '28s', curve: ORIGIN_MOODS.geisha.curve, notes: 'Washed Kenyan double over hand-chiseled ice & bark tonic.' },
  'Smoked Cardamom Brioche': { origin: 'Deck Oven · Morning', temp: '205°C', ratio: '48h Cultured', dur: '18m', curve: ORIGIN_MOODS.ethiopia.curve, notes: 'Toasted green cardamom infused into cultured brown butter.' },
  'Tahitian Vanilla Canelé': { origin: 'Copper Mold · 18/day', temp: '240°C', ratio: 'Espresso Leaf', dur: '52m', curve: ORIGIN_MOODS.colombia.curve, notes: 'Caramelized beeswax crust around warm espresso custard.' },
};

function initSpatialCursor(lenis) {
  const mm = gsap.matchMedia();
  mm.add('(hover: hover) and (pointer: fine)', () => {
    const dot = document.querySelector('.l3-cursor-dot');
    const orb = document.querySelector('.l3-cursor-orb');
    const ring = document.querySelector('.l3-orb-progress');
    const label = document.querySelector('.l3-cursor-label');
    const portal = document.querySelector('.l3-cursor-portal');
    const portalImg = document.querySelector('.l3-portal-img');
    if (!dot || !orb || !ring || !label) return;

    document.body.classList.add('l3-cursor-active');
    const CIRC = 138.23;
    const cleanups = [];
    const rootStyle = document.documentElement.style;

    const st = {
      tx: window.innerWidth / 2,
      ty: window.innerHeight / 2,
      cx: window.innerWidth / 2,
      cy: window.innerHeight / 2,
      px: window.innerWidth / 2,
      py: window.innerHeight / 2,
      angle: 0,
      stretch: 1,
      hoverMode: null,
      pointerMoved: false,
      portalVisible: false,
      lastProg: -1,
      isScrolling: false,
      sTimer: null,
      lastY: window.scrollY,
    };

    const onMove = (e) => {
      st.pointerMoved = true;
      st.tx = e.clientX;
      st.ty = e.clientY;
      gsap.set(dot, { x: st.tx, y: st.ty, xPercent: -50, yPercent: -50, opacity: 1, force3D: true });
      gsap.to(orb, { opacity: 1, duration: 0.2, overwrite: 'auto' });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    cleanups.push(() => window.removeEventListener('pointermove', onMove));

    const map = { explore: 'ORBIT', drag: 'DRAG', taste: 'INSPECT', view: 'WARP', magnetic: '' };
    const setMode = (mode) => {
      st.hoverMode = mode;
      orb.classList.toggle('is-badge', Boolean(mode && mode !== 'magnetic'));
      label.textContent = mode ? (map[mode] ?? mode.toUpperCase()) : '';
      dot.style.opacity = mode && mode !== 'magnetic' ? '0' : st.pointerMoved ? '1' : '0';
    };

    document.querySelectorAll('[data-cursor]').forEach((n) => {
      const m = n.dataset.cursor;
      const enter = () => setMode(m);
      const leave = () => setMode(null);
      n.addEventListener('mouseenter', enter);
      n.addEventListener('mouseleave', leave);
      cleanups.push(() => {
        n.removeEventListener('mouseenter', enter);
        n.removeEventListener('mouseleave', leave);
      });
    });

    if (portal && portalImg) {
      document.querySelectorAll('[data-cursor-img]').forEach((n) => {
        const enter = () => {
          const src = n.getAttribute('data-cursor-img');
          if (src && portalImg.getAttribute('src') !== src) portalImg.setAttribute('src', src);
          st.portalVisible = true;
          gsap.to(portal, { opacity: 0.96, scale: 1, duration: 0.32, ease: 'power3.out', overwrite: 'auto' });
        };
        const leave = () => {
          st.portalVisible = false;
          gsap.to(portal, { opacity: 0, scale: 0.86, duration: 0.24, ease: 'power2.out', overwrite: 'auto' });
        };
        n.addEventListener('mouseenter', enter);
        n.addEventListener('mouseleave', leave);
        cleanups.push(() => {
          n.removeEventListener('mouseenter', enter);
          n.removeEventListener('mouseleave', leave);
        });
      });
    }

    const tick = () => {
      const ocx = st.cx;
      const ocy = st.cy;
      st.cx += (st.tx - st.cx) * 0.14;
      st.cy += (st.ty - st.cy) * 0.14;
      st.px += (st.tx - st.px) * 0.09;
      st.py += (st.ty - st.py) * 0.09;

      const vx = st.cx - ocx;
      const vy = st.cy - ocy;
      const spd = Math.hypot(vx, vy);
      if (!st.hoverMode && spd > 0.7) st.angle = (Math.atan2(vy, vx) * 180) / Math.PI;
      else if (st.hoverMode) st.angle += (0 - st.angle) * 0.24;

      const tStretch = st.hoverMode ? 1 : 1 + gsap.utils.clamp(0, 0.26, spd * 0.014);
      st.stretch += (tStretch - st.stretch) * 0.25;

      rootStyle.setProperty('--mx', `${st.cx.toFixed(1)}px`);
      rootStyle.setProperty('--my', `${st.cy.toFixed(1)}px`);

      const sy = lenis ? lenis.scroll : window.scrollY;
      const natD = sy - st.lastY;
      st.lastY = sy;
      const vel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : natD;
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const prog = gsap.utils.clamp(0, 1, sy / maxS);

      if (Math.abs(prog - st.lastProg) > 0.0002) {
        st.lastProg = prog;
        ring.style.strokeDashoffset = String(CIRC * (1 - prog));
      }

      if (Math.abs(vel) > 0.45) {
        st.isScrolling = true;
        if (!st.hoverMode) {
          orb.classList.add('is-badge');
          label.textContent = vel > 0 ? 'FLIGHT ↓' : 'FLIGHT ↑';
        }
        clearTimeout(st.sTimer);
        st.sTimer = setTimeout(() => {
          st.isScrolling = false;
          if (!st.hoverMode) {
            orb.classList.remove('is-badge');
            label.textContent = '';
          }
        }, 200);
      }

      gsap.set(orb, {
        x: st.cx,
        y: st.cy,
        xPercent: -50,
        yPercent: -50,
        rotation: st.hoverMode ? 0 : st.angle,
        scaleX: st.stretch,
        scaleY: st.hoverMode ? 1 : 1 / Math.sqrt(st.stretch),
        force3D: true,
      });

      if (portal && st.portalVisible) {
        gsap.set(portal, { x: st.px + 28, y: st.py - 135, rotation: gsap.utils.clamp(-6, 6, (st.tx - st.px) * 0.16), force3D: true });
      }
    };

    gsap.ticker.add(tick);
    return () => {
      clearTimeout(st.sTimer);
      gsap.ticker.remove(tick);
      cleanups.forEach((f) => f());
      document.body.classList.remove('l3-cursor-active');
      gsap.set([dot, orb], { opacity: 0, clearProps: 'transform' });
    };
  });
  return () => mm.revert();
}

export function mountLevel3Universe(rootEl, { lenis = null, enabled = true, skipPreloader = false, loadWebGL, audio }) {
  const cleanups = [];
  let activeOrigin = 'ethiopia';
  let dragOffset = 0;
  let dragVel = 0;
  let webgl = null;
  let unmounted = false;
  let lastDocProg = 0;

  if (!enabled) {
    const pre = rootEl.querySelector('.l3-preloader');
    if (pre) pre.style.display = 'none';
    const canvas = document.getElementById('kuro-webgl-canvas');
    if (canvas) canvas.style.display = 'none';
    gsap.set('[data-animate-hidden], .l3-chamber-stage', { autoAlpha: 1, opacity: 1, clearProps: 'transform' });
    return {
      setOriginMood: () => {},
      runLiquidTransition: (fn) => fn?.(),
      getStats: () => ({ tier: 3, enabled: false, activeOrigin, pinSpacers: 0, webgl: null }),
      getJumpTarget: (ch) => rootEl.querySelector(`[data-chamber="${ch}"]`)?.offsetTop || 0,
      refresh: () => {},
      unmount: () => {},
    };
  }

  const canvas = document.getElementById('kuro-webgl-canvas');
  if (canvas) canvas.style.display = 'block';

  const horizontalState = { currentX: 0, maxTravelX: 0 };

  if (loadWebGL) {
    loadWebGL({
      canvas,
      lenis,
      getHorizontalState: () => horizontalState,
      getDocProgress: () => lastDocProg,
    }).then((inst) => {
      if (unmounted) {
        inst?.destroy?.();
        return;
      }
      webgl = inst;
      webgl?.setOriginMood?.(ORIGIN_MOODS[activeOrigin]);
    });
  }

  const preloaderEl = rootEl.querySelector('.l3-preloader');
  const preWord = rootEl.querySelector('.l3-pre-word');
  const preCount = rootEl.querySelector('.l3-pre-count');
  const hiddenEls = rootEl.querySelectorAll('[data-animate-hidden]');
  const liquidPath = rootEl.querySelector('.l3-liquid-path');

  const rw1 = rootEl.querySelector('[data-chamber="1"]');
  const rw2 = rootEl.querySelector('[data-chamber="2"]');
  const rw3 = rootEl.querySelector('[data-chamber="3"]');
  const sec4 = rootEl.querySelector('#menu');
  const rw5 = rootEl.querySelector('[data-chamber="5"]');

  const st1 = rw1?.querySelector('.l3-chamber-stage');
  const st2 = rw2?.querySelector('.l3-chamber-stage');
  const st3 = rw3?.querySelector('.l3-chamber-stage');

  const orbViewport = rootEl.querySelector('.l3-orb-viewport');
  const orbTrack = orbViewport ? orbViewport.querySelector('.l3-orb-track') : null;
  const orbCards = [...rootEl.querySelectorAll('.l3-orb-card')];
  const stepReadout = document.getElementById('l3-step-readout');
  const dockBtns = [...rootEl.querySelectorAll('.l3-dock-btn')];
  const dockPct = document.getElementById('l3-dock-pct');

  const originTemp = document.getElementById('l3-dial-temp');
  const originAlt = document.getElementById('l3-dial-alt');
  const originProc = document.getElementById('l3-dial-proc');
  const originCurve = document.getElementById('l3-dial-curve-path');
  const originBtns = [...rootEl.querySelectorAll('[data-origin-id]')];

  const runLiquidTransition = (cb) => {
    webgl?.triggerShockwave?.();
    audio?.playWhoosh?.();
    if (!liquidPath) {
      cb?.();
      return;
    }
    gsap.timeline()
      .set(liquidPath, { attr: { d: 'M0,100 Q50,100 100,100 L100,100 L0,100 Z' } })
      .to(liquidPath, { attr: { d: 'M0,38 Q50,0 100,38 L100,100 L0,100 Z' }, duration: 0.26, ease: 'power2.in' })
      .to(liquidPath, { attr: { d: 'M0,0 Q50,0 100,0 L100,100 L0,100 Z' }, duration: 0.2, ease: 'power2.out', onComplete: () => cb?.() })
      .to(liquidPath, { attr: { d: 'M0,0 Q50,45 100,0 L100,0 L0,0 Z' }, duration: 0.34, delay: 0.05, ease: 'cinematic' })
      .set(liquidPath, { attr: { d: 'M0,100 Q50,100 100,100 L100,100 L0,100 Z' } });
  };

  const setOriginMood = (id, { playSound = true } = {}) => {
    const cfg = ORIGIN_MOODS[id];
    if (!cfg) return;
    activeOrigin = id;
    document.documentElement.style.setProperty('--l3-gold', cfg.gold);
    document.documentElement.style.setProperty('--l3-glow', cfg.glow);
    originBtns.forEach((b) => {
      const act = b.dataset.originId === id;
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', String(act));
    });
    if (originTemp) originTemp.textContent = cfg.temp;
    if (originAlt) originAlt.textContent = cfg.alt;
    if (originProc) originProc.textContent = cfg.process;
    if (originCurve) originCurve.setAttribute('d', cfg.curve);
    webgl?.setOriginMood?.(cfg);
    if (playSound) audio?.playOriginChord?.(id);
  };

  originBtns.forEach((b) => {
    const handler = () => setOriginMood(b.dataset.originId, { playSound: true });
    b.addEventListener('click', handler);
    cleanups.push(() => b.removeEventListener('click', handler));
  });

  // Wire Specimen Curve Inspector
  const lotDlg = document.getElementById('l3-lot-dialog');
  const lotClose = document.querySelector('[data-l3-lot-close]');
  const lotTitle = document.getElementById('l3-lot-title');
  const lotMeta = document.getElementById('l3-lot-meta');
  const lotNotes = document.getElementById('l3-lot-notes');
  const lotTemp = document.getElementById('l3-lot-temp');
  const lotRatio = document.getElementById('l3-lot-ratio');
  const lotDur = document.getElementById('l3-lot-dur');
  const lotCurve = document.getElementById('l3-lot-curve-path');

  if (lotDlg) {
    rootEl.querySelectorAll('[data-lot-inspect]').forEach((card) => {
      const onInspect = () => {
        const name = card.querySelector('h3')?.textContent?.trim() || 'Guji Uraga Washed';
        const info = SPECIMENS[name] || SPECIMENS['Guji Uraga Washed'];
        runLiquidTransition(() => {
          if (lotTitle) lotTitle.textContent = name;
          if (lotMeta) lotMeta.textContent = info.origin;
          if (lotNotes) lotNotes.textContent = info.notes;
          if (lotTemp) lotTemp.textContent = info.temp;
          if (lotRatio) lotRatio.textContent = info.ratio;
          if (lotDur) lotDur.textContent = info.dur;
          if (lotCurve) lotCurve.setAttribute('d', info.curve);
          lotDlg.hidden = false;
          lenis?.stop();
          lotClose?.focus();
        });
      };
      card.addEventListener('click', onInspect);
      cleanups.push(() => card.removeEventListener('click', onInspect));
    });
    const onCloseLot = () => runLiquidTransition(() => { lotDlg.hidden = true; lenis?.start(); });
    lotClose?.addEventListener('click', onCloseLot);
    lotDlg.addEventListener('click', (e) => { if (e.target === lotDlg) onCloseLot(); });
    cleanups.push(() => lotClose?.removeEventListener('click', onCloseLot));
  }

  rootEl.querySelectorAll('a, button, .l3-specimen-card').forEach((el, idx) => {
    const fn = () => audio?.playHover?.(0.92 + (idx % 6) * 0.04);
    el.addEventListener('mouseenter', fn);
    cleanups.push(() => el.removeEventListener('mouseenter', fn));
  });

  // Draggable Momentum Carousel Physics
  let isDragging = false;
  let dragStartX = 0;
  let dragStartOff = 0;
  let lastPtrX = 0;
  if (orbViewport) {
    const down = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      dragStartX = e.clientX;
      lastPtrX = e.clientX;
      dragStartOff = dragOffset;
      dragVel = 0;
      orbViewport.classList.add('is-grabbing');
      orbViewport.setPointerCapture?.(e.pointerId);
    };
    const move = (e) => {
      if (!isDragging) return;
      const stepDx = e.clientX - lastPtrX;
      lastPtrX = e.clientX;
      dragOffset = gsap.utils.clamp(-horizontalState.maxTravelX, horizontalState.maxTravelX, dragStartOff + (e.clientX - dragStartX) * 1.15);
      dragVel = stepDx * 0.9;
    };
    const up = () => {
      if (!isDragging) return;
      isDragging = false;
      orbViewport.classList.remove('is-grabbing');
    };
    orbViewport.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    cleanups.push(() => {
      orbViewport.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    });
  }

  rootEl.querySelectorAll('[data-chronicle-step]').forEach((b) => {
    const fn = () => {
      dragVel -= Number(b.dataset.chronicleStep || 0) * 26;
      audio?.playHover?.(1.15);
    };
    b.addEventListener('click', fn);
    cleanups.push(() => b.removeEventListener('click', fn));
  });

  const metrics = { vh: window.innerHeight, maxDoc: 1, rw1T: 0, rw1H: 0, rw2T: 0, rw2H: 0, rw3T: 0, rw3H: 0, sec4T: 0, rw5T: 0, rw5H: 0 };
  const measureLayout = () => {
    const sy = window.scrollY;
    metrics.vh = Math.max(1, window.innerHeight);
    metrics.maxDoc = Math.max(1, document.documentElement.scrollHeight - metrics.vh);
    const box = (el) => (!el ? { top: 0, height: metrics.vh } : { top: el.getBoundingClientRect().top + sy, height: el.getBoundingClientRect().height });
    const b1 = box(rw1); const b2 = box(rw2); const b3 = box(rw3); const b4 = box(sec4); const b5 = box(rw5);
    metrics.rw1T = b1.top; metrics.rw1H = b1.height;
    metrics.rw2T = b2.top; metrics.rw2H = b2.height;
    metrics.rw3T = b3.top; metrics.rw3H = b3.height;
    metrics.sec4T = b4.top;
    metrics.rw5T = b5.top; metrics.rw5H = b5.height;
    if (orbTrack && orbViewport) horizontalState.maxTravelX = Math.max(0, orbTrack.scrollWidth - orbViewport.clientWidth + 64);
    webgl?.measure?.();
  };
  measureLayout();
  let rTimer = null;
  const onResize = () => { clearTimeout(rTimer); rTimer = setTimeout(measureLayout, 60); };
  window.addEventListener('resize', onResize, { passive: true });
  const ro = new ResizeObserver(onResize);
  ro.observe(document.body);
  cleanups.push(() => { clearTimeout(rTimer); window.removeEventListener('resize', onResize); ro.disconnect(); });

  cleanups.push(initSpatialCursor(lenis));

  const ctx = gsap.context(() => {
    if (skipPreloader) {
      if (preloaderEl) preloaderEl.style.display = 'none';
      gsap.set(hiddenEls, { autoAlpha: 1, y: 0 });
    } else {
      if (preloaderEl) preloaderEl.style.display = 'grid';
      const words = ['HELLO', 'こんにちは', 'BONJOUR', 'KURO UNIVERSE'];
      const obj = { v: 0 };
      const tl = gsap.timeline({ onComplete: () => { if (preloaderEl) preloaderEl.style.display = 'none'; } });
      words.forEach((w, i) => tl.call(() => { if (preWord) preWord.textContent = w; }, null, i * 0.22));
      tl.to(obj, { v: 100, duration: 0.9, ease: 'power2.inOut', onUpdate: () => { if (preCount) preCount.textContent = `${String(Math.round(obj.v)).padStart(2, '0')} / 100`; } }, 0)
        .to(preloaderEl, { autoAlpha: 0, duration: 0.45, ease: 'cinematic' }, 0.92)
        .fromTo(hiddenEls, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.85, stagger: 0.08, ease: 'editorial' }, 1.1);
    }

    // Floating dock warp clicks
    dockBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const ch = Number(b.dataset.chamberJump || 1);
        const targetY = getJumpTarget(ch);
        webgl?.triggerShockwave?.();
        audio?.playWhoosh?.();
        if (lenis) lenis.scrollTo(targetY, { duration: 1.3 });
        else window.scrollTo({ top: targetY, behavior: 'smooth' });
      });
    });

    // Desktop tilt & magnetic
    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine)', () => {
      rootEl.querySelectorAll('[data-tilt-card]').forEach((card) => {
        gsap.set(card, { transformPerspective: 900 });
        const rXTo = gsap.quickTo(card, 'rotateX', { duration: 0.4, ease: 'power3.out' });
        const rYTo = gsap.quickTo(card, 'rotateY', { duration: 0.4, ease: 'power3.out' });
        let rect = null;
        card.addEventListener('mouseenter', () => (rect = card.getBoundingClientRect()));
        card.addEventListener('pointermove', (e) => {
          if (!rect || !rect.width || !rect.height) return;
          rYTo(gsap.utils.clamp(-7, 7, ((e.clientX - rect.left) / rect.width - 0.5) * 14));
          rXTo(gsap.utils.clamp(-7, 7, -((e.clientY - rect.top) / rect.height - 0.5) * 14));
        }, { passive: true });
        card.addEventListener('mouseleave', () => { rect = null; gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.55 }); });
      });
    });
  }, rootEl);
  cleanups.push(() => ctx.revert());

  let activeChamber = 1;
  let smoothVel = 0;
  let lastY = lenis ? lenis.scroll : window.scrollY;
  let smoothHorizX = 0;

  const getJumpTarget = (ch) => {
    const vh = metrics.vh;
    if (ch === 1) return 0;
    if (ch === 2) return metrics.rw2T + Math.max(0, (metrics.rw2H - vh) * 0.5);
    if (ch === 3) return metrics.rw3T + Math.max(0, (metrics.rw3H - vh) * 0.45);
    if (ch === 4) return metrics.sec4T - 30;
    return metrics.rw5T + Math.max(0, (metrics.rw5H - vh) * 0.55);
  };

  const tick = () => {
    const sy = lenis ? lenis.scroll : window.scrollY;
    const rawD = sy - lastY;
    lastY = sy;
    const vel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : rawD;
    smoothVel += (gsap.utils.clamp(-16, 16, vel) - smoothVel) * 0.12;

    if (!isDragging) {
      dragOffset += dragVel;
      dragVel *= 0.91;
      if (Math.abs(dragVel) < 0.05) dragVel = 0;
    }

    const vh = metrics.vh;
    const docProg = gsap.utils.clamp(0, 1, sy / metrics.maxDoc);
    lastDocProg = docProg;
    if (dockPct) dockPct.textContent = `${String(Math.round(docProg * 100)).padStart(2, '0')}%`;

    // Chamber 1 Depth Fade
    const c1Exit = gsap.utils.clamp(0, 1, (sy - Math.max(1, metrics.rw1H - vh) * 0.25) / Math.max(1, vh * 0.35));
    const a1 = 1 - c1Exit;
    if (st1) {
      st1.style.opacity = String(a1.toFixed(3));
      st1.style.transform = `scale(${(1 - c1Exit * 0.08).toFixed(4)})`;
      st1.style.pointerEvents = a1 > 0.2 ? 'auto' : 'none';
    }

    // Chamber 2 Lab Depth Enter/Exit
    const r2 = sy - metrics.rw2T;
    const t2 = Math.max(1, metrics.rw2H - vh);
    const a2 = gsap.utils.clamp(0, 1, (r2 + vh * 0.24) / (vh * 0.34)) * (1 - gsap.utils.clamp(0, 1, (sy - (metrics.rw2T + t2 * 0.62)) / (vh * 0.34)));
    if (st2) {
      st2.style.opacity = String(a2.toFixed(3));
      st2.style.transform = `scale(${(0.94 + a2 * 0.06).toFixed(4)})`;
      st2.style.pointerEvents = a2 > 0.2 ? 'auto' : 'none';
    }

    // Chamber 3 Orbital Draggable Carousel
    const r3 = sy - metrics.rw3T;
    const t3 = Math.max(1, metrics.rw3H - vh);
    const a3 = gsap.utils.clamp(0, 1, (r3 + vh * 0.3) / (vh * 0.35));
    if (st3) {
      st3.style.opacity = String(a3.toFixed(3));
      st3.style.pointerEvents = a3 > 0.2 ? 'auto' : 'none';
    }
    webgl?.setChamberAlpha?.(rw3, a3);

    const hP = gsap.utils.clamp(0, 1, (r3 + vh * 0.12) / Math.max(1, t3 * 0.85));
    const combinedTargetX = gsap.utils.clamp(-horizontalState.maxTravelX, 0, -horizontalState.maxTravelX * hP + dragOffset);
    smoothHorizX += (combinedTargetX - smoothHorizX) * 0.14;
    horizontalState.currentX = smoothHorizX;
    if (orbTrack) orbTrack.style.transform = `translate3d(${smoothHorizX.toFixed(2)}px, 0, 0)`;

    const effP = horizontalState.maxTravelX > 1 ? gsap.utils.clamp(0, 1, -smoothHorizX / horizontalState.maxTravelX) : hP;
    const skewDeg = gsap.utils.clamp(-5, 5, smoothVel * 0.3 - dragVel * 0.14);
    orbCards.forEach((card, i) => {
      card.style.transform = `skewX(${skewDeg.toFixed(2)}deg)`;
      webgl?.setHorizontalCardPan?.(i, gsap.utils.clamp(-0.08, 0.08, (effP - i / 3) * 0.08));
    });
    if (stepReadout) stepReadout.textContent = `${String(Math.min(4, Math.max(1, Math.floor(effP * 3.99) + 1))).padStart(2, '0')} — 04`;

    let nextCh = 1;
    if (sy >= metrics.rw5T - vh * 0.35) nextCh = 5;
    else if (sy >= metrics.sec4T - vh * 0.45) nextCh = 4;
    else if (sy >= metrics.rw3T - vh * 0.15) nextCh = 3;
    else if (sy >= metrics.rw2T - vh * 0.15) nextCh = 2;
    if (nextCh !== activeChamber) {
      activeChamber = nextCh;
      dockBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.chamberJump) === activeChamber));
      audio?.playWhoosh?.();
    }
  };

  gsap.ticker.add(tick);
  cleanups.push(() => gsap.ticker.remove(tick));

  return {
    setOriginMood,
    runLiquidTransition,
    triggerDragImpulse: (px) => { dragVel += px; },
    getJumpTarget,
    getStats: () => ({
      tier: 3,
      enabled: true,
      activeOrigin,
      activeChamber,
      progress: Number(lastDocProg.toFixed(2)),
      pinSpacers: document.querySelectorAll('.pin-spacer').length,
      horizontalX: Number(smoothHorizX.toFixed(2)),
      dragOffset: Number(dragOffset.toFixed(2)),
      audio: audio?.getStats?.() || null,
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
