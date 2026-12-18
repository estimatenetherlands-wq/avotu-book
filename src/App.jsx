import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './chapter-themes.css';
import './site-fx.css';
import './motion.css';
import { initMotion, playPageIn } from './motion.js';
import { applyChapterTheme } from './chapter-themes';
import { BLOG_POSTS } from './blog';
// Quiz (questions + its CSS) is a separate chunk: most readers never open
// /quiz, so it should not weigh down the first load on a weak phone.
const Quiz = lazy(() => import('./Quiz'));
const Glossary = lazy(() => import('./Glossary'));
const HowToRead = lazy(() => import('./HowToRead'));
const Timeline = lazy(() => import('./Timeline'));
const Connections = lazy(() => import('./Connections'));
const Places = lazy(() => import('./Places'));
const WorldMap = lazy(() => import('./WorldMap'));
const LoreQuestions = lazy(() => import('./LoreQuestions'));
const BookDiscussion = lazy(() => import('./BookDiscussion'));
const ChapterComments = lazy(() => import('./ChapterComments'));

// OneSignal is loaded on demand too, and only on the production domain.
let oneSignalPromise = null;
function loadOneSignal() {
  // One shared promise for import + init, so an early Subscribe click
  // (before the idle start below) still prompts only after init.
  if (!oneSignalPromise) {
    oneSignalPromise = import('react-onesignal')
      .then((m) => m.default)
      .then(async (OneSignal) => {
        await OneSignal.init({ appId: oneSignalId, allowLocalhostAsSecureOrigin: true });
        return OneSignal;
      });
  }
  return oneSignalPromise;
}

// Same popup geometry as learn.html (LearnApp.jsx): a fixed popup clamped
// inside the *visual* viewport with a margin on every side, rendered in a
// portal on document.body and with no transform of its own. The chapter
// learn-mode tooltip used to centre itself on the word with
// translate(-50%, -100%) and a caret, so a word at the left edge
// (once-blooming, ch.1, Anar's phone 2026-12-10) pushed half of it
// off-screen. left/width here are exactly what is on screen.
function computePopupPos(rect, view) {
  const vv = window.visualViewport;
  const vw = view?.width ?? vv?.width ?? window.innerWidth;
  const vh = view?.height ?? vv?.height ?? window.innerHeight;
  const ox = view?.offsetLeft ?? vv?.offsetLeft ?? 0;
  const oy = view?.offsetTop ?? vv?.offsetTop ?? 0;
  const M = 12; // margin from every screen edge
  const GAP = 8;
  const width = Math.max(0, Math.min(330, vw - M * 2));
  const cx = rect.left + rect.width / 2;
  const left = ox + Math.max(M, Math.min(cx - ox - width / 2, vw - width - M));
  const spaceBelow = vh - M - (rect.bottom - oy + GAP);
  const spaceAbove = (rect.top - oy - GAP) - M;
  const above = spaceBelow < 250 && spaceAbove > spaceBelow;
  const maxHeight = Math.max(120, Math.min(480, above ? spaceAbove : spaceBelow));
  return {
    left: Math.round(left),
    width: Math.round(width),
    maxHeight: Math.round(maxHeight),
    top: Math.round(above ? rect.top - GAP : rect.bottom + GAP),
    above,
    vh, oy, margin: M,
    scrollY: window.scrollY,
  };
}

async function fetchWithTimeout(url, ms = 4000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { signal: ctrl.signal }); }
  finally { clearTimeout(timer); }
}

const COPY = {
  ru: {
    home: 'Главная',
    lore: 'Лор',
    characters: 'Персонажи',
    comic: 'Комикс',
    blog: 'Блог',
    quiz: 'Квиз',
    glossary: 'Глоссарий',
    howToRead: 'С чего начать',
    timeline: 'Таймлайн',
    connections: 'Связи',
    places: 'Места',
    map: 'Карта мира',
    questions: 'Вопросы о лоре',
    discussion: 'Обсуждение',
    chapters: 'Главы',
    startReading: 'Читать с первой главы',
    startNav: 'Начать читать',
    continueNav: 'Продолжить чтение',
    moreSections: 'Мир и ещё',
    quizPromoTitle: 'Кто ты из пяти друзей?',
    quizPromoText: 'Короткий квиз: маг молний, стратег, прораб, механик или боец-медик — кто из героев Avotu ближе тебе?',
    quizPromoButton: 'Пройти квиз',
    learnPromoTitle: 'Avotu Learn — английский по тёмному фэнтези',
    learnPromoText: 'Читайте главы на английском: перевод слова по клику с другими значениями, личный словарь, карточки повторения и озвучка. Бесплатно, все 28 глав.',
    learnPromoButton: 'Учить английский',
    learnPromoHow: 'Как это работает',
    blogIntro: 'Статьи об авторе, мире Avotu и героях книги.',
    readPost: 'Читать статью',
    backToBlog: '← Все статьи',
    postNotFoundTitle: 'Статья не найдена',
    postNotFoundText: 'Такой статьи в блоге нет. Возможно, ссылка устарела или в адресе опечатка.',
    chapterNotFoundTitle: 'Глава не найдена',
    chapterNotFoundText: 'Такой главы в книге нет. Возможно, ссылка устарела или в адресе опечатка.',
    characterNotFoundTitle: 'Персонаж не найден',
    characterNotFoundText: 'Такого персонажа в галерее нет. Возможно, ссылка устарела или в адресе опечатка.',
    backToCharacters: '← Все персонажи',
    toc: 'Оглавление',
    toToc: 'К оглавлению',
    prev: 'Предыдущая глава',
    next: 'Следующая глава',
    author: 'Автор',
    telegram: 'Telegram: Mays Netherlands Life',
    subscribe: 'Уведомлять о новых главах',
    views: 'просмотров',
    likes: 'лайков',
    listen: 'Слушать главу',
    stop: 'Остановить',
    generating: 'Загрузка...',
    loading: 'Загрузка...',
    characterIndex: 'Список персонажей',
    characterIntro: 'Референсы и краткие описания ключевых персонажей.',
    comicIntro: 'Первая глава в покадровой сборке. Арт без встроенного текста, все надписи добавляются отдельно.',
    backToReading: 'Вернуться к чтению',
    seoTitle: 'О проекте Avotu',
    seoText:
      'Добро пожаловать в мир Avotu — эпическую дарк-фэнтези сагу, доступную для чтения онлайн бесплатно. Это хроники огненного эльфа, людей из другого мира и тех, кто пытается сохранить человечность в мире пепла.',
    audioMissing: 'Озвучка этой главы пока не готова.',
    comicSoon: 'Комикс пока готовится. Загляните позже.',
    learnModeOn: 'Режим обучения: Вкл 🎓',
    learnModeOff: 'Режим обучения: Выкл 🎓',
    learnInstructions: 'Нажмите на слово или выделите фразу для дословного перевода.',
    ownership: 'Автор: Mays. Книга также публикуется на Royal Road под именем MaysAuthor.'
  },
  en: {
    home: 'Home',
    lore: 'Lore',
    characters: 'Characters',
    comic: 'Comic',
    blog: 'Blog',
    quiz: 'Quiz',
    glossary: 'Glossary',
    howToRead: 'Start here',
    timeline: 'Timeline',
    connections: 'Connections',
    places: 'Places',
    map: 'World Map',
    questions: 'Lore questions',
    discussion: 'Discussion',
    chapters: 'Chapters',
    startReading: 'Start reading',
    startNav: 'Start reading',
    continueNav: 'Continue reading',
    moreSections: 'World & more',
    quizPromoTitle: 'Which of the five friends are you?',
    quizPromoText: 'A short quiz: lightning mage, strategist, foreman, mechanic or fighter-medic — which AVOTU hero is closest to you?',
    quizPromoButton: 'Take the quiz',
    learnPromoTitle: 'Avotu Learn — English through dark fantasy',
    learnPromoText: 'Read the chapters in English: click any word for its translation and other senses, save it to your dictionary, review flashcards and listen. Free, all 28 chapters.',
    learnPromoButton: 'Learn English',
    learnPromoHow: 'How it works',
    blogIntro: 'Articles about the author, the world of AVOTU and the heroes of the book.',
    readPost: 'Read article',
    backToBlog: '← All articles',
    postNotFoundTitle: 'Article not found',
    postNotFoundText: 'There is no such article in the blog. The link may be outdated, or the address may contain a typo.',
    chapterNotFoundTitle: 'Chapter not found',
    chapterNotFoundText: 'There is no such chapter in the book. The link may be outdated, or the address may contain a typo.',
    characterNotFoundTitle: 'Character not found',
    characterNotFoundText: 'There is no such character in the gallery. The link may be outdated, or the address may contain a typo.',
    backToCharacters: '← All characters',
    toc: 'Table of Contents',
    toToc: 'To Contents',
    prev: 'Previous Chapter',
    next: 'Next Chapter',
    author: 'Author',
    telegram: 'Telegram: Mays Netherlands Life',
    subscribe: 'Notify me about new chapters',
    views: 'views',
    likes: 'likes',
    listen: 'Listen to Chapter',
    stop: 'Stop Narrating',
    generating: 'Loading...',
    loading: 'Loading...',
    characterIndex: 'Character Index',
    characterIntro: 'Reference sheets and short descriptions for key characters.',
    comicIntro: 'Chapter one assembled panel by panel. Art stays text-free; lettering is added separately.',
    backToReading: 'Back to reading',
    seoTitle: 'About Avotu Project',
    seoText:
      'Welcome to the world of Avotu, an epic dark fantasy saga available to read online for free. These are chronicles of a fire elf, people from another world, and survivors trying to keep their humanity in a world of ash.',
    audioMissing: 'Audio for this chapter is not ready yet.',
    comicSoon: 'The comic is still in the works. Please check back later.',
    learnModeOn: 'Learn Mode: On 🎓',
    learnModeOff: 'Learn Mode: Off 🎓',
    learnInstructions: 'Click any word or highlight a phrase for literal translation.',
    ownership: 'Author: Mays. This book is also published on Royal Road as MaysAuthor.'
  }
};

const oneSignalId = 'de082089-29d1-4cbc-8240-78230e587908';
const wordBoundary = '[^\\p{L}\\p{N}_]';

