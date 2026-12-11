import { initMotionCore, wireCommonUI } from '../shared/motion-core.js';
import { mountStickyAtelier } from '../level2/choreography.js';

let motionEnabled = true;
let core = initMotionCore({ enabled: true });

const loadLevel3WebGL = (opts) => import('./spatial-webgl.js').then((m) => m.initSpatial3DWebGL(opts));

let choreography = mountStickyAtelier(document.body, {
  lenis: core.lenis,
  enabled: true,
  skipPreloader: false,
  loadWebGL: loadLevel3WebGL,
});

wireCommonUI({
  getLenis: () => core.lenis,
  onToggleMotion: (next) => {
    motionEnabled = next;
    choreography.unmount?.();
    core.destroy();
    core = initMotionCore({ enabled: next });
    choreography = mountStickyAtelier(document.body, {
      lenis: core.lenis,
      enabled: next,
      skipPreloader: true,
      loadWebGL: loadLevel3WebGL,
    });
  },
  onFilterRefresh: () => choreography.refresh?.(),
});

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const id = anchor.getAttribute('href');
    if (!id || id === '#') return;
    const ch = Number(anchor.dataset.jumpChapter || 0);
    const y = ch && choreography.getJumpTarget ? choreography.getJumpTarget(ch) : null;
    if (core.lenis && typeof y === 'number') {
      e.preventDefault();
      core.lenis.scrollTo(y, { duration: 1.25 });
      return;
    }
    const el = document.querySelector(id);
    if (el && core.lenis) {
      e.preventDefault();
      core.lenis.scrollTo(el, { offset: -20 });
    }
  });
});

window.__kuroTier = {
  tier: 3,
  getStats: () => ({ tier: 3, ...(choreography.getStats?.() || {}) }),
  getWebGLStats: () => choreography.getStats?.()?.webgl || null,
};
