/* =========================================================================
   AVOTU — CHAPTER THEMES (JS)
   Сопутствует chapter-themes.css.

   Что делает:
   1. Хранит, какая тема у какой главы (CHAPTER_THEMES).
   2. Для новых глав подбирает тему по ключевому слову или арке одной строкой.
   3. applyChapterTheme(chapterId, element) вешает data-chapter-theme на
      контейнер, создаёт фоновый слой эффектов (.ct-fx) с частицами и
      полосу прогресса чтения. Повторный вызов просто меняет тему.
   4. applyChapterTheme(null) или clearChapterTheme() снимает тему
      (главная, лор, персонажи — без темы).

   Зависимостей нет. В SSR ничего не делает (проверяет window).
   ========================================================================= */

/** Все 15 тем из chapter-themes.css. Новая тема — добавь имя сюда и блок в CSS. */
export const THEMES = [
  'ash-flame',
  'lightning',
  'portal',
  'arena',
  'prison',
  'yashil-forest',
  'agdash-city',
  'black-mask',
  'teleport',
  'dome',
  'blood-moon',
  'ice-rift',
  'golden-runes',
  'abyss',
  'storm',
];

/**
 * Ключевые слова → тема. Ключ пишется в нижнем регистре, можно по-русски и по-английски.
 * Используется для новых глав: в CHAPTER_THEMES достаточно написать слово.
 */
export const THEME_KEYWORDS = {
  // пламя, пепел, Авоту
  fire: 'ash-flame', flame: 'ash-flame', ash: 'ash-flame', avotu: 'ash-flame',
  'пламя': 'ash-flame', 'огонь': 'ash-flame', 'пепел': 'ash-flame', 'авоту': 'ash-flame',
  // молния, Анар
  lightning: 'lightning', anar: 'lightning',
  'молния': 'lightning', 'анар': 'lightning',
  // порталы и разрывы
  portal: 'portal', rift: 'portal', breach: 'portal',
  'портал': 'portal', 'разрыв': 'portal', 'прорыв': 'portal',
  // турнир
  arena: 'arena', tournament: 'arena', training: 'arena',
  'арена': 'arena', 'турнир': 'arena', 'тренировка': 'arena',
  // тюрьма
  prison: 'prison', cell: 'prison', chains: 'prison',
  'тюрьма': 'prison', 'темница': 'prison', 'плен': 'prison',
  // арка Яшиля
  yashil: 'yashil-forest', forest: 'yashil-forest', campfire: 'yashil-forest', etcha: 'yashil-forest',
  'яшиль': 'yashil-forest', 'лес': 'yashil-forest', 'костёр': 'yashil-forest', 'костер': 'yashil-forest', 'этча': 'yashil-forest',
  // город
  city: 'agdash-city', agdash: 'agdash-city',
  'город': 'agdash-city', 'агдаш': 'agdash-city',
  // маска, тайна
  mask: 'black-mask', secret: 'black-mask', shadow: 'black-mask',
  'маска': 'black-mask', 'тайна': 'black-mask', 'тень': 'black-mask',
  // телепорт, Атыш
  teleport: 'teleport', atysh: 'teleport', sword: 'teleport',
  'телепорт': 'teleport', 'атыш': 'teleport', 'меч': 'teleport',
  // купол, щит
  dome: 'dome', shield: 'dome', barrier: 'dome',
  'купол': 'dome', 'щит': 'dome', 'барьер': 'dome',
  // кровь
  blood: 'blood-moon', moon: 'blood-moon', loss: 'blood-moon',
  'кровь': 'blood-moon', 'луна': 'blood-moon', 'потеря': 'blood-moon',
  // лёд
  ice: 'ice-rift', snow: 'ice-rift', cold: 'ice-rift',
  'лёд': 'ice-rift', 'лед': 'ice-rift', 'снег': 'ice-rift', 'холод': 'ice-rift',
  // руны, Сиварус
  runes: 'golden-runes', rune: 'golden-runes', sivarus: 'golden-runes', disciples: 'golden-runes',
  'руны': 'golden-runes', 'сиварус': 'golden-runes', 'ученики': 'golden-runes',
  // бездна, шахта
  abyss: 'abyss', mine: 'abyss', depth: 'abyss',
  'бездна': 'abyss', 'рудник': 'abyss', 'шахта': 'abyss', 'глубина': 'abyss',
  // буря
  storm: 'storm', rain: 'storm', battle: 'storm',
  'буря': 'storm', 'гроза': 'storm', 'дождь': 'storm', 'битва': 'storm',
};

