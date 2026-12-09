/* =========================================================================
   AVOTU — CHAPTER THEMES v2 (JS)
   Сопутствует chapter-themes.css.

   Что делает:
   1. Хранит, какая тема у какой главы (CHAPTER_THEMES).
   2. Для новых глав подбирает тему по ключевому слову или арке одной строкой.
   3. applyChapterTheme(chapterId, element):
      - вешает data-chapter-theme на контейнер (.app-container по умолчанию);
      - создаёт слой ЗА текстом (.ct-fx: аура, портал);
      - создаёт слой ПОВЕРХ страницы (.ct-fx-over: частицы, руны по краям,
        свечение краёв, вспышки), pointer-events: none;
      - создаёт полосу прогресса чтения.
      Повторный вызов просто меняет тему.
   4. applyChapterTheme(null) или clearChapterTheme() снимает тему.

   Интенсивность: CSS-переменная --ct-intensity (в chapter-themes.css, :root).
   JS читает её и масштабирует число частиц.

   Зависимостей нет. В SSR ничего не делает (проверяет window).
   ========================================================================= */

/** Все 15 тем. Новая тема — имя сюда, цвета в CSS, частицы в THEME_FX. */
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
 * Виды частиц: длительность цикла d (с), масштаб s, непрозрачность o.
 * Каждый вид имеет класс .ct-particle--<вид> в CSS.
 */
export const PARTICLE_KINDS = {
  ember:   { d: [7, 13],    s: [0.6, 1.4], o: [0.55, 0.9] },   // угли вверх
  streak:  { d: [3, 6],     s: [0.7, 1.3], o: [0.5, 0.85] },   // искра-росчерк вверх
  ash:     { d: [10, 18],   s: [0.6, 1.3], o: [0.25, 0.5] },   // пепел оседает
  spark:   { d: [3, 7],     s: [0.6, 1.4], o: [0.7, 1] },      // разряд на месте
  bolt:    { d: [5, 11],    s: [0.6, 1.2], o: [0.55, 0.85] },  // зигзаг молнии
  glint:   { d: [3, 7],     s: [0.5, 1.2], o: [0.6, 0.95] },   // звёздный блик
  ring:    { d: [3.5, 7],   s: [0.7, 1.6], o: [0.45, 0.75] },  // кольцо портала
  mote:    { d: [7, 13],    s: [0.6, 1.3], o: [0.45, 0.8] },   // парящий огонёк
  firefly: { d: [6, 11],    s: [0.7, 1.3], o: [0.6, 0.95] },   // светлячок
  sand:    { d: [4, 8],     s: [0.6, 1.4], o: [0.35, 0.7] },   // песок поперёк
  dust:    { d: [14, 22],   s: [0.6, 1.3], o: [0.25, 0.55] },  // пыль
  leaf:    { d: [9, 14],    s: [0.7, 1.3], o: [0.45, 0.75] },  // лист
  pixel:   { d: [8, 14],    s: [0.7, 1.4], o: [0.5, 0.85] },   // неоновый пиксель
  smoke:   { d: [12, 18],   s: [0.8, 1.4], o: [0.08, 0.16] },  // дым
  tear:    { d: [3, 6],     s: [0.7, 1.3], o: [0.6, 0.95] },   // разрыв пространства
  shard:   { d: [9, 15],    s: [0.6, 1.3], o: [0.5, 0.85] },   // осколок купола
  drop:    { d: [5, 9],     s: [0.7, 1.3], o: [0.45, 0.75] },  // капля
  snow:    { d: [9, 15],    s: [0.5, 1.3], o: [0.5, 0.9] },    // снежинка
  glyph:   { d: [10, 16],   s: [0.7, 1.2], o: [0.35, 0.65] },  // всплывающая руна
  bubble:  { d: [9, 15],    s: [0.6, 1.4], o: [0.4, 0.7] },    // пузырь
  rain:    { d: [0.7, 1.2], s: [0.7, 1.3], o: [0.25, 0.5] },   // дождь
};

/**
 * Частицы каждой темы: [вид, вес]. Вес — доля среди частиц темы.
 * density — множитель количества (1 = обычное).
 * glyphs — символы для вида glyph.
 */
