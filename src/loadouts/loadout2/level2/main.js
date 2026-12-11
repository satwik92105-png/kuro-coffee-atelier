import { initMotionCore, wireCommonUI } from '../../../shared/motion-core.js';
import { mountLevel2Flagship } from './choreography.js';

let motionEnabled = true;
let core = initMotionCore({ enabled: true });

const loadLevel2WebGL = (opts) => import('./media-webgl.js').then((m) => m.initMediaWebGL(opts));

let flagship = mountLevel2Flagship(document.body, {
  lenis: core.lenis,
  enabled: true,
  skipPreloader: false,
  loadWebGL: loadLevel2WebGL,
});

wireCommonUI({
  getLenis: () => core.lenis,
  onToggleMotion: (next) => {
    motionEnabled = next;
    flagship.unmount?.();
    core.destroy();
    core = initMotionCore({ enabled: next });
    flagship = mountLevel2Flagship(document.body, {
      lenis: core.lenis,
      enabled: next,
      skipPreloader: true,
      loadWebGL: loadLevel2WebGL,
    });
  },
  onFilterRefresh: () => flagship.refresh?.(),
});

// Wire Level 2 filter chips cleanly alongside shared booking
const filterChips = document.querySelectorAll('.l2-chip');
const ledgerRows = document.querySelectorAll('.l2-ledger-row');
filterChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    filterChips.forEach((c) => {
      const act = c === chip;
      c.classList.toggle('is-active', act);
      c.setAttribute('aria-selected', String(act));
    });
    ledgerRows.forEach((row) => {
      row.hidden = !(f === 'all' || row.dataset.category === f);
    });
    flagship.refresh?.();
  });
});

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const id = anchor.getAttribute('href');
    if (!id || id === '#') return;
    const target = document.querySelector(id);
    if (target && core.lenis) {
      e.preventDefault();
      core.lenis.scrollTo(target, { offset: -64 });
    }
  });
});

window.__kuroTier = {
  tier: 2,
  getStats: () => ({ tier: 2, ...(flagship.getStats?.() || {}) }),
  getWebGLStats: () => flagship.getStats?.()?.webgl || null,
};