/**
 * Карта глав 1–28.
 * Значение — имя темы ИЛИ ключевое слово (см. THEME_KEYWORDS).
 *
 * Привязано к канону:
 *  11 — прорыв на Восточном руднике → abyss
 *  13 — ночной туман, время до первого разрыва (арка Яшиля) → yashil-forest
 *  15 — «Чёртов пепел» → ash-flame
 *  19 — Яшиль → yashil-forest
 *  23–24 — Яшиль «всё-таки стал щитом» → storm / dome
 *  25–27 — подготовка к турниру, 7 дней тренировок, канун турнира → lightning / arena
 *  28 — «Где Авоту?»: битва, купол держат посменно, Атыш вытаскивает меч
 *       и телепортирует всех → teleport
 * Остальные главы подобраны по настроению, чтобы темы чередовались.
 * Если тема не нравится — поменяй одно слово в строке.
 */
export const CHAPTER_THEMES = {
  1: 'ash-flame',
  2: 'portal',
  3: 'lightning',
  4: 'ash-flame',
  5: 'portal',
  6: 'storm',
  7: 'lightning',
  8: 'agdash-city',
  9: 'black-mask',
  10: 'prison',
  11: 'abyss',
  12: 'blood-moon',
  13: 'yashil-forest',
  14: 'golden-runes',
  15: 'ash-flame',
  16: 'yashil-forest',
  17: 'ice-rift',
  18: 'golden-runes',
  19: 'yashil-forest',
  20: 'storm',
  21: 'blood-moon',
  22: 'yashil-forest',
  23: 'storm',
  24: 'dome',
  25: 'lightning',
  26: 'arena',
  27: 'arena',
  28: 'teleport',

  /* ---- ГЛАВА 29 И ДАЛЕЕ: одна строка на главу ----
     Можно имя темы:          29: 'ice-rift',
     или ключевое слово:      30: 'турнир',
     или несколько слов —     31: 'атыш битва',   (берётся первое найденное)
     Если глава не указана, тема выбирается автоматически по кругу (FALLBACK_ORDER).
  */
};

/** Порядок для глав без записи: детерминированно, номер главы → тема. */
export const FALLBACK_ORDER = [
  'ash-flame', 'portal', 'lightning', 'storm', 'golden-runes',
  'blood-moon', 'abyss', 'dome', 'ice-rift', 'arena',
];

/* ------------------------------------------------------------------------- */