export const THEME_FX = {
  'ash-flame':     { kinds: [['ember', 6], ['streak', 2], ['ash', 2]] },
  'lightning':     { kinds: [['spark', 5], ['bolt', 2], ['glint', 2], ['mote', 1]] },
  'portal':        { kinds: [['ring', 5], ['mote', 3], ['glint', 2]] },
  'arena':         { kinds: [['sand', 6], ['ember', 2], ['glint', 1]] },
  'prison':        { kinds: [['dust', 6], ['ash', 2], ['glint', 1]], density: 0.85 },
  'yashil-forest': { kinds: [['firefly', 6], ['leaf', 2], ['ember', 1], ['mote', 1]] },
  'agdash-city':   { kinds: [['pixel', 5], ['mote', 2], ['glint', 2], ['streak', 1]] },
  'black-mask':    { kinds: [['smoke', 3], ['ember', 3], ['ash', 3]], density: 0.9 },
  'teleport':      { kinds: [['tear', 5], ['streak', 3], ['ring', 1], ['glint', 1]] },
  'dome':          { kinds: [['shard', 5], ['glint', 3], ['mote', 2]] },
  'blood-moon':    { kinds: [['drop', 5], ['ember', 2], ['ash', 2]] },
  'ice-rift':      { kinds: [['snow', 6], ['glint', 3], ['shard', 1]] },
  'golden-runes':  { kinds: [['glyph', 5], ['mote', 3], ['glint', 2]], glyphs: 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ' },
  'abyss':         { kinds: [['bubble', 6], ['mote', 3], ['dust', 1]] },
  'storm':         { kinds: [['rain', 9], ['bolt', 1], ['spark', 1]], density: 1.3 },
};

/** Базовое число частиц при --ct-intensity: 1. */
export const PARTICLE_BUDGET = {
  mobile: 22,          // обычный телефон
  mobileLow: 18,       // слабый телефон / режим экономии трафика
  desktop: 34,
  desktopLow: 24,
  mobileMax: 40,       // потолок при высокой интенсивности
  desktopMax: 60,
};

/**
 * Ключевые слова → тема (нижний регистр, русский и английский).
 */
export const THEME_KEYWORDS = {
  fire: 'ash-flame', flame: 'ash-flame', ash: 'ash-flame', avotu: 'ash-flame',
  'пламя': 'ash-flame', 'огонь': 'ash-flame', 'пепел': 'ash-flame', 'авоту': 'ash-flame',
  lightning: 'lightning', anar: 'lightning',
  'молния': 'lightning', 'анар': 'lightning',
  portal: 'portal', rift: 'portal', breach: 'portal',
  'портал': 'portal', 'разрыв': 'portal', 'прорыв': 'portal',
  arena: 'arena', tournament: 'arena', training: 'arena',
  'арена': 'arena', 'турнир': 'arena', 'тренировка': 'arena',
  prison: 'prison', cell: 'prison', chains: 'prison',
  'тюрьма': 'prison', 'темница': 'prison', 'плен': 'prison',
  yashil: 'yashil-forest', forest: 'yashil-forest', campfire: 'yashil-forest', etcha: 'yashil-forest',
  'яшиль': 'yashil-forest', 'лес': 'yashil-forest', 'костёр': 'yashil-forest', 'костер': 'yashil-forest', 'этча': 'yashil-forest',
  city: 'agdash-city', agdash: 'agdash-city',
  'город': 'agdash-city', 'агдаш': 'agdash-city',
  mask: 'black-mask', secret: 'black-mask', shadow: 'black-mask',
  'маска': 'black-mask', 'тайна': 'black-mask', 'тень': 'black-mask',
  teleport: 'teleport', atysh: 'teleport', sword: 'teleport',
  'телепорт': 'teleport', 'атыш': 'teleport', 'меч': 'teleport',
  dome: 'dome', shield: 'dome', barrier: 'dome',
  'купол': 'dome', 'щит': 'dome', 'барьер': 'dome',
  blood: 'blood-moon', moon: 'blood-moon', loss: 'blood-moon',
  'кровь': 'blood-moon', 'луна': 'blood-moon', 'потеря': 'blood-moon',
  ice: 'ice-rift', snow: 'ice-rift', cold: 'ice-rift',
  'лёд': 'ice-rift', 'лед': 'ice-rift', 'снег': 'ice-rift', 'холод': 'ice-rift',
  runes: 'golden-runes', rune: 'golden-runes', sivarus: 'golden-runes', disciples: 'golden-runes',
  'руны': 'golden-runes', 'сиварус': 'golden-runes', 'ученики': 'golden-runes',
  abyss: 'abyss', mine: 'abyss', depth: 'abyss',
  'бездна': 'abyss', 'рудник': 'abyss', 'шахта': 'abyss', 'глубина': 'abyss',
  storm: 'storm', rain: 'storm', battle: 'storm',
  'буря': 'storm', 'гроза': 'storm', 'дождь': 'storm', 'битва': 'storm',
};

/**
 * Карта глав 1–28. Значение — имя темы ИЛИ ключевое слово.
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
 * Остальные — по настроению, чтобы темы чередовались. Меняется одним словом.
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
     Имя темы:               29: 'ice-rift',
     или ключевое слово:     30: 'турнир',
     или несколько слов —    31: 'атыш битва',   (берётся первое найденное)
     Если глава не указана, тема выбирается по кругу (FALLBACK_ORDER).
  */
};

