import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(ScrollTrigger, CustomEase);

CustomEase.create('cinematic', '0.76, 0, 0.24, 1');
CustomEase.create('editorial', '0.16, 1, 0.3, 1');
CustomEase.create('snapBack', '0.34, 1.56, 0.64, 1');

export function initMotionCore({ enabled = true } = {}) {
  document.documentElement.style.scrollBehavior = 'auto';

  if (!enabled) {
    document.documentElement.setAttribute('data-motion', 'off');
    return { lenis: null, enabled: false, destroy: () => {} };
  }

  document.documentElement.setAttribute('data-motion', 'on');

  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4,
    infinite: false,
  });

  lenis.on('scroll', ScrollTrigger.update);

  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return {
    lenis,
    enabled: true,
    destroy: () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((st) => st.kill());
    },
  };
}

export function createViewportGuard(element, { onEnter, onLeave, rootMargin = '120px 0px' }) {
  const observer = new IntersectionObserver(
    ([entry]) => (entry.isIntersecting ? onEnter() : onLeave()),
    { rootMargin }
  );
  observer.observe(element);
  return () => observer.disconnect();
}

export function wireCommonUI({ getLenis, onToggleMotion, onFilterRefresh, wrapTransition }) {
  const motionToggleBtn = document.querySelector('[data-motion-toggle]');
  let enabled = true;

  motionToggleBtn?.addEventListener('click', () => {
    enabled = !enabled;
    onToggleMotion?.(enabled);
    motionToggleBtn.textContent = enabled ? 'Motion: ON' : 'Motion: OFF';
    motionToggleBtn.setAttribute('aria-pressed', String(enabled));
  });

  // Menu filters
  const filterChips = document.querySelectorAll('.filter-chip');
  const cards = document.querySelectorAll('#menu-cards-grid .ledger-card');
  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const filter = chip.dataset.filter;
      filterChips.forEach((c) => {
        const active = c === chip;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-selected', String(active));
      });
      cards.forEach((card) => {
        card.hidden = !(filter === 'all' || card.dataset.category === filter);
      });
      onFilterRefresh?.();
    });
  });

  // Booking Dialog
  const dialog = document.getElementById('booking-dialog');
  const openBtns = document.querySelectorAll('[data-open-booking]');
  const closeBtns = document.querySelectorAll('[data-close-booking]');
  const form = document.getElementById('booking-form');
  const confirmEl = document.getElementById('booking-confirmation');
  const summaryEl = document.getElementById('confirmation-summary');
  const resetBtn = document.querySelector('[data-reset-booking]');
  let lastTrigger = null;

  const openDialog = (trigger) => {
    if (!dialog) return;
    lastTrigger = trigger;
    const exec = () => {
      dialog.hidden = false;
      getLenis?.()?.stop();
      dialog.querySelector('select, input, button')?.focus();
    };
    if (wrapTransition) wrapTransition(exec);
    else exec();
  };
  const closeDialog = () => {
    if (!dialog) return;
    const exec = () => {
      dialog.hidden = true;
      getLenis?.()?.start();
      lastTrigger?.focus();
    };
    if (wrapTransition) wrapTransition(exec);
    else exec();
  };

  openBtns.forEach((b) => b.addEventListener('click', () => openDialog(b)));
  closeBtns.forEach((b) => b.addEventListener('click', closeDialog));
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) closeDialog();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dialog && !dialog.hidden) closeDialog();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim() || 'Guest';
    const guests = String(data.get('guests') || '2 seats');
    const flight = String(data.get('flight') || 'Three-Course Filter Flight');
    const slot = String(data.get('slot') || 'Saturday · 10:00');
    summaryEl.textContent = `${name} — ${guests} allocated for ${flight} on ${slot} at Kuro Roastery.`;
    form.hidden = true;
    confirmEl.hidden = false;
  });

  resetBtn?.addEventListener('click', () => {
    form.reset();
    confirmEl.hidden = true;
    form.hidden = false;
  });
}