// Learn Mode word tokens in a chapter. Shared by the renderer and the
// roving-tabindex layout below, so the word count can never drift from
// what is actually rendered.
const LEARN_WORD_SPLIT = /(\b[a-zA-Z0-9'’-]+)/u;
const LEARN_WORD_TEST = /^[a-zA-Z0-9'’-]+$/;
function countLearnWords(paragraph) {
  if (typeof paragraph !== 'string' || paragraph === '***') return 0;
  return paragraph.split(LEARN_WORD_SPLIT).filter((token) => LEARN_WORD_TEST.test(token)).length;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normaliseAlias(value, lang) {
  return value.toLocaleLowerCase(lang === 'ru' ? 'ru-RU' : 'en-US');
}

// Chapters with published English audio (public/audio/en/chapter-N.mp3).
// Russian narration was removed at the author's request on 2026-12-17:
// the player exists only in the English version. Do not restore RU audio.
// Bump this when English audio for new chapters is uploaded.
const LAST_AUDIO_CHAPTER = 28;

function buildRoutePath(route, lang) {
  let path = '/';
  if (route.view === 'CHAPTER') path = `/chapter/${route.index + 1}`;
  else if (route.view === 'CHAPTER_NOT_FOUND') {
    // Keep the dead chapter address the reader arrived at, but never
    // trust a history state to point anywhere outside /chapter.
    path = typeof route.path === 'string' && /^\/chapter(?:\/[^/]+)?$/.test(route.path)
      ? route.path
      : '/chapter';
  }
  else if (route.view === 'LORE') path = '/lore';
  else if (route.view === 'CHARACTERS' && route.characterId) path = `/characters/${encodeURIComponent(route.characterId)}`;
  else if (route.view === 'CHARACTERS') path = '/characters';
  else if (route.view === 'COMIC') path = '/comic';
  else if (route.view === 'BLOG' && route.slug) path = `/blog/${encodeURIComponent(route.slug)}`;
  else if (route.view === 'BLOG') path = '/blog';
  else if (route.view === 'QUIZ') path = '/quiz';
  else if (route.view === 'GLOSSARY') path = '/glossary';
  else if (route.view === 'HOW') path = '/how-to-read';
  else if (route.view === 'TIMELINE') path = '/timeline';
  else if (route.view === 'CONNECTIONS') path = '/connections';
  else if (route.view === 'PLACES') path = '/places';
  else if (route.view === 'MAP') path = '/map';
  else if (route.view === 'QUESTIONS') path = '/questions';
  else if (route.view === 'DISCUSSION') path = '/discussion';
  return lang === 'en' ? `${path}?lang=en` : path;
}

// A malformed percent escape in a shared link (e.g. /characters/%E0%A4%A)
// must not crash routing with a URIError. Keep the raw segment: it matches
// no character or article, so the normal not-found view handles it.
function decodeRouteSegment(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseRoutePath(rawPathname) {
  const pathname = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, '') : rawPathname;
  const chapterMatch = pathname.match(/^\/chapter\/(\d+)\/?$/);
  if (chapterMatch && Number.isSafeInteger(Number(chapterMatch[1]))) {
    return { view: 'CHAPTER', index: Number(chapterMatch[1]) - 1 };
  }
  // /chapter, /chapter/abc, /chapter/-1 and numbers too large to be a
  // chapter index are chapter addresses that do not exist, not the home
  // page. Whether a plain number exists is decided later, once the book
  // index has actually loaded.
  if (/^\/chapter(?:\/[^/]+)?$/.test(pathname)) {
    return { view: 'CHAPTER_NOT_FOUND', path: pathname };
  }
  if (pathname === '/lore') return { view: 'LORE' };
  if (pathname === '/characters') return { view: 'CHARACTERS' };
  if (pathname === '/comic') return { view: 'COMIC' };
  if (pathname === '/blog') return { view: 'BLOG' };
  if (pathname === '/quiz') return { view: 'QUIZ' };
  if (pathname === '/glossary') return { view: 'GLOSSARY' };
  if (pathname === '/how-to-read') return { view: 'HOW' };
  if (pathname === '/timeline') return { view: 'TIMELINE' };
  if (pathname === '/connections') return { view: 'CONNECTIONS' };
  if (pathname === '/places') return { view: 'PLACES' };
  if (pathname === '/map') return { view: 'MAP' };
  if (pathname === '/questions') return { view: 'QUESTIONS' };
  if (pathname === '/discussion') return { view: 'DISCUSSION' };
  const blogMatch = pathname.match(/^\/blog\/([^/]+)\/?$/);
  if (blogMatch) return { view: 'BLOG', slug: decodeRouteSegment(blogMatch[1]) };
  const characterMatch = pathname.match(/^\/characters\/([^/]+)\/?$/);
  if (characterMatch) return { view: 'CHARACTERS', characterId: decodeRouteSegment(characterMatch[1]) };
  return null;
}

function parseRouteHash(hash) {
  const cleanHash = hash.replace(/^#/, '');
  const chapterMatch = cleanHash.match(/^chapter-(\d+)$/);
  if (chapterMatch && Number.isSafeInteger(Number(chapterMatch[1]))) {
    return { view: 'CHAPTER', index: Number(chapterMatch[1]) - 1 };
  }
  const deadChapterHash = cleanHash.match(/^chapter-([^/]+)$/);
  if (deadChapterHash) return { view: 'CHAPTER_NOT_FOUND', path: `/chapter/${deadChapterHash[1]}` };
  if (cleanHash === 'lore') return { view: 'LORE' };
  if (cleanHash === 'characters') return { view: 'CHARACTERS' };
  if (cleanHash === 'comic') return { view: 'COMIC' };
  if (cleanHash === 'blog') return { view: 'BLOG' };
  if (cleanHash === 'quiz') return { view: 'QUIZ' };
  if (cleanHash === 'glossary') return { view: 'GLOSSARY' };
  if (cleanHash === 'how-to-read') return { view: 'HOW' };
  if (cleanHash === 'timeline') return { view: 'TIMELINE' };
  if (cleanHash === 'connections') return { view: 'CONNECTIONS' };
  if (cleanHash === 'places') return { view: 'PLACES' };
  if (cleanHash === 'map') return { view: 'MAP' };
  if (cleanHash === 'questions') return { view: 'QUESTIONS' };
  if (cleanHash === 'discussion') return { view: 'DISCUSSION' };
  if (cleanHash.startsWith('blog/')) return { view: 'BLOG', slug: decodeRouteSegment(cleanHash.replace('blog/', '')) };
  if (cleanHash.startsWith('characters/')) {
    return { view: 'CHARACTERS', characterId: decodeRouteSegment(cleanHash.replace('characters/', '')) };
  }
  return { view: 'HOME' };
}

function parseCurrentRoute() {
  // Old shared links used hash routes (#chapter-1); keep them working.
  if (window.location.hash && window.location.hash !== '#home') {
    return parseRouteHash(window.location.hash);
  }
  return parseRoutePath(window.location.pathname) || { view: 'HOME' };
}

function getInitialLang() {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (fromUrl === 'en' || fromUrl === 'ru') {
    // Remember an explicit link language in the same key the language
    // switch uses: route normalisation drops ?lang=ru from the address,
    // so without this a reload fell back to the previously saved language.
    try { localStorage.setItem('avotu_lang', fromUrl); } catch { /* ignore */ }
    return fromUrl;
  }
  try {
    const saved = localStorage.getItem('avotu_lang');
    if (saved === 'en' || saved === 'ru') return saved;
  } catch { /* localStorage unavailable */ }
  return 'ru';
}

// Personal reading progress only (this device): last chapter + scroll
// ratio, and chapters scrolled to the end. No server, no invented stats.
function readReadingProgress() {
  try {
    const v = JSON.parse(localStorage.getItem('avotu_reading_progress_v1') || 'null');
    if (!v || typeof v !== 'object' || !Number.isInteger(v.index) || v.index < 0) return null;
    return { index: v.index,
      // Only a real finite number counts: a damaged "0.9", true or null
      // must not turn into a place the reader never reached.
      ratio: Number.isFinite(v.ratio) ? Math.min(1, Math.max(0, v.ratio)) : 0,
      // Dedupe here, not just on write, so a damaged list cannot push the
      // finished-chapter counter or progress bar past the book length.
      read: Array.isArray(v.read)
        ? [...new Set(v.read.filter((n) => Number.isInteger(n) && n >= 0))]
        : [] };
  } catch { return null; }
}

// A stored entry only counts as progress when the reader actually read
// something. Merely opening a chapter records {index, ratio: 0, read: []};
// treating that as progress hid the "start from chapter 1" button and
// produced a continue card naming a later chapter at 0 finished (live QA,
// 2026-12-17). Legacy entries shaped like that read as "no progress"
// without deleting them; the read marks in the chapter list keep using
// the raw state.
function hasReadingProgress(progress, chapters) {
  if (!progress || !chapters?.[progress.index]) return false;
  return progress.ratio > 0 || progress.read.length > 0;
}

// Where "continue" lands: the next chapter once the saved one is
// finished, otherwise the saved chapter itself at its saved ratio.
function continueTarget(progress, chapters) {
  const finished = progress.ratio >= 0.9 && progress.index + 1 < chapters.length;
  return { idx: finished ? progress.index + 1 : progress.index,
    restoreRatio: finished ? 0 : progress.ratio };
}

// Opening a chapter records which chapter it is, not a scroll position:
// the page may still sit at the previous view's offset, so measuring it
// could mark a chapter finished unread. Reopening the saved chapter keeps
// its saved ratio; any other chapter starts at 0, finished list untouched.
function readingProgressOnOpen(prev, index) {
  return { index, ratio: prev?.index === index ? prev.ratio : 0,
    read: [...new Set(prev?.read || [])] };
}

function readingProgressOnScroll(prev, index, ratio) {
  const read = new Set(prev?.read || []);
  if (ratio >= 0.9) read.add(index);
  return { index, ratio, read: [...read] };
}

function writeReadingProgress(next) {
  try { localStorage.setItem('avotu_reading_progress_v1', JSON.stringify(next)); } catch { /* unavailable */ }
}

// Chapter likes live only on this device. A damaged or foreign value in
// localStorage must never break opening a chapter, so anything that is
// not an array of strings reads as "no likes yet".
function readLikedChapters() {
  try {
    const v = JSON.parse(localStorage.getItem('avotu_v5_likes') || '[]');
    return Array.isArray(v) ? v.filter((k) => typeof k === 'string') : [];
  } catch { return []; }
}

// A damaged translation cache must read as empty, not as a string/array
// that later lookups and spreads were never written for.
function readTranslationCache() {
  try {
    const v = JSON.parse(localStorage.getItem('avotu_translations_v2') || '{}');
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([, t]) => typeof t === 'string'));
  } catch { return {}; }
}

function QuizPromo({ t, onOpen }) {
  return (
    <section className="quiz-promo">
      <div className="quiz-promo-copy">
        <h3>{t.quizPromoTitle}</h3>
        <p>{t.quizPromoText}</p>
      </div>
      <button type="button" className="nav-btn accent quiz-promo-btn" onClick={onOpen}>
        {t.quizPromoButton} →
      </button>
    </section>
  );
}


function LearnPromo({ t, href = '/learn.html', onHow }) {
  return (
    <section className="quiz-promo learn-promo">
      <div className="quiz-promo-copy">
        <h3>{t.learnPromoTitle}</h3>
        <p>{t.learnPromoText}</p>
      </div>
      <div className="learn-promo-actions">
        <a className="nav-btn accent quiz-promo-btn learn-promo-btn" href={href}>
          {t.learnPromoButton} →
        </a>
        <button type="button" className="nav-btn quiz-promo-btn" onClick={onHow}>
          {t.learnPromoHow}
        </button>
      </div>
    </section>
  );
}

// Honest book facts only: no invented reviews, ratings or reader counts.
// Word counts are rounded from the edited chapter texts (RU 38,999 /
// EN 50,676 words, counted 2026-12-10); chapter count is live from the index.
function BookFacts({ lang, chapterCount }) {
  const ru = lang === 'ru';
  const stats = [
    [chapterCount, ru ? 'глав' : 'chapters'],
    [ru ? '≈39 000' : '≈51,000', ru ? 'слов' : 'words'],
    [2, ru ? 'языка: RU и EN' : 'languages: RU & EN'],
    [LAST_AUDIO_CHAPTER, ru ? 'глав с аудио по-английски' : 'chapters with audio'],
  ];
  const platforms = [
    ['Royal Road', 'https://www.royalroad.com/fiction/210011/avotu-chronicles-of-a-fading-world'],
    ['Wattpad', 'https://www.wattpad.com/story/421143978-avotu-chronicles-of-a-fading-world'],
    ['Author.Today', 'https://author.today/work/699028'],
    ['Inkitt', 'https://www.inkitt.com/stories/1972554'],
  ];
  return (
    <section className="book-facts" aria-label={ru ? 'Книга в цифрах' : 'The book in numbers'}>
      <ul className="book-facts-stats">
        {stats.map(([value, label]) => (
          <li key={label}><strong>{value}</strong><span>{label}</span></li>
        ))}
      </ul>
      <p className="book-facts-platforms">
        {ru ? 'Книга также выходит на площадках: ' : 'Also published on: '}
        {platforms.map(([name, href], i) => (
          <span key={name}>{i > 0 && ' · '}<a href={href} target="_blank" rel="noopener noreferrer">{name}</a></span>
        ))}
      </p>
    </section>
  );
}

function App() {
  const [lang, setLang] = useState(getInitialLang);
  const [view, setView] = useState('HOME');
  const [bookIndex, setBookIndex] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [comicIssue, setComicIssue] = useState(null);
  const [selectedCharacterId, setSelectedCharacterId] = useState(null);
  const [blogSlug, setBlogSlug] = useState(null);
  const [currentContent, setCurrentContent] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(null);
  const [currentLoreFile, setCurrentLoreFile] = useState(null);
  const [readingReturnRoute, setReadingReturnRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [views, setViews] = useState(null);
  const [likes, setLikes] = useState(null);
  const [hasLiked, setHasLiked] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);

  const [isLearnMode, setIsLearnMode] = useState(false);
  // Roving tabindex for Learn Mode words: a chapter has on the order of a
  // thousand words, and one Tab stop per word made the end of the chapter
  // unreachable by keyboard. Exactly one word (this index, clamped to the
  // chapter) is in the Tab sequence; the rest stay clickable/tappable and
  // are reached with Left/Right/Home/End from the focused word.
  const [learnWordIndex, setLearnWordIndex] = useState(0);
  const learnWordLayout = useMemo(() => {
    const paragraphs = view === 'CHAPTER' && Array.isArray(currentContent?.paragraphs)
      ? currentContent.paragraphs
      : [];
    const offsets = [];
    let total = 0;
    for (const paragraph of paragraphs) {
      offsets.push(total);
      total += countLearnWords(paragraph);
    }
    return { offsets, total };
  }, [view, currentContent]);
  const activeLearnWordIndex = learnWordLayout.total > 0
    ? Math.min(Math.max(learnWordIndex, 0), learnWordLayout.total - 1)
    : 0;
  // A new chapter starts from its first word; toggling Learn Mode off and
  // back on keeps the reader's place (the clamp above keeps it valid).
  useEffect(() => { setLearnWordIndex(0); }, [currentIdx]);
  const [readingScale, setReadingScale] = useState(() => {
    try { const v = Number(localStorage.getItem('avotu_reading_scale')); return [0.9,1,1.12,1.25].includes(v) ? v : 1; } catch { return 1; }
  });
  const changeReadingScale = (dir) => {
    const steps = [0.9, 1, 1.12, 1.25];
    const next = steps[Math.min(steps.length - 1, Math.max(0, steps.indexOf(readingScale) + dir))];
    setReadingScale(next);
    try { localStorage.setItem('avotu_reading_scale', String(next)); } catch { /* unavailable */ }
  };
  const [readingProgress, setReadingProgress] = useState(readReadingProgress);
  const [readingTheme, setReadingTheme] = useState(() => {
    try { return localStorage.getItem('avotu_reading_theme') === 'sepia' ? 'sepia' : 'dark'; } catch { return 'dark'; }
  });
  const toggleReadingTheme = () => {
    const next = readingTheme === 'sepia' ? 'dark' : 'sepia';
    setReadingTheme(next);
    try { localStorage.setItem('avotu_reading_theme', next); } catch { /* unavailable */ }
  };
  const [parallelContent, setParallelContent] = useState(null);
  const [visibleParallelParagraphs, setVisibleParallelParagraphs] = useState({});
  const [activeWordInfo, setActiveWordInfo] = useState(null);
  const [translationCache, setTranslationCache] = useState(readTranslationCache);

  const audioRef = useRef(null);
  const routeReadyRef = useRef(false);
  const oneSignalEnabled = window.location.hostname === 'avotu-book.vercel.app';
  const t = COPY[lang];

  // Анимированная тема главы (chapter-themes.css/js): у каждой главы свой
  // дизайн, на главной/лоре/персонажах/комиксе тема снимается.
  // Escape закрывает попап перевода (клавиатура)
  useEffect(() => {
    if (!activeWordInfo) return;
    const onKey = (e) => { if (e.key === 'Escape') setActiveWordInfo(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [activeWordInfo]);

  // Auto-bookmark: save place while reading (throttled), so the home page
  // can offer "continue" without the reader pressing anything.
  useEffect(() => {
    // currentIdx moves before the fetch lands, so also require the loaded
    // content to be that chapter: a failed load records nothing, and a
    // scroll mid-load is not credited to a chapter not on screen yet.
    if (view !== 'CHAPTER' || currentIdx === null || currentContent?.index !== currentIdx) return;
    let timer = null;
    const save = (nextFor) => setReadingProgress((prev) => {
      const next = nextFor(prev);
      writeReadingProgress(next);
      return next;
    });
    // A reader who opens a chapter and leaves without scrolling has still
    // moved: home must offer this chapter, not the previous one.
    save((prev) => readingProgressOnOpen(prev, currentIdx));
    const openedAt = Date.now();
    const saveScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      save((prev) => readingProgressOnScroll(prev, currentIdx, ratio));
    };
    const onScroll = () => {
      // loadChapter positions the page itself right after opening (top,
      // restored ratio or route offset). Those programmatic scrolls are
      // not reading: letting one through would erase a larger saved ratio
      // or finish a chapter nobody scrolled. Only later scrolls count.
      if (Date.now() - openedAt < 200) return;
      clearTimeout(timer);
      timer = setTimeout(saveScroll, 300);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener('scroll', onScroll); };
  }, [view, currentIdx, currentContent]);

  useEffect(() => {
    applyChapterTheme(view === 'CHAPTER' && currentIdx !== null ? currentIdx + 1 : null);
  }, [view, currentIdx, loading]);

  // Motion layer: scroll reveal + hero parallax, set up once. Inert when
  // the reader prefers reduced motion (see motion.js / motion.css).
  useEffect(() => { initMotion(); }, []);

  // Soft fade + rise whenever the route-level view changes. Scroll position
  // is already set by the router at this point, so nothing jumps.
  useEffect(() => { playPageIn(); }, [view, currentIdx, blogSlug, currentLoreFile]);

  const characterById = useMemo(() => {
    return new Map(characters.map((character) => [character.id, character]));
  }, [characters]);

  const aliasLookup = useMemo(() => {
    const lookup = new Map();

    characters.forEach((character) => {
      character.aliases?.forEach((alias) => {
        lookup.set(normaliseAlias(alias, lang), character.id);
      });
    });

    return lookup;
  }, [characters, lang]);

  const characterRegex = useMemo(() => {
    const aliases = characters
      .flatMap((character) => character.aliases || [])
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp);

    if (aliases.length === 0) return null;
    return new RegExp(`(^|${wordBoundary})(${aliases.join('|')})(?=$|${wordBoundary})`, 'giu');
  }, [characters]);

  const selectedCharacter = selectedCharacterId
    ? characterById.get(selectedCharacterId)
    : null;
  // Characters load together with the book index behind the loading
  // screen, so an id missing from a loaded list does not exist. An empty
  // list (broken characters.json) proves nothing, so it stays the gallery.
  const characterNotFound = Boolean(selectedCharacterId)
    && characters.length > 0
    && !selectedCharacter;

  function writeRoute(route, options = {}) {
    const routeState = { avotuRoute: true, ...route };
    const method = options.replace ? 'replaceState' : 'pushState';
    window.history[method](routeState, '', buildRoutePath(routeState, lang));
  }

  function changeLang(nextLang) {
    setLang(nextLang);
    try { localStorage.setItem('avotu_lang', nextLang); } catch { /* ignore */ }
    const url = new URL(window.location.href);
    if (nextLang === 'en') url.searchParams.set('lang', 'en');
    else url.searchParams.delete('lang');
    window.history.replaceState(window.history.state, '', url);
  }

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function rememberCurrentScroll() {
    if (view === 'CHAPTER' && currentIdx !== null) {
      const readingRoute = { view: 'CHAPTER', index: currentIdx, scrollY: window.scrollY };
      setReadingReturnRoute(readingRoute);
      writeRoute(readingRoute, { replace: true });
    }
  }

  useEffect(() => {
    if (!oneSignalEnabled) {
      console.log('OneSignal: skipped outside production domain');
      return;
    }

    // Push setup must not compete with the chapter text for a weak phone:
    // start it when the browser is idle (or after a short delay).
    const start = () => loadOneSignal()
      .catch((err) => {
        console.error('OneSignal: initialization failed', err);
      });
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(start, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(start, 1500);
    return () => window.clearTimeout(id);
  }, [oneSignalEnabled]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      fetch(`/content/${lang}/book_index.json`).then((res) => {
        if (!res.ok) throw new Error(`Failed to load book index: ${res.status}`);
        return res.json();
      }),
      fetch(`/content/${lang}/characters.json`).then((res) => {
        if (!res.ok) throw new Error(`Failed to load characters: ${res.status}`);
        return res.json();
      }),
      fetch('/comics/issue-001/manifest.json')
        .then((res) => {
          if (!res.ok) return null;
          return res.json();
        })
        .catch(() => null)
    ])
      .then(([indexData, characterData, comicData]) => {
        if (cancelled) return;
        setBookIndex(indexData);
        setCharacters(characterData.characters || []);
        setComicIssue(comicData);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Could not load site content', err);
        setCharacters([]);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lang]);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    if (!bookIndex || routeReadyRef.current) return;

    const route = window.history.state?.avotuRoute
      ? window.history.state
      : parseCurrentRoute();

    routeReadyRef.current = true;
    writeRoute(route, { replace: true });
    applyRoute(route, { skipHistory: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookIndex]);

  useEffect(() => {
    if (!bookIndex) return undefined;

    const handlePopState = (event) => {
      const route = event.state?.avotuRoute
        ? event.state
        : parseCurrentRoute();

      applyRoute(route, { skipHistory: true });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookIndex, lang]);

  useEffect(() => {
    let title = lang === 'en'
      ? 'Avotu - Dark Fantasy Saga'
      : 'Avotu: Хроники Увядающего Мира';
    let desc = t.seoText;
    let noindex = false;
    let ogType = 'website';
    const defaultImage = 'https://avotu-book.vercel.app/hero-bg-v2.svg';
    let image = defaultImage;

    if (view === 'CHAPTER' && currentContent) {
      title = `${currentContent.title} | Avotu Saga`;
      const first = Array.isArray(currentContent.paragraphs)
        ? currentContent.paragraphs.find((x) => typeof x === 'string' && x.trim().length > 40)
        : null;
      desc = first
        ? `${currentContent.title}. ${first.trim().slice(0, 140)}…`
        : `${currentContent.title}. Avotu dark fantasy saga.`;
    } else if (view === 'CHAPTER_NOT_FOUND') {
      // Client-side not-found view: SPA hosting still answers HTTP 200,
      // so keep the dead address out of search indexes explicitly.
      title = `${t.chapterNotFoundTitle} | Avotu Saga`;
      desc = t.chapterNotFoundText;
      noindex = true;
    } else if (view === 'LORE') {
      title = `${t.lore} | Avotu Saga`;
      desc = lang === 'en'
        ? 'Lore, history, magic, and worldbuilding of Avotu.'
        : 'Лор, история, магия и устройство мира Avotu.';
    } else if (view === 'CHARACTERS' && characterNotFound) {
      // Client-side not-found view: SPA hosting still answers HTTP 200,
      // so keep the dead address out of search indexes explicitly.
      title = `${t.characterNotFoundTitle} | Avotu Saga`;
      desc = t.characterNotFoundText;
      noindex = true;
    } else if (view === 'CHARACTERS' && selectedCharacter) {
      title = `${selectedCharacter.name} — ${selectedCharacter.role} | Avotu`;
      desc = String(selectedCharacter.description || '').slice(0, 160);
      // The portrait already shown on the card, and only in a form that
      // needs no guessing: an absolute URL or a root-relative path.
      const portrait = typeof selectedCharacter.image === 'string'
        ? selectedCharacter.image.trim()
        : '';
      if (/^https?:\/\//.test(portrait)) image = portrait;
      else if (portrait.startsWith('/') && !portrait.startsWith('//')) {
        image = `https://avotu-book.vercel.app${portrait}`;
      }
    } else if (view === 'CHARACTERS') {
      title = `${t.characters} | Avotu Saga`;
      desc = lang === 'en'
        ? 'Character gallery of AVOTU: the fire elf, five friends from Earth, mages and monsters.'
        : 'Галерея персонажей Avotu: огненный эльф, пять друзей с Земли, маги и монстры.';
    } else if (view === 'COMIC') {
      title = `${t.comic} | Avotu Saga`;
      desc = lang === 'en'
        ? 'Panel-by-panel comic adaptation of Avotu Saga.'
        : 'Покадровая комикс-адаптация саги Avotu.';
      // Still a placeholder without panels, so keep it out of search
      // indexes until the comic itself is ready.
      noindex = true;
    } else if (view === 'QUIZ') {
      title = lang === 'en'
        ? 'Which of the five friends are you? | AVOTU Quiz'
        : 'Кто ты из пяти друзей? | Квиз Avotu';
      desc = lang === 'en'
        ? 'Answer 8 questions and find out which of the five friends from Earth you are: Anar, Sasha, Yura, Zhenya or Ravan.'
        : 'Ответь на 8 вопросов и узнай, кто ты из пяти друзей с Земли: Анар, Саша, Юра, Женя или Раван.';
    } else if (view === 'GLOSSARY') {
      title = lang === 'en' ? 'Glossary | AVOTU' : 'Глоссарий | Avotu';
      desc = lang === 'en'
        ? 'Mana, portal vortexes, Agdash, the Hydroli and other terms of the fading world, without spoilers.'
        : 'Мана, портальные воронки, Агдаш, гидроли и другие термины увядающего мира без спойлеров.';
    } else if (view === 'HOW') {
      title = lang === 'en' ? 'How to read and listen | AVOTU' : 'Как читать и слушать | Avotu';
      desc = lang === 'en'
        ? 'All 28 chapters free in English and Russian, English narration in every chapter, and Avotu Learn.'
        : 'Все 28 глав бесплатно на русском и английском, английская озвучка каждой главы и Avotu Learn.';
    } else if (view === 'TIMELINE') {
      title = lang === 'en' ? 'Timeline | AVOTU' : 'Таймлайн мира | Avotu';
      desc = lang === 'en'
        ? 'Sivarus and his twelve disciples, the first great rupture eight years ago, and the five friends from Earth — the fading world in order, without spoilers.'
        : 'Сиварус и двенадцать учеников, первый большой разрыв восемь лет назад и пятеро друзей с Земли — увядающий мир по порядку, без спойлеров.';
    } else if (view === 'CONNECTIONS') {
      title = lang === 'en' ? 'Character connections | AVOTU' : 'Связи персонажей | Avotu';
      desc = lang === 'en'
        ? 'The five friends from Earth, Avotu and his past, Agdash and the world beyond its walls — who is connected to whom, without late twists.'
        : 'Пятеро друзей с Земли, Авоту и его прошлое, Агдаш и мир за его стенами — кто с кем связан, без поздних поворотов.';
    } else if (view === 'PLACES') {
      title = lang === 'en' ? 'Places of the fading world | AVOTU' : 'Места увядающего мира | Avotu';
      desc = lang === 'en'
        ? 'The ash wastes, the Observatory of Sivarus, Agdash and the underwater kingdom of the Hydroli — a gazetteer without invented geography or late spoilers.'
        : 'Пепельные пустоши, Обсерватория Сиваруса, Агдаш и подводное царство гидроли — справочник мест без выдуманной географии и поздних спойлеров.';
    } else if (view === 'MAP') {
      title = lang === 'en' ? 'World Map | AVOTU' : 'Карта мира | Avotu';
      desc = lang === 'en'
        ? 'An approximate map of the world with the main locations marked. The map is schematic and shown at a reduced scale.'
        : 'Примерная карта мира: отмечены основные локации. Карта схематична и приведена в уменьшенном масштабе.';
    } else if (view === 'QUESTIONS') {
      title = lang === 'en' ? 'Reader questions about the lore | AVOTU' : 'Вопросы читателей о лоре | Avotu';
      desc = lang === 'en'
        ? 'Readers ask about the world of AVOTU, and the author answers. Every published question and answer stays in the permanent archive.'
        : 'Читатели спрашивают о мире Avotu, автор отвечает. Каждый опубликованный вопрос и ответ остаётся в постоянном архиве.';
    } else if (view === 'DISCUSSION') {
      title = lang === 'en' ? 'Book discussion | AVOTU' : 'Обсуждение книги | Avotu';
      desc = lang === 'en'
        ? 'Readers discuss AVOTU as a whole: impressions, theories, favourite characters and scenes. Approved messages stay in the permanent archive.'
        : 'Читатели обсуждают Avotu в целом: впечатления, теории, любимые герои и сцены. Одобренные сообщения остаются в постоянном архиве.';
    } else if (view === 'BLOG') {
      const post = BLOG_POSTS.find((item) => item.slug === blogSlug);
      if (blogSlug && !post) {
        // Client-side not-found view: SPA hosting still answers HTTP 200,
        // so keep the dead address out of search indexes explicitly.
        title = `${t.postNotFoundTitle} | Avotu Blog`;
        desc = t.postNotFoundText;
        noindex = true;
      } else {
        title = post ? `${post[lang].title} | Avotu Blog` : `${t.blog} | Avotu Saga`;
        desc = post ? post[lang].description : t.blogIntro;
        if (post) ogType = 'article';
      }
    }

    document.title = title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);

    const metaRobots = document.querySelector('meta[name="robots"]');
    if (noindex) {
      const robots = metaRobots || document.createElement('meta');
      robots.setAttribute('name', 'robots');
      robots.setAttribute('content', 'noindex');
      if (!metaRobots) document.head.appendChild(robots);
    } else if (metaRobots) {
      metaRobots.remove();
    }

    // Open Graph and Twitter follow the same computed title, description
    // and image, otherwise the static home tags in index.html would stay
    // on every route after the JS loads.
    const setMeta = (attr, key, content) => {
      let meta = document.querySelector(`meta[${attr}="${key}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attr, key);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:type', ogType);
    setMeta('property', 'og:locale', lang === 'en' ? 'en_US' : 'ru_RU');
    setMeta('property', 'og:locale:alternate', lang === 'en' ? 'ru_RU' : 'en_US');
    setMeta('property', 'og:image', image);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', desc);
    setMeta('name', 'twitter:image', image);
    // The static 1024x1024 dimensions describe only the default hero
    // image; a character portrait must not inherit them.
    if (image === defaultImage) {
      setMeta('property', 'og:image:width', '1024');
      setMeta('property', 'og:image:height', '1024');
    } else {
      document.querySelector('meta[property="og:image:width"]')?.remove();
      document.querySelector('meta[property="og:image:height"]')?.remove();
    }

    // Canonical + hreflang follow the SPA route, otherwise every page
    // would claim the home URL as canonical.
    // Trailing slashes point at the sitemap form (/lore/ -> /lore);
    // the root itself stays '/'.
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    const base = `https://avotu-book.vercel.app${pathname}`;
    const ruUrl = base;
    const enUrl = `${base}?lang=en`;
    const canonicalUrl = lang === 'en' ? enUrl : ruUrl;
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', canonicalUrl);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);
    document.documentElement.lang = lang;
    [['ru', ruUrl], ['en', enUrl], ['x-default', ruUrl]].forEach(([code, href]) => {
      let link = document.querySelector(`link[rel="alternate"][hreflang="${code}"]`);
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'alternate');
        link.setAttribute('hreflang', code);
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    });

    // Chapter structured data only on chapter pages; the static Book
    // JSON-LD in index.html stays site-wide.
    const existingChapterLd = document.getElementById('avotu-chapter-jsonld');
    if (view === 'CHAPTER' && currentContent?.title) {
      const script = existingChapterLd || document.createElement('script');
      script.id = 'avotu-chapter-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Chapter',
        name: currentContent.title,
        url: canonicalUrl,
        inLanguage: lang,
        ...(Number.isInteger(currentContent.index)
          ? { position: currentContent.index + 1 }
          : {}),
        isPartOf: {
          '@type': 'Book',
          name: lang === 'en'
            ? 'AVOTU: Chronicles of a Fading World'
            : 'Avotu: Хроники Увядающего Мира',
          url: 'https://avotu-book.vercel.app/',
          author: { '@type': 'Person', name: 'Mays' },
        },
      });
      if (!existingChapterLd) document.head.appendChild(script);
    } else if (existingChapterLd) {
      existingChapterLd.remove();
    }
  }, [view, currentContent, lang, t, blogSlug, selectedCharacter, selectedCharacterId, characterNotFound]);

  useEffect(() => {
    if (!bookIndex) return;

    if (view === 'CHAPTER' && currentIdx !== null) {
      loadChapter(bookIndex.chapters[currentIdx], currentIdx);
    } else if (view === 'LORE' && currentLoreFile !== null) {
      loadLore(currentLoreFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, bookIndex]);

  const handleSubscribe = () => {
    if (!oneSignalEnabled) {
      console.log('OneSignal: push prompt skipped outside production domain');
      return;
    }

    loadOneSignal().then((OneSignal) => OneSignal.Slidedown.promptPush()).catch((err) => console.error(err));
  };

  function scrollToRoutePosition(scrollY) {
    requestAnimationFrame(() => {
      window.scrollTo(0, Number.isFinite(scrollY) ? scrollY : 0);
    });
  }

  function applyRoute(route, options = {}) {
    if (route.view === 'CHAPTER') {
      const chapter = bookIndex?.chapters?.[route.index];
      if (chapter) {
        loadChapter(chapter, route.index, { ...options, skipHistory: true, scrollY: route.scrollY });
        return;
      }
      // Routes are only applied after the book index loads, so a missing
      // entry here is a chapter that does not exist -- not a network
      // failure (that leaves bookIndex null and never reaches this) and
      // not a failed chapter fetch (that stays in loadChapter). Show it
      // plainly instead of the home page under a dead /chapter/N address.
      route = { ...route, view: 'CHAPTER_NOT_FOUND' };
    }

    if (route.view === 'CHAPTER_NOT_FOUND') {
      stopAudio();
      setSelectedCharacterId(null);
      setCurrentIdx(null);
      setCurrentLoreFile(null);
      setCurrentContent(null);
      setView('CHAPTER_NOT_FOUND');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'LORE' && bookIndex?.lore) {
      loadLore(bookIndex.lore, { ...options, skipHistory: true, scrollY: route.scrollY });
      return;
    }

    if (route.view === 'CHARACTERS') {
      stopAudio();
      setSelectedCharacterId(route.characterId || null);
      setView('CHARACTERS');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'BLOG') {
      stopAudio();
      setBlogSlug(route.slug || null);
      setView('BLOG');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'QUIZ') {
      stopAudio();
      setView('QUIZ');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'GLOSSARY') {
      stopAudio();
      setView('GLOSSARY');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'HOW') {
      stopAudio();
      setView('HOW');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'TIMELINE') {
      stopAudio();
      setView('TIMELINE');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'CONNECTIONS') {
      stopAudio();
      setView('CONNECTIONS');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'PLACES') {
      stopAudio();
      setView('PLACES');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'MAP') {
      stopAudio();
      setView('MAP');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'QUESTIONS') {
      stopAudio();
      setView('QUESTIONS');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'DISCUSSION') {
      stopAudio();
      setView('DISCUSSION');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    if (route.view === 'COMIC') {
      stopAudio();
      setSelectedCharacterId(null);
      setCurrentIdx(null);
      setCurrentLoreFile(null);
      setCurrentContent(null);
      setView('COMIC');
      setLoading(false);
      scrollToRoutePosition(route.scrollY);
      return;
    }

    stopAudio();
    setSelectedCharacterId(null);
    setCurrentIdx(null);
    setCurrentLoreFile(null);
    setCurrentContent(null);
    setView('HOME');
    setLoading(false);
    scrollToRoutePosition(route.scrollY);
  }

  function stopAudio() {
    if (audioRef.current) audioRef.current.pause();
    setIsReading(false);
  }

  function loadChapter(chapter, index, options = {}) {
    if (!chapter || !bookIndex) return;

    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'CHAPTER', index });
    }

    setLoading(true);
    setCurrentIdx(index);
    setActiveWordInfo(null);
    setVisibleParallelParagraphs({});

    const chapterPath = `/content/${lang}/${chapter.file.replace('/content/', '')}`;
    const chapterId = `v5_chapter_${index + 1}`;
    const likedChapters = readLikedChapters();
    setHasLiked(likedChapters.includes(chapterId));

    const promises = [
      fetch(chapterPath).then((res) => {
        stopAudio();
        if (!res.ok) throw new Error(`Failed to load ${chapterPath}`);
        return res.json();
      })
    ];

    if (lang === 'en') {
      const ruPath = `/content/ru/${chapter.file.replace('/content/', '')}`;
      promises.push(
        fetch(ruPath)
          .then((res) => (res.ok ? res.json() : null))
          .catch(() => null)
      );
    } else {
      promises.push(Promise.resolve(null));
    }

    Promise.all(promises)
      .then(([enData, ruData]) => {
        setCurrentContent({ ...enData, index, chapterData: chapter });
        setParallelContent(ruData);
        setView('CHAPTER');
        setLoading(false);
        if (Number.isFinite(options.restoreRatio)) {
          // Ratio, not pixels: survives font-size/theme/phone changes.
          setTimeout(() => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            window.scrollTo(0, Math.max(0, max * options.restoreRatio));
          }, 60);
        } else scrollToRoutePosition(options.scrollY);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }

  function loadLore(file, options = {}) {
    if (!file) return;

    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'LORE' });
    }

    setLoading(true);
    setCurrentLoreFile(file);

    fetch(`/content/${lang}/${file.replace('/content/', '')}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load lore: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setCurrentContent(data);
        setView('LORE');
        setLoading(false);
        scrollToRoutePosition(options.scrollY);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }

  function openHome(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'HOME' });
    }

    stopAudio();
    setSelectedCharacterId(null);
    setCurrentIdx(null);
    setCurrentLoreFile(null);
    setCurrentContent(null);
    setView('HOME');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openCharacters(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'CHARACTERS' });
    }

    stopAudio();
    setSelectedCharacterId(null);
    setView('CHARACTERS');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openComic(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'COMIC' });
    }

    stopAudio();
    setSelectedCharacterId(null);
    setCurrentIdx(null);
    setCurrentLoreFile(null);
    setCurrentContent(null);
    setView('COMIC');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openBlog(slug = null, options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute(slug ? { view: 'BLOG', slug } : { view: 'BLOG' });
    }
    stopAudio();
    setBlogSlug(slug);
    setView('BLOG');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openQuiz(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'QUIZ' });
    }
    stopAudio();
    setView('QUIZ');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openGlossary(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'GLOSSARY' });
    }
    stopAudio();
    setView('GLOSSARY');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openHowToRead(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'HOW' });
    }
    stopAudio();
    setView('HOW');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openTimeline(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'TIMELINE' });
    }
    stopAudio();
    setView('TIMELINE');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openConnections(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'CONNECTIONS' });
    }
    stopAudio();
    setView('CONNECTIONS');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openPlaces(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'PLACES' });
    }
    stopAudio();
    setView('PLACES');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openMap(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'MAP' });
    }
    stopAudio();
    setView('MAP');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openQuestions(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'QUESTIONS' });
    }
    stopAudio();
    setView('QUESTIONS');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openDiscussion(options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'DISCUSSION' });
    }
    stopAudio();
    setView('DISCUSSION');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function openCharacter(characterId, options = {}) {
    if (!options.skipHistory) {
      rememberCurrentScroll();
      writeRoute({ view: 'CHARACTERS', characterId });
    }

    stopAudio();
    setSelectedCharacterId(characterId);
    setView('CHARACTERS');
    setLoading(false);
    scrollToRoutePosition(options.scrollY);
  }

  function returnToReading() {
    if (!readingReturnRoute) return;

    writeRoute(readingReturnRoute);
    applyRoute(readingReturnRoute, { skipHistory: true });
  }

  const toggleSpeech = async () => {
    if (lang !== 'en') return;
    if (isReading) {
      stopAudio();
      return;
    }

    setTtsLoading(true);
    try {
      const audio = new Audio(`/audio/en/chapter-${currentIdx + 1}.mp3`);
      audioRef.current = audio;

      audio.onended = () => {
        setIsReading(false);
        setTtsLoading(false);
      };

      // canplay, not canplaythrough: start streaming instead of waiting
      // until the browser thinks the whole chapter can play through.
      audio.oncanplay = () => {
        setTtsLoading(false);
        setIsReading(true);
        audio.play().catch((err) => console.error('Playback error:', err));
      };

      audio.onerror = () => {
        setTtsLoading(false);
        setIsReading(false);
        alert(t.audioMissing);
      };
    } catch (error) {
      console.error('Audio error:', error);
      setTtsLoading(false);
      setIsReading(false);
    }
  };

  const handleLike = () => {
    if (hasLiked || currentIdx === null) return;

    const chapterKey = `v5_chapter_${currentIdx + 1}`;
    const likedChapters = readLikedChapters();
    if (!likedChapters.includes(chapterKey)) likedChapters.push(chapterKey);

    setHasLiked(true);
    try { localStorage.setItem('avotu_v5_likes', JSON.stringify(likedChapters)); } catch { /* unavailable */ }
  };

  const performTranslation = async (text) => {
    const from = 'en';
    const to = 'ru';
    const cacheKey = `${from}_${to}_${text.toLowerCase().trim()}`;
    if (translationCache[cacheKey]) {
      return translationCache[cacheKey];
    }
    let result = '';
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`;
      const res = await fetchWithTimeout(url);
      if (res.ok) {
        const data = await res.json();
        result = data[0].map(item => item[0]).join('').trim();
      }
    } catch { /* Google gtx 429s without CORS in the browser; fall through */ }
    if (!result) {
      try {
        const res = await fetchWithTimeout(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|ru`);
        if (res.ok) {
          const data = await res.json();
          const t = data?.responseData?.translatedText?.trim();
          if (t && !/QUERY LENGTH LIMIT|INVALID|MYMEMORY WARNING/i.test(t)) result = t;
        }
      } catch { /* fall through to the error string */ }
    }
    if (!result) return 'Ошибка перевода';
    setTranslationCache(prev => {
      const updated = { ...prev, [cacheKey]: result };
      try { localStorage.setItem('avotu_translations_v2', JSON.stringify(updated)); } catch { /* unavailable */ }
      return updated;
    });
    return result;
  };

  // Single words share the learn.html dictionary: same-origin /api/dict
  // (Wiktionary, CDN-cached) gives a sane primary sense plus real
  // alternatives; phrases and unknown words keep the translator above.
  const performWordTranslation = async (text, context = '') => {
    if (/^[A-Za-z][A-Za-z''-]*$/.test(text.trim())) {
      try {
        const res = await fetchWithTimeout(`/api/dict?v=9&word=${encodeURIComponent(text.trim().toLowerCase())}${context ? `&context=${encodeURIComponent(context.slice(0, 300))}` : ''}`, 12000);
        if (res.ok) {
          const d = await res.json().catch(() => null);
          if (d?.text) return { text: d.text, alternatives: d.alternatives || [] };
        }
      } catch { /* fall through to the translator */ }
    }
    return { text: await performTranslation(text), alternatives: [] };
  };

  const handleWordClick = async (e, word, paragraphText, paragraphIndex) => {
    e.stopPropagation();
    
    const sentences = paragraphText.split(/(?<=[.!?])\s+/);
    const sentence = sentences.find(s => s.includes(word)) || word;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = computePopupPos(rect);

    setActiveWordInfo({
      word,
      sentence,
      paragraphIndex,
      pos,
      translation: 'Загрузка...',
      alternatives: [],
      sentenceTranslation: '',
      loading: true,
      showSentenceTranslation: false
    });

    const wordTranslation = await performWordTranslation(word, sentence);
    
    setActiveWordInfo(prev => {
      if (!prev || prev.word !== word || prev.paragraphIndex !== paragraphIndex) return prev;
      return {
        ...prev,
        translation: wordTranslation.text,
        alternatives: wordTranslation.alternatives,
        loading: false
      };
    });
  };

  const handleTranslateSentence = async () => {
    if (!activeWordInfo) return;
    setActiveWordInfo(prev => ({ ...prev, loadingSentence: true, showSentenceTranslation: true }));
    const sentenceTranslation = await performTranslation(activeWordInfo.sentence);
    setActiveWordInfo(prev => {
      if (!prev) return null;
      return {
        ...prev,
        sentenceTranslation,
        loadingSentence: false
      };
    });
  };

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    } else {
      alert('Text-to-speech is not supported in this browser.');
    }
  };

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (activeWordInfo && !e.target.closest('.translation-tooltip') && !e.target.closest('.interactive-word')) {
        setActiveWordInfo(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [activeWordInfo]);

  useEffect(() => {
    if (!activeWordInfo?.pos) return;
    const onScroll = () => {
      if (Math.abs(window.scrollY - activeWordInfo.pos.scrollY) > 48) setActiveWordInfo(null);
    };
    const onResize = () => setActiveWordInfo(null);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [activeWordInfo]);

  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      const selectedText = selection.toString().trim();
      if (selectedText.length > 1 && selectedText.length < 150 && view === 'CHAPTER' && isLearnMode) {
        const anchorNode = selection.anchorNode;
        if (anchorNode && anchorNode.parentElement && anchorNode.parentElement.closest('.interactive-paragraph')) {
          const range = selection.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          const pos = computePopupPos(rect);

          const paragraphElement = anchorNode.parentElement.closest('.interactive-paragraph');
          const paragraphIndex = parseInt(paragraphElement.dataset.index, 10);

          setActiveWordInfo({
            word: selectedText,
            sentence: selectedText,
            paragraphIndex,
            pos,
            translation: 'Загрузка...',
            alternatives: [],
            sentenceTranslation: '',
            loading: true,
            showSentenceTranslation: false,
            isPhrase: true
          });

          performWordTranslation(selectedText, paragraphElement.textContent || '').then(translated => {
            setActiveWordInfo(prev => {
              if (!prev || prev.word !== selectedText) return prev;
              return {
                ...prev,
                translation: translated.text,
                alternatives: translated.alternatives,
                loading: false
              };
            });
          });
        }
      }
    };

    document.addEventListener('mouseup', handleSelection);
    return () => document.removeEventListener('mouseup', handleSelection);
  }, [view, isLearnMode, translationCache]);

  const renderInteractiveParagraph = (paragraph, index) => {
    if (paragraph === '***') {
      return <div key={index} className="scene-break" />;
    }

    const tokens = paragraph.split(LEARN_WORD_SPLIT);
    let wordInParagraph = 0;

    return (
      <div key={index} className="paragraph-container">
        <p 
          className={`interactive-paragraph ${index === 0 ? 'dropcap' : ''}`}
          data-index={index}
        >
          {tokens.map((token, tokenIdx) => {
            const isWord = LEARN_WORD_TEST.test(token);
            if (isWord) {
              const wordIndex = (learnWordLayout.offsets[index] || 0) + wordInParagraph;
              wordInParagraph += 1;
              return (
                <span
                  key={tokenIdx}
                  className="interactive-word"
                  role="button"
                  tabIndex={wordIndex === activeLearnWordIndex ? 0 : -1}
                  data-learn-word-index={wordIndex}
                  aria-label={`Перевести: ${token}`}
                  onFocus={() => setLearnWordIndex(wordIndex)}
                  onClick={(e) => { setLearnWordIndex(wordIndex); handleWordClick(e, token, paragraph, index); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleWordClick(e, token, paragraph, index);
                      return;
                    }
                    const moves = { ArrowLeft: wordIndex - 1, ArrowRight: wordIndex + 1, Home: 0, End: learnWordLayout.total - 1 };
                    if (moves[e.key] === undefined || learnWordLayout.total === 0) return;
                    e.preventDefault();
                    const next = Math.min(Math.max(moves[e.key], 0), learnWordLayout.total - 1);
                    setLearnWordIndex(next);
                    // tabIndex={-1} words are still programmatically
                    // focusable, so focus can move before the re-render
                    // makes the target the Tab stop.
                    (e.currentTarget.closest('article') || document)
                      .querySelector(`[data-learn-word-index="${next}"]`)
                      ?.focus();
                  }}
                >
                  {token}
                </span>
              );
            } else {
              return token;
            }
          })}
        </p>

        {visibleParallelParagraphs[index] && parallelContent && parallelContent.paragraphs[index] && (
          <div className="parallel-translation-container">
            <span className="parallel-label">Перевод:</span>
            <p className="parallel-paragraph">
              {parallelContent.paragraphs[index]}
            </p>
          </div>
        )}
      </div>
    );
  };

  function renderCharacterLinkedText(text) {
    if (!characterRegex) return text;

    const parts = [];
    let lastIndex = 0;
    let match;
    characterRegex.lastIndex = 0;

    while ((match = characterRegex.exec(text)) !== null) {
      const prefix = match[1] || '';
      const alias = match[2];
      const aliasStart = match.index + prefix.length;
      const aliasEnd = aliasStart + alias.length;
      const characterId = aliasLookup.get(normaliseAlias(alias, lang));

      if (aliasStart > lastIndex) {
        parts.push(text.slice(lastIndex, aliasStart));
      }

      if (characterId) {
        parts.push(
          <button
            key={`${aliasStart}-${alias}`}
            type="button"
            className="character-link"
            onClick={() => openCharacter(characterId)}
          >
            {alias}
          </button>
        );
      } else {
        parts.push(alias);
      }

      lastIndex = aliasEnd;
    }

    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return parts;
  }

  if (loading || !bookIndex) {
    return (
      <div className="app-container loading-screen">
        <h2>{t.loading}</h2>
      </div>
    );
  }

  // New reference sections carry their own page H1; there the book name
  // in the header is plain brand text, not a second H1.
  const SiteTitle = ['GLOSSARY', 'HOW', 'TIMELINE', 'CONNECTIONS', 'PLACES', 'MAP', 'DISCUSSION'].includes(view) ? 'p' : 'h1';

  return (
    <div className="app-container">
      <a className="skip-link" href="#main-content">{lang === 'ru' ? 'К содержимому' : 'Skip to content'}</a>
      <header className="header">
        <div className="top-bar">
          <div className="lang-switcher">
            <button className={lang === 'ru' ? 'active' : ''} aria-pressed={lang === 'ru'} aria-label="Русский" onClick={() => changeLang('ru')}>
              RU
            </button>
            <span className="divider">|</span>
            <button className={lang === 'en' ? 'active' : ''} aria-pressed={lang === 'en'} aria-label="English" onClick={() => changeLang('en')}>
              EN
            </button>
          </div>
        </div>

        <div className="hero-content">
          <SiteTitle className="site-title" onClick={() => openHome()} role="button" tabIndex={0} aria-label={t.home} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openHome(); } }}>{bookIndex.title}</SiteTitle>
          <p className="subtitle">
            {t.author}: {bookIndex.author}
          </p>
        </div>

        <nav className="main-nav" aria-label={lang === 'ru' ? 'Читать и обсуждать' : 'Read and discuss'}>
          <button
            className="nav-link nav-start"
            onClick={() => {
              if (hasReadingProgress(readingProgress, bookIndex.chapters)) {
                const { idx, restoreRatio } = continueTarget(readingProgress, bookIndex.chapters);
                loadChapter(bookIndex.chapters[idx], idx, { restoreRatio });
              } else {
                loadChapter(bookIndex.chapters[0], 0);
              }
            }}
          >
            {hasReadingProgress(readingProgress, bookIndex.chapters) ? t.continueNav : t.startNav}
          </button>
          <button className={`nav-link ${view === 'HOME' ? 'active' : ''}`} aria-current={view === 'HOME' ? 'page' : undefined} onClick={() => openHome()}>
            {t.chapters}
          </button>
          <button className={`nav-link ${view === 'CHARACTERS' ? 'active' : ''}`} aria-current={view === 'CHARACTERS' ? 'page' : undefined} onClick={openCharacters}>
            {t.characters}
          </button>
          <button className={`nav-link ${view === 'LORE' ? 'active' : ''}`} aria-current={view === 'LORE' ? 'page' : undefined} onClick={() => loadLore(bookIndex.lore)}>
            {t.lore}
          </button>
          <button className={`nav-link ${view === 'MAP' ? 'active' : ''}`} aria-current={view === 'MAP' ? 'page' : undefined} onClick={() => openMap()}>
            {t.map}
          </button>
          <button className={`nav-link ${view === 'DISCUSSION' ? 'active' : ''}`} aria-current={view === 'DISCUSSION' ? 'page' : undefined} onClick={() => openDiscussion()}>
            {t.discussion}
          </button>
          <button className={`nav-link ${view === 'QUESTIONS' ? 'active' : ''}`} aria-current={view === 'QUESTIONS' ? 'page' : undefined} onClick={() => openQuestions()}>
            {t.questions}
          </button>
          <a className="nav-link" href="/learn.html">Avotu Learn</a>
        </nav>

        <nav className="main-nav main-nav-more" aria-label={t.moreSections}>
          <button className={`nav-link ${view === 'HOW' ? 'active' : ''}`} aria-current={view === 'HOW' ? 'page' : undefined} onClick={() => openHowToRead()}>
            {t.howToRead}
          </button>
          <button className={`nav-link ${view === 'BLOG' ? 'active' : ''}`} aria-current={view === 'BLOG' ? 'page' : undefined} onClick={() => openBlog()}>
            {t.blog}
          </button>
          <button className={`nav-link ${view === 'QUIZ' ? 'active' : ''}`} aria-current={view === 'QUIZ' ? 'page' : undefined} onClick={() => openQuiz()}>
            {t.quiz}
          </button>
          <button className={`nav-link ${view === 'GLOSSARY' ? 'active' : ''}`} aria-current={view === 'GLOSSARY' ? 'page' : undefined} onClick={() => openGlossary()}>
            {t.glossary}
          </button>
          <button className={`nav-link ${view === 'TIMELINE' ? 'active' : ''}`} aria-current={view === 'TIMELINE' ? 'page' : undefined} onClick={() => openTimeline()}>
            {t.timeline}
          </button>
          <button className={`nav-link ${view === 'CONNECTIONS' ? 'active' : ''}`} aria-current={view === 'CONNECTIONS' ? 'page' : undefined} onClick={() => openConnections()}>
            {t.connections}
          </button>
          <button className={`nav-link ${view === 'PLACES' ? 'active' : ''}`} aria-current={view === 'PLACES' ? 'page' : undefined} onClick={() => openPlaces()}>
            {t.places}
          </button>
          {comicIssue?.pages?.length > 0 && (
            <button className={`nav-link ${view === 'COMIC' ? 'active' : ''}`} aria-current={view === 'COMIC' ? 'page' : undefined} onClick={openComic}>
              {t.comic}
            </button>
          )}
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} className={`content-wrapper ${view === 'CHARACTERS' ? 'characters-wide' : ''} ${view === 'LORE' ? 'lore-wide' : ''} ${view === 'COMIC' ? 'comic-wide' : ''} ${view === 'MAP' ? 'map-wide' : ''}`}>
        {view === 'HOME' && (
          <div className="book-content">
            <h2 className="chapter-title">{t.toc}</h2>
            <p className="home-description">{bookIndex.description}</p>
            <BookFacts lang={lang} chapterCount={bookIndex.chapters.length} />
            {!hasReadingProgress(readingProgress, bookIndex.chapters) && (
              <section className="start-reading">
                <button type="button" className="nav-btn accent start-reading-btn" onClick={() => loadChapter(bookIndex.chapters[0], 0)}>
                  {t.startReading} →
                </button>
                <p className="start-reading-note">{lang === 'ru' ? `${bookIndex.chapters.length} глав · бесплатно · без регистрации` : `${bookIndex.chapters.length} chapters · free · no account needed`}</p>
              </section>
            )}
            {hasReadingProgress(readingProgress, bookIndex.chapters) && (() => {
              const { idx, restoreRatio } = continueTarget(readingProgress, bookIndex.chapters);
              const readCount = readingProgress.read.filter((n) => n < bookIndex.chapters.length).length;
              return (
                <section className="quiz-promo continue-reading">
                  <div className="quiz-promo-copy">
                    <h3>{lang === 'ru' ? 'Продолжить чтение' : 'Continue reading'}</h3>
                    <p>{bookIndex.chapters[idx].title}{readCount > 0 ? (lang === 'ru' ? ` · дочитано глав: ${readCount} из ${bookIndex.chapters.length}` : ` · ${readCount} of ${bookIndex.chapters.length} chapters finished`) : ''}</p>
                    <div className="reading-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={bookIndex.chapters.length} aria-valuenow={readCount} aria-label={lang === 'ru' ? 'Прогресс по книге' : 'Book progress'}>
                      <span style={{ width: `${(readCount / bookIndex.chapters.length) * 100}%` }} />
                    </div>
                  </div>
                  <button type="button" className="nav-btn accent quiz-promo-btn" onClick={() => loadChapter(bookIndex.chapters[idx], idx, { restoreRatio })}>
                    {lang === 'ru' ? 'Продолжить' : 'Continue'} →
                  </button>
                </section>
              );
            })()}
            <LearnPromo t={t} onHow={() => openBlog('learn-english-with-avotu')} />
            <QuizPromo t={t} onOpen={() => openQuiz()} />
            <div className="chapter-list">
              {bookIndex.chapters.map((chapter, idx) => (
                <button key={chapter.id} onClick={() => loadChapter(chapter, idx)}>
                  <span className="chapter-list-title">{chapter.title}</span>
                  {readingProgress?.read.includes(idx) && <span className="chapter-read-mark" aria-label={lang === 'ru' ? 'дочитано' : 'finished'}>✓</span>}
                </button>
              ))}
            </div>

            <section className="seo-section">
              <h3 className="seo-title">{t.seoTitle}</h3>
              <p className="seo-text">{t.seoText}</p>
            </section>
          </div>
        )}

        {view === 'CHAPTER_NOT_FOUND' && (
          <section className="book-content">
            <h2 className="chapter-title">{t.chapterNotFoundTitle}</h2>
            <p className="home-description">{t.chapterNotFoundText}</p>
            <div className="nav-buttons">
              <button onClick={() => openHome()} className="nav-btn">← {t.toc}</button>
            </div>
          </section>
        )}

        {view === 'COMIC' && (
          <section className="comic-reader">
            <div className="comic-heading">
              <h2 className="chapter-title">{comicIssue?.title || t.comic}</h2>
              <p>{comicIssue?.pages?.length > 0 ? t.comicIntro : t.comicSoon}</p>
            </div>

            <div className="comic-pages">
              {(comicIssue?.pages || []).map((page, index) => (
                <figure key={page.id || page.image} className="comic-page">
                  <img
                    src={page.image}
                    alt={page.title || `${t.comic} ${index + 1}`}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                </figure>
              ))}
            </div>

            <div className="nav-buttons">
              <button onClick={() => openHome()} className="nav-btn">← {t.toc}</button>
            </div>
          </section>
        )}

        {view === 'CHAPTER' && currentContent && (
          <article className={`book-content chapter-reading${readingTheme === 'sepia' ? ' reading-sepia' : ''}`} style={{ '--reading-scale': readingScale }}>
            <div className="chapter-header">
              <h2 className="chapter-title">{currentContent.title}</h2>
              <div className="chapter-actions">
                <div className="reading-size" role="group" aria-label={lang === 'ru' ? 'Размер шрифта' : 'Text size'}>
                  <button type="button" className="reading-size-btn" onClick={() => changeReadingScale(-1)} disabled={readingScale <= 0.9} aria-label={lang === 'ru' ? 'Уменьшить шрифт' : 'Decrease text size'}>A−</button>
                  <button type="button" className="reading-size-btn" onClick={() => changeReadingScale(1)} disabled={readingScale >= 1.25} aria-label={lang === 'ru' ? 'Увеличить шрифт' : 'Increase text size'}>A+</button>
                </div>
                <button type="button" className="reading-size-btn" onClick={toggleReadingTheme} aria-pressed={readingTheme === 'sepia'} aria-label={readingTheme === 'sepia' ? (lang === 'ru' ? 'Тёмная тема чтения' : 'Dark reading theme') : (lang === 'ru' ? 'Сепия, светлая тема чтения' : 'Sepia reading theme')} title={lang === 'ru' ? 'Тема чтения' : 'Reading theme'}>◐</button>
                {lang === 'en' && (
                <button
                  className={`tts-btn ${isReading ? 'reading' : ''} ${ttsLoading ? 'loading' : ''}`}
                  onClick={toggleSpeech}
                  disabled={ttsLoading || currentIdx >= LAST_AUDIO_CHAPTER}
                  type="button"
                  aria-label={currentIdx >= LAST_AUDIO_CHAPTER ? t.audioMissing : ttsLoading ? t.generating : isReading ? t.stop : t.listen}
                >
                  <span className="tts-icon">{ttsLoading ? '...' : isReading ? '■' : '♪'}</span>
                  <span className="tts-tooltip">{currentIdx >= LAST_AUDIO_CHAPTER ? t.audioMissing : ttsLoading ? t.generating : isReading ? t.stop : t.listen}</span>
                </button>
                )}

                {lang === 'en' && (
                  <button
                    className={`learn-toggle-btn ${isLearnMode ? 'active' : ''}`}
                    onClick={() => {
                      setIsLearnMode(!isLearnMode);
                      setActiveWordInfo(null);
                    }}
                    type="button"
                    aria-pressed={isLearnMode}
                    aria-label={isLearnMode ? t.learnModeOn : t.learnModeOff}
                  >
                    <span className="learn-icon" aria-hidden="true">🎓</span>
                    <span className="learn-tooltip">{isLearnMode ? t.learnModeOn : t.learnModeOff}</span>
                  </button>
                )}

                {lang === 'en' && currentIdx !== null && (
                  <a
                    className="learn-toggle-btn"
                    href={`/learn.html#chapter-${currentIdx + 1}`}
                    title={lang === 'ru' ? 'Avotu Learn: учить эту главу с переводом по словам' : 'Avotu Learn: study this chapter with word-by-word translation'}
                    aria-label={lang === 'ru' ? 'Avotu Learn: учить эту главу с переводом по словам' : 'Avotu Learn: study this chapter with word-by-word translation'}
                  >
                    <span className="learn-icon" aria-hidden="true">📚</span>
                    <span className="learn-tooltip">{lang === 'ru' ? 'Avotu Learn — эта глава' : 'Avotu Learn — this chapter'}</span>
                  </a>
                )}
              </div>
            </div>

            {lang === 'en' && isLearnMode && (
              <p className="learn-instructions-banner">
                {t.learnInstructions}
              </p>
            )}

            {currentContent.paragraphs.map((paragraph, index) => {
              if (paragraph === '***') {
                return <div key={index} className="scene-break" />;
              }

              if (lang === 'en' && isLearnMode) {
                return renderInteractiveParagraph(paragraph, index);
              }

              return (
                <p key={index} className={index === 0 ? 'dropcap' : ''}>
                  {renderCharacterLinkedText(paragraph)}
                </p>
              );
            })}

            <div className="chapter-stats-footer">
              <button className={`like-btn ${hasLiked ? 'active' : ''}`} onClick={handleLike} disabled={hasLiked} aria-pressed={hasLiked}>
                <span className="stat-icon">{hasLiked ? '♥' : '♡'}</span>
                <span className="stat-label">{hasLiked ? (lang === 'ru' ? 'Спасибо!' : 'Thank you!') : (lang === 'ru' ? 'Понравилась глава?' : 'Liked this chapter?')}</span>
              </button>
              <a href="https://t.me/+DvrrPepDmjphMDli" target="_blank" rel="noopener noreferrer" className="like-btn">
                <span className="stat-label">Telegram</span>
              </a>
              <a href="https://www.tiktok.com/@maysauthor" target="_blank" rel="noopener noreferrer" className="like-btn">
                <span className="stat-label">TikTok</span>
              </a>
              <a href="https://author.today/work/699028" target="_blank" rel="noopener noreferrer" className="like-btn">
                <span className="stat-label">Author.Today</span>
              </a>
            </div>

            {currentIdx !== null && (
              <Suspense fallback={null}>
                <ChapterComments chapter={currentIdx + 1} lang={lang} />
              </Suspense>
            )}

            <div className="nav-buttons">
              {currentContent.index !== undefined && currentContent.index > 0 && (
                <button onClick={() => loadChapter(bookIndex.chapters[currentContent.index - 1], currentContent.index - 1)} className="nav-btn">
                  ← {t.prev}
                </button>
              )}
              <button onClick={() => openHome()} className="nav-btn">
                {t.toToc}
              </button>
              {currentContent.index !== undefined && currentContent.index < bookIndex.chapters.length - 1 && (
                <button onClick={() => loadChapter(bookIndex.chapters[currentContent.index + 1], currentContent.index + 1)} className="nav-btn accent">
                  {t.next} →
                </button>
              )}
            </div>
            {lang === 'en' && currentIdx !== null && (
              <LearnPromo t={t} href={`/learn.html#chapter-${currentIdx + 1}`} onHow={() => openBlog('learn-english-with-avotu')} />
            )}
            <QuizPromo t={t} onOpen={() => openQuiz()} />
          </article>
        )}

        {view === 'LORE' && currentContent && (
          <article className="book-content lore-content">
            {currentContent.kicker && <p className="lore-kicker">{currentContent.kicker}</p>}
            <h2 className="chapter-title">{currentContent.title}</h2>
            {currentContent.intro && <p className="lore-intro">{renderCharacterLinkedText(currentContent.intro)}</p>}

            {Array.isArray(currentContent.facts) && currentContent.facts.length > 0 && (
              <div className="lore-facts" aria-label={currentContent.factsLabel || currentContent.title}>
                {currentContent.facts.map((fact, index) => (
                  <div key={`${fact.label}-${index}`} className="lore-fact">
                    <span className="lore-fact-label">{fact.label}</span>
                    <span className="lore-fact-value">{renderCharacterLinkedText(fact.value)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="lore-grid">
              {currentContent.sections.map((section, index) => (
                <section key={`${section.name}-${index}`} className="lore-section">
                  {section.tag && <span className="lore-section-tag">{section.tag}</span>}
                  <h3>{section.name}</h3>
                  <p>{renderCharacterLinkedText(section.content)}</p>
                </section>
              ))}
            </div>

            {currentContent.canonNote && <p className="lore-canon-note">{renderCharacterLinkedText(currentContent.canonNote)}</p>}

            <div className="nav-buttons">
              <button onClick={() => openHome()} className="nav-btn">← {t.toc}</button>
              <button onClick={openCharacters} className="nav-btn accent">{t.characters}</button>
            </div>
          </article>
        )}

{view === 'BLOG' && !blogSlug && (
          <section className="book-content">
            <h2 className="chapter-title">{t.blog}</h2>
            <p className="home-description">{t.blogIntro}</p>
            <div className="chapter-list">
              {BLOG_POSTS.map((post) => (
                <button key={post.slug} onClick={() => openBlog(post.slug)}>
                  {post[lang].title}
                </button>
              ))}
            </div>
            <QuizPromo t={t} onOpen={() => openQuiz()} />
          </section>
        )}

        {view === 'BLOG' && blogSlug && (() => {
          const post = BLOG_POSTS.find((item) => item.slug === blogSlug);
          if (!post) {
            return (
              <section className="book-content">
                <h2 className="chapter-title">{t.postNotFoundTitle}</h2>
                <p className="home-description">{t.postNotFoundText}</p>
                <div className="nav-buttons">
                  <button onClick={() => openBlog()} className="nav-btn">{t.backToBlog}</button>
                </div>
              </section>
            );
          }
          return (
            <article className="book-content">
              <h2 className="chapter-title">{post[lang].title}</h2>
              <p className="home-description">{post.date} · Mays</p>
              {post[lang].paragraphs.map((paragraph, index) => (
                <p key={index} className={index === 0 ? 'dropcap' : ''}>{paragraph}</p>
              ))}
              <div className="nav-buttons">
                <button onClick={() => openBlog()} className="nav-btn">{t.backToBlog}</button>
                <button onClick={() => openHome()} className="nav-btn accent">{t.toc}</button>
              </div>
              <QuizPromo t={t} onOpen={() => openQuiz()} />
            </article>
          );
        })()}

        {view === 'QUIZ' && (
          <Suspense fallback={null}>
            <Quiz lang={lang} onReadBook={() => openHome()} />
          </Suspense>
        )}

        {view === 'GLOSSARY' && (
          <Suspense fallback={null}>
            <Glossary lang={lang} onHome={() => openHome()} onLore={() => loadLore(bookIndex.lore)} />
          </Suspense>
        )}

        {view === 'HOW' && (
          <Suspense fallback={null}>
            <HowToRead lang={lang} onHome={() => openHome()} onStart={() => loadChapter(bookIndex.chapters[0], 0)} />
          </Suspense>
        )}

        {view === 'TIMELINE' && (
          <Suspense fallback={null}>
            <Timeline lang={lang} onHome={() => openHome()} onLore={() => loadLore(bookIndex.lore)} />
          </Suspense>
        )}

        {view === 'CONNECTIONS' && (
          <Suspense fallback={null}>
            <Connections lang={lang} onHome={() => openHome()} onCharacters={openCharacters} onCharacter={(id) => openCharacter(id)} />
          </Suspense>
        )}

        {view === 'PLACES' && (
          <Suspense fallback={null}>
            <Places lang={lang} onHome={() => openHome()} onLore={() => loadLore(bookIndex.lore)} />
          </Suspense>
        )}

        {view === 'MAP' && (
          <Suspense fallback={null}>
            <WorldMap lang={lang} onHome={() => openHome()} onLore={() => loadLore(bookIndex.lore)} />
          </Suspense>
        )}

        {view === 'QUESTIONS' && (
          <Suspense fallback={null}>
            <LoreQuestions lang={lang} onHome={() => openHome()} onLore={() => loadLore(bookIndex.lore)} />
          </Suspense>
        )}

        {view === 'DISCUSSION' && (
          <Suspense fallback={null}>
            <BookDiscussion lang={lang} onHome={() => openHome()} onQuestions={() => openQuestions()} />
          </Suspense>
        )}

        {view === 'CHARACTERS' && characterNotFound && (
          <section className="book-content">
            <h2 className="chapter-title">{t.characterNotFoundTitle}</h2>
            <p className="home-description">{t.characterNotFoundText}</p>
            <div className="nav-buttons">
              <button onClick={() => openCharacters()} className="nav-btn">{t.backToCharacters}</button>
            </div>
          </section>
        )}

        {view === 'CHARACTERS' && !characterNotFound && (
          <section className="characters-content">
            {readingReturnRoute && (
              <div className="character-toolbar">
                <button type="button" className="return-reading-btn" onClick={returnToReading}>
                  ← {t.backToReading}
                </button>
              </div>
            )}

            <div className="characters-heading">
              <h2 className="chapter-title">{t.characters}</h2>
              <p>{t.characterIntro}</p>
            </div>

            {selectedCharacter && (
              <article className="character-feature" id={`character-${selectedCharacter.id}`}>
                <img src={selectedCharacter.image} alt={selectedCharacter.name} decoding="async" />
                <div className="character-feature-details">
                  <p className="character-role">{selectedCharacter.role}</p>
                  <h3>{selectedCharacter.name}</h3>
                  <p>{selectedCharacter.description}</p>
                </div>
              </article>
            )}

            <h3 className="character-index-title">{t.characterIndex}</h3>
            <div className="character-grid">
              {characters.map((character) => (
                <button
                  key={character.id}
                  className={`character-card ${selectedCharacterId === character.id ? 'active' : ''}`}
                  onClick={() => openCharacter(character.id)}
                  type="button"
                >
                  <img src={character.avatar || character.image} alt={character.name} loading="lazy" decoding="async" />
                  <span className="character-card-body">
                    <span className="character-card-name">{character.name}</span>
                    <span className="character-card-role">{character.role}</span>
                    <span className="character-card-description">{character.shortDescription}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <p className="footer-ownership">{t.ownership}</p>
        <div className="footer-actions">
          <button onClick={handleSubscribe} className="social-btn push" type="button">
            <span>+ {t.subscribe}</span>
          </button>
        </div>
        <div className="footer-actions">
          <a href="https://t.me/+DvrrPepDmjphMDli" target="_blank" rel="noopener noreferrer" className="social-btn telegram">
            <span>{t.telegram}</span>
          </a>
          <a href="https://www.instagram.com/mays_csq?igsh=Zmh6aGo3cG42OHk4" target="_blank" rel="noopener noreferrer" className="social-btn instagram">
            <span>Instagram</span>
          </a>
          <a href="https://www.tiktok.com/@maysauthor" target="_blank" rel="noopener noreferrer" className="social-btn tiktok">
            <span>TikTok</span>
          </a>
          <a href="https://www.youtube.com/@MaysAuthor" target="_blank" rel="noopener noreferrer" className="social-btn youtube">
            <span>YouTube</span>
          </a>
          <a href="https://www.pinterest.com/maysauthor/" target="_blank" rel="noopener noreferrer" className="social-btn pinterest">
            <span>Pinterest</span>
          </a>
          <a href="https://www.wattpad.com/story/421143978-avotu-chronicles-of-a-fading-world" target="_blank" rel="noopener noreferrer" className="social-btn wattpad">
            <span>Wattpad</span>
          </a>
          <a href="https://author.today/work/699028" target="_blank" rel="noopener noreferrer" className="social-btn author-today">
            <span>Author.Today</span>
          </a>
          <a href="https://www.royalroad.com/fiction/210011/avotu-chronicles-of-a-fading-world" target="_blank" rel="noopener noreferrer" className="social-btn royal-road">
            <span>Royal Road</span>
          </a>
          <a href="https://www.inkitt.com/stories/1972554" target="_blank" rel="noopener noreferrer" className="social-btn inkitt">
            <span>Inkitt</span>
          </a>
          <button onClick={() => openBlog()} className="social-btn" type="button">
            <span>{t.blog}</span>
          </button>
          <button onClick={() => openQuiz()} className="social-btn" type="button">
            <span>{t.quiz}</span>
          </button>
        </div>
      </footer>

      {activeWordInfo?.pos && createPortal(
        <div
          className="translation-tooltip"
          style={{
            position: 'fixed',
            left: `${activeWordInfo.pos.left}px`,
            width: `${activeWordInfo.pos.width}px`,
            maxWidth: 'calc(100vw - 24px)',
            maxHeight: `${activeWordInfo.pos.maxHeight}px`,
            top: activeWordInfo.pos.above ? undefined : `${Math.max(activeWordInfo.pos.oy + activeWordInfo.pos.margin, activeWordInfo.pos.top)}px`,
            bottom: activeWordInfo.pos.above ? `${Math.max(activeWordInfo.pos.margin, window.innerHeight - activeWordInfo.pos.top)}px` : undefined,
            zIndex: 1000
          }}
          role="dialog"
          aria-label="Перевод слова"
        >
          <div className="tooltip-content">
            <div className="tooltip-header">
              <span className="original-word">{activeWordInfo.word}</span>
              <div className="tooltip-header-actions">
                <button className="tooltip-speech-btn" onClick={() => speakText(activeWordInfo.word)} title="Listen" aria-label={`Произнести: ${activeWordInfo.word}`}>
                  🔊
                </button>
                <button className="tooltip-close-btn" onClick={() => setActiveWordInfo(null)} aria-label="Закрыть перевод">
                  {/* SVG cross, not the U+2715 text glyph: that glyph can render
                      as a narrow rectangle when the UI font lacks it. */}
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" focusable="false">
                    <path d="M2 2 L12 12 M12 2 L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div className="translation-result">
              {activeWordInfo.loading ? (
                <span className="tooltip-loading">Загрузка перевода...</span>
              ) : (
                <>
                  <span className="translated-text">{activeWordInfo.translation}</span>
                  {activeWordInfo.alternatives?.length > 0 && (
                    <span className="translation-alternatives">{activeWordInfo.alternatives.join(' · ')}</span>
                  )}
                </>
              )}
            </div>

            <div className="tooltip-actions">
              {!activeWordInfo.isPhrase && (
                <button className="tooltip-action-btn" onClick={handleTranslateSentence}>
                  Предложение целиком
                </button>
              )}
              {parallelContent && parallelContent.paragraphs && parallelContent.paragraphs[activeWordInfo.paragraphIndex] && (
                <button
                  className="tooltip-action-btn"
                  aria-expanded={!!visibleParallelParagraphs[activeWordInfo.paragraphIndex]} 
                  onClick={() => {
                    setVisibleParallelParagraphs(prev => ({
                      ...prev,
                      [activeWordInfo.paragraphIndex]: !prev[activeWordInfo.paragraphIndex]
                    }));
                  }}
                >
                  {visibleParallelParagraphs[activeWordInfo.paragraphIndex] ? 'Скрыть RU абзац' : 'Показать RU абзац'}
                </button>
              )}
            </div>

            {activeWordInfo.showSentenceTranslation && (
              <div className="sentence-translation-box">
                <p className="sentence-en">{activeWordInfo.sentence}</p>
                <p className="sentence-ru">
                  {activeWordInfo.loadingSentence ? 'Загрузка...' : activeWordInfo.sentenceTranslation}
                </p>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

export default App;