/** Порядок для глав без записи. */
export const FALLBACK_ORDER = [
  'ash-flame', 'portal', 'lightning', 'storm', 'golden-runes',
  'blood-moon', 'abyss', 'dome', 'ice-rift', 'arena',
];

/* ------------------------------------------------------------------------- */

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

/** Имя темы / ключевое слово / несколько слов → имя темы (или null). */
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

/** Номер/ID главы → имя темы. */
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
  over: null,
  progress: null,
  rafId: 0,
  listening: false,
  motionQuery: null,
  widthClass: '',
};

const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';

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

function isNarrow() {
  return window.innerWidth <= 768;
}

function readIntensity() {
  const el = state.element || document.documentElement;
  const raw = window.getComputedStyle(el).getPropertyValue('--ct-intensity');
  const value = parseFloat(raw);
  return Number.isFinite(value) ? Math.max(0, value) : 1;
}

function particleCount(theme) {
  if (prefersReducedMotion()) return 0;
  const intensity = readIntensity();
  if (intensity === 0) return 0;
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4
    || !!(navigator.connection && navigator.connection.saveData);
  const narrow = isNarrow();
  const base = narrow
    ? (lowPower ? PARTICLE_BUDGET.mobileLow : PARTICLE_BUDGET.mobile)
    : (lowPower ? PARTICLE_BUDGET.desktopLow : PARTICLE_BUDGET.desktop);
  const density = (THEME_FX[theme] && THEME_FX[theme].density) || 1;
  const max = narrow ? PARTICLE_BUDGET.mobileMax : PARTICLE_BUDGET.desktopMax;
  // при интенсивности ≥1 на телефоне не меньше 18 частиц в любой теме
  const min = intensity >= 1 ? (narrow ? PARTICLE_BUDGET.mobileLow : PARTICLE_BUDGET.desktopLow) : 0;
  return Math.min(max, Math.max(min, Math.round(base * density * intensity)));
}

