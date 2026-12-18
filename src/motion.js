// =========================================================================
// AVOTU — MOTION LAYER
// Hero parallax only. Scroll reveal and route fade-in were removed: they
// made content start invisible and read as slow loading, not as motion.
// Blocks and cards are visible immediately; the remaining movement lives
// in hover/active micro-interactions and the hero (see motion.css).
// Everything here is inert when the reader prefers reduced motion. The
// interactive map page (.map-wide / .avotu-interactive-map) is untouched.
// =========================================================================

const REDUCED = typeof window !== 'undefined'
  && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let inited = false;

function initHeroParallax() {
  let ticking = false;
  const update = () => {
    ticking = false;
    const hero = document.querySelector(
      '.app-container:has(.chapter-list) .hero-content',
    );
    if (!hero) return;
    const header = hero.closest('.header');
    const limit = header ? header.offsetHeight : 0;
    const y = window.scrollY;
    if (!limit || y > limit) {
      if (hero.style.transform) hero.style.transform = '';
      return;
    }
    // The title block drifts a little slower than the page: cheap depth.
    hero.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0)`;
  };
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });
}

// Route changes are instant: no fade/rise on <main>. Kept as a no-op so
// App.jsx call sites stay unchanged.
export function playPageIn() {}

export function initMotion() {
  if (inited || REDUCED || typeof window === 'undefined') return;
  inited = true;
  initHeroParallax();
}
