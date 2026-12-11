import gsap from 'gsap';

export function initCursorHUD(lenis) {
  const mm = gsap.matchMedia();

  mm.add('(hover: hover) and (pointer: fine)', () => {
    const reticle = document.querySelector('.l2-cursor-reticle');
    const ring = document.querySelector('.l2-reticle-progress');
    const dot = document.querySelector('.l2-reticle-dot');
    const pill = document.querySelector('.l2-reticle-pill');
    const portal = document.querySelector('.l2-cursor-portal');
    const portalImg = document.querySelector('.l2-portal-img');
    if (!reticle || !ring || !dot || !pill) return;

    document.body.classList.add('l2-cursor-active');
    const CIRC = 125.66;
    const cleanups = [];

    const state = {
      tx: window.innerWidth / 2,
      ty: window.innerHeight / 2,
      cx: window.innerWidth / 2,
      cy: window.innerHeight / 2,
      px: window.innerWidth / 2,
      py: window.innerHeight / 2,
      pointerMoved: false,
      hoverMode: null,
      isScrolling: false,
      portalVisible: false,
      lastNativeY: window.scrollY,
      lastProgress: -1,
      scrollTimer: null,
    };

    const onMove = (e) => {
      state.pointerMoved = true;
      state.tx = e.clientX;
      state.ty = e.clientY;
      gsap.to(reticle, { opacity: 1, duration: 0.22, overwrite: 'auto' });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    cleanups.push(() => window.removeEventListener('pointermove', onMove));

    const labels = { view: 'VIEW', open: 'OPEN', drag: 'DRAG', taste: 'INSPECT', magnetic: '' };
    const setMode = (mode) => {
      state.hoverMode = mode;
      reticle.classList.toggle('is-magnetic', mode === 'magnetic');
      if (mode && mode !== 'magnetic') {
        pill.textContent = labels[mode] ?? mode.toUpperCase();
        pill.classList.add('is-visible');
      } else if (!state.isScrolling) {
        pill.classList.remove('is-visible');
      }
    };

    document.querySelectorAll('[data-cursor]').forEach((node) => {
      const type = node.dataset.cursor;
      const enter = () => setMode(type);
      const leave = () => setMode(null);
      node.addEventListener('mouseenter', enter);
      node.addEventListener('mouseleave', leave);
      cleanups.push(() => {
        node.removeEventListener('mouseenter', enter);
        node.removeEventListener('mouseleave', leave);
      });
    });

    if (portal && portalImg) {
      document.querySelectorAll('[data-cursor-img]').forEach((node) => {
        const enter = () => {
          const src = node.getAttribute('data-cursor-img');
          if (src && portalImg.getAttribute('src') !== src) portalImg.setAttribute('src', src);
          state.portalVisible = true;
          gsap.to(portal, { opacity: 0.96, scale: 1, duration: 0.32, ease: 'power3.out', overwrite: 'auto' });
        };
        const leave = () => {
          state.portalVisible = false;
          gsap.to(portal, { opacity: 0, scale: 0.86, duration: 0.24, ease: 'power2.out', overwrite: 'auto' });
        };
        node.addEventListener('mouseenter', enter);
        node.addEventListener('mouseleave', leave);
        cleanups.push(() => {
          node.removeEventListener('mouseenter', enter);
          node.removeEventListener('mouseleave', leave);
        });
      });
    }

    const tick = () => {
      state.cx += (state.tx - state.cx) * 0.16;
      state.cy += (state.ty - state.cy) * 0.16;
      state.px += (state.tx - state.px) * 0.09;
      state.py += (state.ty - state.py) * 0.09;

      const sy = lenis ? lenis.scroll : window.scrollY;
      const nativeDelta = sy - state.lastNativeY;
      state.lastNativeY = sy;
      const vel = lenis && Math.abs(lenis.velocity) > 0.01 ? lenis.velocity : nativeDelta;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = gsap.utils.clamp(0, 1, sy / maxScroll);

      if (Math.abs(progress - state.lastProgress) > 0.0002) {
        state.lastProgress = progress;
        ring.style.strokeDashoffset = String(CIRC * (1 - progress));
      }

      if (Math.abs(vel) > 0.4) {
        state.isScrolling = true;
        if (!state.hoverMode) {
          pill.textContent = vel > 0 ? 'SCROLL ↓' : 'SCROLL ↑';
          pill.classList.add('is-visible');
        }
        clearTimeout(state.scrollTimer);
        state.scrollTimer = setTimeout(() => {
          state.isScrolling = false;
          if (!state.hoverMode) pill.classList.remove('is-visible');
        }, 200);
      } else if (!state.hoverMode && state.pointerMoved) {
        if (progress < 0.02) {
          pill.textContent = 'SCROLL ↓';
          pill.classList.add('is-visible');
        } else if (progress > 0.94) {
          pill.textContent = 'TOP ↑';
          pill.classList.add('is-visible');
        } else if (!state.isScrolling) {
          pill.classList.remove('is-visible');
        }
      }

      gsap.set(reticle, {
        x: state.tx,
        y: state.ty,
        xPercent: -50,
        yPercent: -50,
        force3D: true,
      });

      gsap.set(pill, {
        x: state.cx,
        y: state.cy - 34,
        xPercent: -50,
        yPercent: -50,
        force3D: true,
      });

      if (portal && state.portalVisible) {
        const tilt = gsap.utils.clamp(-6, 6, (state.tx - state.px) * 0.16);
        gsap.set(portal, { x: state.px + 28, y: state.py - 140, rotation: tilt, force3D: true });
      }
    };

    gsap.ticker.add(tick);
    return () => {
      clearTimeout(state.scrollTimer);
      gsap.ticker.remove(tick);
      cleanups.forEach((fn) => fn());
      document.body.classList.remove('l2-cursor-active');
      gsap.set([reticle, pill], { opacity: 0, clearProps: 'transform' });
      if (portal) gsap.set(portal, { opacity: 0, clearProps: 'transform' });
    };
  });

  return () => mm.revert();
}