/** Раскладка видов по весам (метод наибольших остатков), затем перемешивание. */
function planKinds(theme, count, rand) {
  const cfg = THEME_FX[theme] || THEME_FX['ash-flame'];
  const total = cfg.kinds.reduce((sum, [, w]) => sum + w, 0);
  const plan = cfg.kinds.map(([kind, w]) => {
    const exact = (count * w) / total;
    return { kind, n: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let left = count - plan.reduce((sum, p) => sum + p.n, 0);
  plan.slice().sort((a, b) => b.rest - a.rest).forEach((p) => {
    if (left > 0) { p.n += 1; left -= 1; }
  });
  const list = [];
  plan.forEach((p) => { for (let i = 0; i < p.n; i += 1) list.push(p.kind); });
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const range = (rand, [a, b]) => a + rand() * (b - a);

function ensureLayers() {
  if (state.fx && state.over && document.body.contains(state.fx) && document.body.contains(state.over)) return;
  removeLayers();

  const fx = document.createElement('div');
  fx.className = 'ct-fx';
  fx.setAttribute('aria-hidden', 'true');
  fx.innerHTML = '<div class="ct-aura"></div><div class="ct-portal"></div>';

  const over = document.createElement('div');
  over.className = 'ct-fx-over';
  over.setAttribute('aria-hidden', 'true');
  over.innerHTML =
    '<div class="ct-edge"></div>' +
    '<div class="ct-flash"></div>' +
    '<div class="ct-runes ct-runes--left"><div class="ct-runes-track"></div></div>' +
    '<div class="ct-runes ct-runes--right"><div class="ct-runes-track"></div></div>' +
    '<div class="ct-particles"></div>';

  const progress = document.createElement('div');
  progress.className = 'ct-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<div class="ct-progress-fill"></div>';

  document.body.appendChild(fx);
  document.body.appendChild(over);
  document.body.appendChild(progress);
  state.fx = fx;
  state.over = over;
  state.progress = progress;
}

function removeLayers() {
  ['fx', 'over', 'progress'].forEach((key) => {
    if (state[key]) state[key].remove();
    state[key] = null;
  });
}

function buildParticles() {
  if (!state.over || !state.theme) return;
  const host = state.over.querySelector('.ct-particles');
  if (!host) return;
  host.textContent = '';

  const theme = state.theme;
  const count = particleCount(theme);
  if (!count) return;

  const rand = seededRandom(state.seed * 9973 + 17);
  const kinds = planKinds(theme, count, rand);
  const glyphs = Array.from((THEME_FX[theme] && THEME_FX[theme].glyphs) || 'ᚠᚱᛟᛉ');
  const frag = document.createDocumentFragment();

  kinds.forEach((kind) => {
    const cfg = PARTICLE_KINDS[kind] || PARTICLE_KINDS.ember;
    const p = document.createElement('span');
    p.className = `ct-particle ct-particle--${kind}`;
    const d = range(rand, cfg.d);
    p.style.setProperty('--x', (2 + rand() * 96).toFixed(2));
    p.style.setProperty('--y', (6 + rand() * 88).toFixed(2));
    p.style.setProperty('--d', d.toFixed(2));
    p.style.setProperty('--delay', (rand() * d).toFixed(2));
    p.style.setProperty('--s', range(rand, cfg.s).toFixed(2));
    p.style.setProperty('--sway', ((rand() - 0.5) * 120).toFixed(1));
    p.style.setProperty('--sway2', ((rand() - 0.5) * 120).toFixed(1));
    p.style.setProperty('--rot', ((rand() - 0.5) * 720).toFixed(0));
    p.style.setProperty('--o', range(rand, cfg.o).toFixed(2));
    if (kind === 'glyph') p.textContent = glyphs[Math.floor(rand() * glyphs.length)];
    frag.appendChild(p);
  });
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
  // На телефоне resize срабатывает при показе/скрытии адресной строки —
  // пересобираем частицы только при смене «телефон ↔ десктоп».
  const cls = isNarrow() ? 'narrow' : 'wide';
  if (cls === state.widthClass) return;
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    state.widthClass = isNarrow() ? 'narrow' : 'wide';
    buildParticles();
  }, 250);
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

/** Снять тему: убрать атрибут, оба слоя эффектов и прогресс. */
export function clearChapterTheme(element) {
  if (!isBrowser()) return;
  const el = element ? resolveElement(element) : state.element;
  if (el) el.removeAttribute('data-chapter-theme');
  if (state.element && state.element !== el) state.element.removeAttribute('data-chapter-theme');
  stopListening();
  removeLayers();
  state.element = null;
  state.theme = null;
}

/**
 * Применить тему главы.
 * @param {number|string|object|null} chapterId  12, "12", "chapter-12", {id: 12}; null — снять тему.
 *        Можно передать имя темы/ключевое слово: applyChapterTheme('storm').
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
  state.over.setAttribute('data-chapter-theme', theme);
  state.progress.setAttribute('data-chapter-theme', theme);

  const seed = n !== null ? n : THEMES.indexOf(theme) + 100;
  const changed = theme !== state.theme || seed !== state.seed
    || !state.over.querySelector('.ct-particle');
  state.element = el;
  state.theme = theme;
  state.seed = seed;
  state.widthClass = isNarrow() ? 'narrow' : 'wide';

  if (changed) buildParticles();
  startListening();
  updateProgress();
  window.setTimeout(updateProgress, 400);

  return theme;
}

/**
 * Пересобрать частицы после смены --ct-intensity на лету
 * (например, если автор сделает переключатель «магия: меньше/больше»).
 */
export function refreshChapterFx() {
  if (!isBrowser()) return;
  buildParticles();
}

export default applyChapterTheme;