/** Превращает "chapter-12", "12", 12, { id: 12 } в число 12 (или null). */
function toChapterNumber(chapterId) {
  if (chapterId === null || chapterId === undefined || chapterId === false) return null;
  if (typeof chapterId === 'object') {
    return toChapterNumber(chapterId.id ?? chapterId.number ?? chapterId.chapter ?? null);
  }
  const match = String(chapterId).match(/\d+/);
  if (!match) return null;
  const n = parseInt(match[0], 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Имя темы, ключевое слово или несколько слов → имя темы (или null).
 * resolveTheme('dome') → 'dome'; resolveTheme('Турнир') → 'arena';
 * resolveTheme('атыш битва') → 'teleport'
 */
export function resolveTheme(value) {
  if (!value) return null;
  const text = String(value).trim().toLowerCase();
  if (THEMES.includes(text)) return text;
  if (THEME_KEYWORDS[text]) return THEME_KEYWORDS[text];
  const words = text.split(/[\s,;:/|]+/).filter(Boolean);
  for (const word of words) {
    if (THEMES.includes(word)) return word;
    if (THEME_KEYWORDS[word]) return THEME_KEYWORDS[word];
  }
  return null;
}

/** Номер/ID главы → имя темы (всегда что-то возвращает для валидного номера). */
export function getChapterTheme(chapterId) {
  const n = toChapterNumber(chapterId);
  if (n === null) return null;
  const mapped = resolveTheme(CHAPTER_THEMES[n]);
  if (mapped) return mapped;
  return FALLBACK_ORDER[(n - 1) % FALLBACK_ORDER.length];
}

/* ---------------------------- DOM-часть ---------------------------------- */

const state = {
  element: null,
  theme: null,
  seed: 1,
  fx: null,
  progress: null,
  rafId: 0,
  listening: false,
  motionQuery: null,
};

const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';

/** Маленький детерминированный генератор: у главы всегда одинаковая раскладка частиц. */
function seededRandom(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function particleCount() {
  if (prefersReducedMotion()) return 0;
  const narrow = window.innerWidth <= 768;
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4
    || (navigator.connection && navigator.connection.saveData);
  if (narrow) return lowPower ? 6 : 10;
  return lowPower ? 14 : 24;
}

function ensureLayers() {
  if (state.fx && document.body.contains(state.fx)) return;

  const fx = document.createElement('div');
  fx.className = 'ct-fx';
  fx.setAttribute('aria-hidden', 'true');
  fx.innerHTML =
    '<div class="ct-aura"></div>' +
    '<div class="ct-portal"></div>' +
    '<div class="ct-flash"></div>' +
    '<div class="ct-runes ct-runes--left"><div class="ct-runes-track"></div></div>' +
    '<div class="ct-runes ct-runes--right"><div class="ct-runes-track"></div></div>' +
    '<div class="ct-particles"></div>';

  const progress = document.createElement('div');
  progress.className = 'ct-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<div class="ct-progress-fill"></div>';

  document.body.appendChild(fx);
  document.body.appendChild(progress);
  state.fx = fx;
  state.progress = progress;
}

function buildParticles() {
  if (!state.fx) return;
  const host = state.fx.querySelector('.ct-particles');
  if (!host) return;
  host.textContent = '';

  const count = particleCount();
  const rand = seededRandom(state.seed * 9973 + 17);
  const frag = document.createDocumentFragment();

  for (let i = 0; i < count; i += 1) {
    const p = document.createElement('span');
    p.className = 'ct-particle';
    const d = 10 + rand() * 14;                       // базовая длительность, с
    p.style.setProperty('--x', (rand() * 100).toFixed(2));
    p.style.setProperty('--y', (8 + rand() * 84).toFixed(2));
    p.style.setProperty('--d', d.toFixed(2));
    p.style.setProperty('--delay', (rand() * d).toFixed(2));
    p.style.setProperty('--s', (0.5 + rand() * 1.1).toFixed(2));
    p.style.setProperty('--sway', ((rand() - 0.5) * 120).toFixed(1));
    p.style.setProperty('--o', (0.45 + rand() * 0.5).toFixed(2));
    frag.appendChild(p);
  }
  host.appendChild(frag);
}

function updateProgress() {
  state.rafId = 0;
  if (!state.progress) return;
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  state.progress.style.setProperty('--ct-progress', value.toFixed(4));
}

function onScroll() {
  if (!state.rafId) state.rafId = window.requestAnimationFrame(updateProgress);
}

let resizeTimer = 0;
function onResize() {
  onScroll();
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(buildParticles, 250);  // пересчёт для мобильных/десктопа
}

function onMotionChange() {
  buildParticles();
}

function startListening() {
  if (state.listening) return;
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  if (window.matchMedia) {
    state.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (state.motionQuery.addEventListener) state.motionQuery.addEventListener('change', onMotionChange);
  }
  state.listening = true;
}

function stopListening() {
  if (!state.listening) return;
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('resize', onResize);
  if (state.motionQuery && state.motionQuery.removeEventListener) {
    state.motionQuery.removeEventListener('change', onMotionChange);
  }
  if (state.rafId) window.cancelAnimationFrame(state.rafId);
  state.rafId = 0;
  state.listening = false;
}

function resolveElement(element) {
  if (element && element.nodeType === 1) return element;
  if (typeof element === 'string') return document.querySelector(element);
  return document.querySelector('.app-container') || document.body;
}

/**
 * Снять тему: убрать атрибут, фоновый слой и прогресс.
 */
export function clearChapterTheme(element) {
  if (!isBrowser()) return;
  const el = element ? resolveElement(element) : state.element;
  if (el) el.removeAttribute('data-chapter-theme');
  if (state.element && state.element !== el) state.element.removeAttribute('data-chapter-theme');
  stopListening();
  if (state.fx) state.fx.remove();
  if (state.progress) state.progress.remove();
  state.fx = null;
  state.progress = null;
  state.element = null;
  state.theme = null;
}

/**
 * Применить тему главы.
 * @param {number|string|object|null} chapterId  12, "12", "chapter-12", {id: 12}; null — снять тему.
 *        Можно передать и имя темы/ключевое слово: applyChapterTheme('storm').
 * @param {Element|string} [element]  куда повесить атрибут; по умолчанию .app-container.
 * @returns {string|null} имя применённой темы
 */
export function applyChapterTheme(chapterId, element) {
  if (!isBrowser()) return null;

  const n = toChapterNumber(chapterId);
  const theme = n !== null ? getChapterTheme(n) : resolveTheme(chapterId);
  if (!theme) {
    clearChapterTheme(element);
    return null;
  }

  const el = resolveElement(element);
  if (!el) return null;

  if (state.element && state.element !== el) state.element.removeAttribute('data-chapter-theme');

  ensureLayers();
  el.setAttribute('data-chapter-theme', theme);
  state.fx.setAttribute('data-chapter-theme', theme);
  state.progress.setAttribute('data-chapter-theme', theme);

  const seed = n !== null ? n : THEMES.indexOf(theme) + 100;
  const changed = theme !== state.theme || seed !== state.seed || !state.fx.querySelector('.ct-particle');
  state.element = el;
  state.theme = theme;
  state.seed = seed;

  if (changed) buildParticles();
  startListening();
  updateProgress();
  // текст главы мог ещё не загрузиться — пересчитать прогресс чуть позже
  window.setTimeout(updateProgress, 400);

  return theme;
}

export default applyChapterTheme;
