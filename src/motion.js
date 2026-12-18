// =========================================================================
// AVOTU — MOTION LAYER
// Scroll reveal (IntersectionObserver), route transitions and hero parallax.
// Only transform/opacity are animated (see motion.css). Everything here is
// inert when the reader prefers reduced motion. The interactive map page
// (.map-wide / .avotu-interactive-map) is deliberately left untouched.
// =========================================================================

const REDUCED = typeof window !== 'undefined'
  && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Blocks that appear softly when they scroll into view. Elements that are
// already on screen when bound are never hidden: the load animations in
// site-fx.css own the first screen, this layer owns everything below it.
const REVEAL_SELECTOR = [
  '.chapter-list button',
  '.character-card',
  '.character-feature',
  '.lore-section',
  '.lore-fact',
  '.comic-page',
  '.quiz-promo',
  '.book-facts',
  '.seo-section',
  '.start-reading',
  '.glossary-item',
  '.timeline-item',
  '.places-card',
  '.how-card',
  '.connections-group',
].join(',');

let inited = false;
let revealObserver = null;
let scanQueued = false;

function inExcludedZone(el) {
  return Boolean(el.closest('.map-wide, .avotu-interactive-map'));
}

function bindReveal(el) {
  if (el.dataset.mvBound || inExcludedZone(el)) return;
  el.dataset.mvBound = '1';
  const rect = el.getBoundingClientRect();
  // In view (or already scrolled past): leave it exactly as it is.
  if (rect.bottom <= 0 || rect.top < window.innerHeight) return;
  // Gentle cascade inside grids/lists, capped so long lists stay snappy.
  const parent = el.parentElement;
  if (parent) {
    const idx = Array.prototype.indexOf.call(parent.children, el);
    const step = Math.min(Math.max(idx, 0), 10);
    el.style.setProperty('--mv-delay', `${step * 40}ms`);
  }
  el.classList.add('mv-reveal');
  revealObserver.observe(el);
}

function scanReveal() {
  scanQueued = false;
  if (!revealObserver) return;
  document.querySelectorAll(REVEAL_SELECTOR).forEach(bindReveal);
}

function queueScan() {
  if (scanQueued) return;
  scanQueued = true;
  requestAnimationFrame(scanReveal);
}

function initReveal() {
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      revealObserver.unobserve(el);
      el.classList.add('mv-in');
      // Hand the element back to its own hover/load transitions once the
      // reveal has played, so nothing keeps the slow reveal timing.
      window.setTimeout(() => {
        el.classList.remove('mv-reveal', 'mv-in');
        el.style.removeProperty('--mv-delay');
      }, 950);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });

  scanReveal();
  // SPA: views swap DOM subtrees instead of loading pages — rescan cheaply.
  new MutationObserver(queueScan).observe(document.body, {
    childList: true,
    subtree: true,
  });
}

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

// Soft fade + rise on route change. Called from App on route-level state
// changes; the class lives on <main class="content-wrapper">.
export function playPageIn() {
  if (REDUCED) return;
  const main = document.querySelector('.content-wrapper');
  if (!main || main.classList.contains('map-wide')) return;
  main.classList.remove('mv-enter');
  // Restart the animation even if a previous one is still running.
  void main.offsetWidth;
  main.classList.add('mv-enter');
}

export function initMotion() {
  if (inited || REDUCED || typeof window === 'undefined') return;
  inited = true;
  initReveal();
  initHeroParallax();
  document.addEventListener('animationend', (event) => {
    if (event.animationName === 'mv-page-in') {
      event.target.classList?.remove('mv-enter');
    }
  });
}
