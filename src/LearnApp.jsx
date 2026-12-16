import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { wiktionarySenses, dictionaryResult, formOfLemma, russianWordResult } from './dictSenses.js';

const TRANSLATE_CACHE_KEY = 'avotu_learn_translations_v10';
const VOCAB_KEY = 'avotu_learn_vocab_v2';
const PROGRESS_KEY = 'avotu_learn_progress_v2';

// Leitner intervals in days for boxes 0..5
const BOX_INTERVALS_DAYS = [0, 1, 2, 4, 7, 15];
const DAY_MS = 24 * 60 * 60 * 1000;

function loadCache() {
  try {
    const v = JSON.parse(localStorage.getItem(TRANSLATE_CACHE_KEY) || '{}');
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([, e]) =>
      e && typeof e === 'object' && !Array.isArray(e) && typeof e.text === 'string'));
  } catch { return {}; }
}
function saveCache(c) {
  try { localStorage.setItem(TRANSLATE_CACHE_KEY, JSON.stringify(c)); } catch { /* storage unavailable */ }
}
function normalizeVocabEntry(v) {
  return {
    word: v.word,
    translation: v.translation,
    sentence: v.sentence || '',
    addedAt: v.addedAt || Date.now(),
    box: typeof v.box === 'number' ? v.box : 0,
    due: typeof v.due === 'number' ? v.due : 0,
  };
}
function loadVocab() {
  try {
    const raw = JSON.parse(localStorage.getItem(VOCAB_KEY) || '[]');
    // Drop only malformed entries: one null/foreign item must not make
    // the catch below discard the reader's whole saved vocabulary.
    return Array.isArray(raw)
      ? raw.filter(v => v && typeof v === 'object' && typeof v.word === 'string' && v.word && typeof v.translation === 'string').map(normalizeVocabEntry)
      : [];
  } catch { return []; }
}
function saveVocab(v) {
  try { localStorage.setItem(VOCAB_KEY, JSON.stringify(v)); } catch { /* storage unavailable */ }
}
function normalizeProgress(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    if (v === true) out[k] = { read: true, pct: 100 };
    else if (typeof v === 'number') out[k] = { read: v >= 80, pct: v };
    else if (v && typeof v === 'object') out[k] = { read: !!v.read, pct: v.pct || 0 };
  }
  return out;
}
function loadProgress() {
  try { return normalizeProgress(JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}')); } catch { return {}; }
}
function saveProgress(p) {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)); } catch { /* storage unavailable */ }
}

// Returning to the chapter index must drop the #chapter-N deep link:
// otherwise the address bar (and a copied or reloaded URL) still points
// at the chapter the reader just left. Path and query are preserved.
function urlWithoutHash(loc) {
  return `${loc.pathname}${loc.search}`;
}

// Before the book index loads the chapter total is unknown, not zero:
// saved progress next to a 0 total briefly read as e.g. "1 / 0".
function chapterStat(readCount, totalChapters) {
  return totalChapters > 0
    ? { read: readCount, total: totalChapters }
    : { read: '…', total: '…' };
}

// Russian declension for a saved-word count: 1 слово, 2-4 слова,
// 5-20 слов, 21 слово, 111 слов, 121 слово.
function wordCountLabel(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'слово';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'слова';
  return 'слов';
}

// Desktop scrolls the reader pane; at <=900px the pane grows with the chapter
// and the window scrolls instead, so progress must follow whichever moves.
function readerScrollState(pane) {
  if (!pane) return { pos: 0, pct: 0 };
  const paneRange = pane.scrollHeight - pane.clientHeight;
  if (paneRange > 4) {
    return { pos: pane.scrollTop, pct: Math.round(Math.min(100, Math.max(0, pane.scrollTop / paneRange * 100))) };
  }
  const range = pane.offsetHeight - window.innerHeight;
  const scrolled = -pane.getBoundingClientRect().top;
  // A pane no taller than the viewport may just be the loading state;
  // never turn that (or a short chapter) into 100% read.
  return { pos: window.scrollY, pct: range > 4 ? Math.round(Math.min(100, Math.max(0, scrolled / range * 100))) : 0 };
}

// A translator that hangs must not leave the popup on "Переводим..." forever:
// every provider gets a hard timeout, then the fallback takes over.
async function fetchWithTimeout(url, ms = 4000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { signal: ctrl.signal }); }
  finally { clearTimeout(timer); }
}

function isSingleWord(text) {
  return /^[A-Za-z][A-Za-z''-]*$/.test(text.trim());
}

// Unofficial Google gtx answers 429 without CORS headers in the browser
// (verified 2026-12-10), so it silently fell through to MyMemory, which
// has no dictionary alternatives and gave e.g. light = "индикатор".
// Single words therefore come from Wiktionary first: the MediaWiki API is
// keyless and CORS-enabled with origin=*, and its Russian translation
// templates give a sane primary sense plus real alternatives.
function wiktionaryTerms(wikitext) {
  let sec = wikitext || '';
  const en = sec.indexOf('==English==');
  if (en >= 0) sec = sec.slice(en);
  const next = sec.slice(10).search(/\n==[^=]/);
  if (next >= 0) sec = sec.slice(0, next + 10);
  return [...sec.matchAll(/\{\{tt?\+?\|ru\|([^}|]+)/g)]
    .map(m => m[1].replace(/[\u0301[\]]/g, '').trim())
    .filter(Boolean);
}

async function wiktionaryPage(page) {
  const url = `https://en.wiktionary.org/w/api.php?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&format=json&formatversion=2&origin=*`;
  const res = await fetchWithTimeout(url, 6000);
  if (!res.ok) return '';
  const data = await res.json().catch(() => null);
  return data?.parse?.wikitext || '';
}

async function translateWordWiktionary(word, context = '') {
  try {
    async function entry(page) {
      const main = await wiktionaryPage(page);
      if (!main) return null;
      let terms = wiktionaryTerms(main);
      let senses = wiktionarySenses(main);
      // Big entries (light, fire) keep noun translations on a subpage;
      // those senses come first, otherwise light starts with "зажигать".
      if (/see translation subpage/.test(main)) {
        const subPage = await wiktionaryPage(`${page}/translations`);
        const sub = wiktionaryTerms(subPage);
        if (sub.length) terms = [...sub, ...terms];
        senses = [...wiktionarySenses(subPage), ...senses];
      }
      return { main, terms, senses };
    }
    let found = await entry(word);
    if (!found) return null;
    // Plural/inflected forms: follow the form-of lemma exactly once.
    const lemma = formOfLemma(found.main, word, found.senses);
    if (lemma) found = (await entry(lemma)) || found;
    const { terms, senses } = found;
    if (!terms.length) return null;
    const result = dictionaryResult(senses, terms, context, word);
    return result ? { text: result.text, alternatives: result.alternatives, dictionary: true } : null;
  } catch { return null; }
}

async function translateWordApi(word, context = '') {
  try {
    const res = await fetchWithTimeout(`/api/dict?v=10&word=${encodeURIComponent(word)}${context ? `&context=${encodeURIComponent(context.slice(0, 300))}` : ''}`, 12000);
    if (!res.ok) return null;
    const d = await res.json().catch(() => null);
    // Version gate: during a deploy a new client can briefly meet the
    // previous function (2026-12-10 summit recheck ran while the deploy
    // was landing). Reject it and use the context-aware Wiktionary
    // fallback instead of caching a stale primary sense.
    return d?.text && d.version === 'v10' ? { text: d.text, alternatives: d.alternatives || [], dictionary: true } : null;
  } catch { return null; }
}

async function translateRaw(text, context = '') {
  const single = isSingleWord(text);
  const query = single ? text.trim().toLowerCase() : text;
  if (single) {
    // Same-origin proxy first (direct browser Wiktionary proved unreliable:
    // rate limits / slow parse vs timeout, live 2026-12-10), direct second.
    const dict = (await translateWordApi(query, context)) || (await translateWordWiktionary(query, context));
    if (dict) return dict;
  }
  // Phrases, and words Wiktionary has no Russian entry for: Google, then MyMemory.
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ru&hl=ru&dt=t&dt=bd&q=${encodeURIComponent(query)}`;
    const res = await fetchWithTimeout(url);
    if (res.ok) {
      const data = await res.json();
      const result = data?.[0]?.map(i => i[0]).join('').trim();
      if (result) {
        const alternatives = [];
        if (Array.isArray(data?.[1])) {
          for (const entry of data[1]) {
            const terms = Array.isArray(entry?.[1]) ? entry[1] : [];
            for (const term of terms) {
              if (typeof term === 'string' && term.toLowerCase() !== result.toLowerCase()
                  && !alternatives.some(a => a.toLowerCase() === term.toLowerCase())) alternatives.push(term);
            }
          }
        }
        const cleaned = single ? russianWordResult(result, alternatives) : { text: result, alternatives: alternatives.slice(0, 6) };
        if (cleaned) return cleaned; // no Cyrillic at all: try MyMemory
      }
    }
  } catch { /* timeout or network error: fall through to fallback */ }
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|ru`;
    const res = await fetchWithTimeout(url);
    if (res.ok) {
      const data = await res.json();
      const result = data?.responseData?.translatedText?.trim();
      if (result && !/QUERY LENGTH LIMIT|INVALID|MYMEMORY WARNING/i.test(result)) {
        const alternatives = [];
        if (Array.isArray(data?.matches)) {
          for (const m of data.matches) {
            const t = typeof m?.translation === 'string' ? m.translation.trim() : '';
            if (t && t.toLowerCase() !== result.toLowerCase() && !/MYMEMORY WARNING/i.test(t)
                && !alternatives.some(a => a.toLowerCase() === t.toLowerCase())) alternatives.push(t);
          }
        }
        return single ? russianWordResult(result, alternatives) : { text: result, alternatives: alternatives.slice(0, 6) };
      }
    }
  } catch { /* fall through */ }
  return null;
}
async function translate(text, cacheRef, setCache, context = '') {
  // Sense can differ by sentence (summit of a cliff vs a summit meeting),
  // so single words are cached per context, not once for the whole book.
  const key = isSingleWord(text) && context ? `${text.toLowerCase().trim()}|${context.toLowerCase().trim().slice(0, 160)}` : text.toLowerCase().trim();
  const cached = cacheRef.current[key];
  // A single word cached without dictionary alternatives (e.g. the primary
  // provider timed out once and the fallback answered) must not stay that
  // way forever: refetch it instead of serving the empty entry.
  if (cached && (!isSingleWord(text) || cached.alternatives?.length > 0)) return cached;
  const result = await translateRaw(text, context);
  if (result) {
    // Single words are cached only from the dictionary paths: a generic
    // translator answer during an outage must not stick for the book.
    if (!isSingleWord(text) || result.dictionary) {
      cacheRef.current[key] = result;
      saveCache(cacheRef.current);
      setCache({ ...cacheRef.current });
    }
    return result;
  }
  return cached || null; // stale entry beats an error when both providers failed
}

function speak(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

function tokenize(text) {
  return text.split(/(\b[A-Za-zА-Яа-яёЁ'''-]+\b)/);
}

// Interactive word tokens in the reader. Shared by the renderer and the
// roving-tabindex layout below, so the word count can never drift from
// what is actually rendered.
const WORD_TOKEN_TEST = /^[A-Za-z][A-Za-z'''-]*$/;
function countWordTokens(paragraph) {
  if (typeof paragraph !== 'string' || paragraph === '***') return 0;
  return tokenize(paragraph).filter((token) => WORD_TOKEN_TEST.test(token)).length;
}

function getSentence(paragraph, word) {
  const sentences = paragraph.match(/[^.!?"]+[.!?"]+/g) || [paragraph];
  return sentences.find(s => s.toLowerCase().includes(word.toLowerCase())) || paragraph.slice(0, 200);
}

// Position a fixed popup next to an anchor rect, clamped inside the
// *visual* viewport with a margin on every side. The popup is rendered
// in a portal on document.body (no transformed/filtered ancestor can
// shift position:fixed) and has no transform of its own, so left/width
// here are exactly what is on screen -- a word at the left edge
// (Crossing, ch.7, Anar's phone 2026-12-10) can no longer push half
// the popup off-screen.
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
    // top is the popup edge nearest the word; render clamps it again.
    top: Math.round(above ? rect.top - GAP : rect.bottom + GAP),
    above,
    vh, oy, margin: M,
  };
}
export default function LearnApp() {
  const [bookIndex, setBookIndex] = useState(null);
  const [view, setView] = useState('home'); // home | reader | cards
  const [cardsReturn, setCardsReturn] = useState('home');
  const [currentChapterIdx, setCurrentChapterIdx] = useState(null);
  const [enContent, setEnContent] = useState(null);
  const [ruContent, setRuContent] = useState(null);
  const [chapterLoading, setChapterLoading] = useState(false);

  // Translation
  const [, setCache] = useState({});
  const cacheRef = useRef(loadCache());
  const [activeWord, setActiveWord] = useState(null);
  const [popupPos, setPopupPos] = useState(null); // {left, top, width, above} | null
  const [sideTab, setSideTab] = useState('translate'); // translate | vocab

  // Vocab (saved words with Leitner box)
  const [vocab, setVocab] = useState(loadVocab);

  // Progress (per-chapter {read, pct})
  const [progress, setProgress] = useState(loadProgress);

  // Flashcards
  const [flashIdx, setFlashIdx] = useState(0);
  const [flashQueue, setFlashQueue] = useState([]); // word order frozen when a session starts
  const [flashFlipped, setFlashFlipped] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());

  // Parallel paragraph visibility
  const [showParallel, setShowParallel] = useState({});

  // Roving tabindex for reader words: a chapter has on the order of a
  // thousand words, and one Tab stop per word made the controls after the
  // text practically unreachable by keyboard. Exactly one word (this index,
  // clamped to the chapter) is in the Tab sequence; the rest stay
  // clickable/tappable and are reached with Left/Right/Home/End from the
  // focused word. Per-paragraph parallel-text buttons are ordinary controls
  // and keep their own Tab stops.
  const [learnWordIndex, setLearnWordIndex] = useState(0);
  const learnWordLayout = useMemo(() => {
    const paragraphs = Array.isArray(enContent?.paragraphs) ? enContent.paragraphs : [];
    const offsets = [];
    let total = 0;
    for (const paragraph of paragraphs) {
      offsets.push(total);
      total += countWordTokens(paragraph);
    }
    return { offsets, total };
  }, [enContent]);
  const activeLearnWordIndex = learnWordLayout.total > 0
    ? Math.min(Math.max(learnWordIndex, 0), learnWordLayout.total - 1)
    : 0;

  const readerPaneRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const deepLinkDoneRef = useRef(false);
  const popupScrollTopRef = useRef(0);

  const closePopup = useCallback(() => setPopupPos(null), []);

  // Load book index
  useEffect(() => {
    fetch('/content/en/book_index.json')
      .then(r => r.json())
      .then(d => setBookIndex(d))
      .catch(console.error);
  }, []);

  const openChapter = useCallback(async (chapter, idx) => {
    setChapterLoading(true);
    setView('reader');
    setCurrentChapterIdx(idx);
    setActiveWord(null);
    setPopupPos(null);
    setShowParallel({});
    setLearnWordIndex(0);
    setScrollProgress(0);
    try { window.history.replaceState(null, '', `#chapter-${idx + 1}`); } catch { /* hash update is best-effort */ }

    const [en, ru] = await Promise.all([
      fetch(`/content/en/${chapter.file}`).then(r => r.json()).catch(() => null),
      fetch(`/content/ru/${chapter.file}`).then(r => r.json()).catch(() => null),
    ]);
    setEnContent(en);
    setRuContent(ru);
    setChapterLoading(false);
    setTimeout(() => { if (readerPaneRef.current) readerPaneRef.current.scrollTop = 0; window.scrollTo(0, 0); }, 50); // на телефоне скроллится окно, не панель: заголовок главы не должен остаться под шапкой
  }, []);

  const showChapterIndex = useCallback(() => {
    setView('home');
    setPopupPos(null);
    try { window.history.replaceState(null, '', urlWithoutHash(window.location)); } catch { /* hash update is best-effort */ }
  }, []);

  // Deep link: /learn.html#chapter-N opens that chapter (used from the main site).
  useEffect(() => {
    if (!bookIndex || deepLinkDoneRef.current) return;
    deepLinkDoneRef.current = true;
    const m = window.location.hash.match(/chapter-(\d+)/);
    if (m) {
      const idx = parseInt(m[1], 10) - 1;
      if (bookIndex.chapters[idx]) {
        const t = setTimeout(() => openChapter(bookIndex.chapters[idx], idx), 0);
        return () => clearTimeout(t);
      }
    }
    // Anything else in the fragment (#chapter-999, #chapter-0, garbage,
    // a bare #) points at no chapter, so drop it instead of leaving a
    // dead deep link in the address bar to be copied or reloaded. This
    // runs only once the index is known, so a valid hash is never erased
    // while the chapter list is still loading; the parser above is
    // unchanged, so e.g. #chapter-01 still opens chapter 1 and
    // openChapter rewrites it to #chapter-1. Path and query are kept,
    // and replaceState adds no history entry.
    if (window.location.href.includes('#')) {
      try { window.history.replaceState(null, '', urlWithoutHash(window.location)); } catch { /* hash update is best-effort */ }
    }
  }, [bookIndex, openChapter]);

  // Track scroll progress; persist per-chapter percentage; close popup on scroll.
  useEffect(() => {
    const pane = readerPaneRef.current;
    if (!pane) return;
    const onScroll = () => {
      const { pos: scrollTop, pct } = readerScrollState(pane);
      setScrollProgress(pct);
      // A tap on a phone often fires a tiny scroll; closing on any scroll
      // made the popup vanish before it was seen. Close only on real movement.
      if (Math.abs(scrollTop - popupScrollTopRef.current) > 48) {
        setPopupPos(prev => (prev ? null : prev));
      }
      if (currentChapterIdx !== null) {
        setProgress(prev => {
          const cur = prev[currentChapterIdx] || { read: false, pct: 0 };
          const nextPct = Math.max(cur.pct || 0, pct);
          const nextRead = cur.read || pct >= 80;
          if (nextPct === cur.pct && nextRead === cur.read) return prev;
          const updated = { ...prev, [currentChapterIdx]: { read: nextRead, pct: nextPct } };
          saveProgress(updated);
          return updated;
        });
      }
    };
    pane.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      pane.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
    };
  }, [view, chapterLoading, currentChapterIdx]);

  // Escape closes the topmost word layer only: first the floating popup,
  // then, on the next press, the translation in the side panel. The panel
  // is dismissed only while it is actually showing that translation in the
  // reader, so Escape on the vocab tab, in cards or at home keeps the word.
  useEffect(() => {
    if (!popupPos && !(view === 'reader' && sideTab === 'translate' && activeWord)) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (popupPos) { setPopupPos(null); return; }
      // Return focus to the word only when it sits on a control inside the
      // translation card that is about to disappear; focus elsewhere (a tab,
      // another word, a chapter control) is left where the reader put it.
      const focusInCard = document.activeElement?.closest?.('.side-panel .translation-card');
      const pane = readerPaneRef.current;
      const wordEl = focusInCard && pane
        ? pane.querySelector('.iword.highlighted[tabindex="0"]')
          || pane.querySelector('.iword.highlighted')
          || pane.querySelector('[data-learn-word-index][tabindex="0"]')
        : null;
      setActiveWord(null);
      wordEl?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [popupPos, view, sideTab, activeWord]);

  // Handle text selection for phrase translation (multi-word selections only;
  // single words are handled by click so the two handlers never fight).
  useEffect(() => {
    if (view !== 'reader') return;
    const onMouseUp = () => {
      const sel = window.getSelection();
      const text = sel?.toString().trim();
      if (text && text.length > 1 && text.length < 200 && /\s/.test(text)) {
        let rect = null;
        try {
          const range = sel.getRangeAt(0);
          rect = range.getBoundingClientRect();
        } catch { rect = null; }
        const node = sel.anchorNode;
        const paraEl = node?.parentElement?.closest('[data-para-idx]');
        const paraIdx = paraEl ? parseInt(paraEl.dataset.paraIdx) : null;
        setActiveWord({
          word: text,
          isPhrase: true,
          translation: null,
          loading: true,
          error: false,
          paraIdx,
          sentence: text,
          sentenceTranslation: null,
          sentenceLoading: false,
          showSentence: false,
        });
        setSideTab('translate');
        if (rect && rect.width > 0) setPopupPos(computePopupPos(rect));
        translate(text, cacheRef, setCache).then(t => {
          setActiveWord(prev => prev?.word === text ? { ...prev, translation: t?.text || null, alternatives: t?.alternatives || [], loading: false, error: !t } : prev);
        });
      }
    };
    document.addEventListener('mouseup', onMouseUp);
    return () => document.removeEventListener('mouseup', onMouseUp);
  }, [view]);

  const handleWordClick = useCallback((word, paraIdx, paragraph, event) => {
    const sentence = getSentence(paragraph, word);
    const rect = event?.currentTarget?.getBoundingClientRect?.();
    setActiveWord({
      word,
      isPhrase: false,
      translation: null,
      loading: true,
      error: false,
      paraIdx,
      sentence,
      sentenceTranslation: null,
      sentenceLoading: false,
      showSentence: false,
    });
    setSideTab('translate');
    popupScrollTopRef.current = readerScrollState(readerPaneRef.current).pos;
    if (rect) setPopupPos(computePopupPos(rect));
    translate(word, cacheRef, setCache, sentence).then(t => {
      setActiveWord(prev => (prev?.word === word && prev?.paraIdx === paraIdx) ? { ...prev, translation: t?.text || null, alternatives: t?.alternatives || [], loading: false, error: !t } : prev);
    });
  }, []);

  const handleRetryTranslate = useCallback(() => {
    if (!activeWord) return;
    const { word, paraIdx, sentence } = activeWord;
    setActiveWord(prev => prev ? { ...prev, loading: true, error: false } : prev);
    translate(word, cacheRef, setCache, sentence).then(t => {
      setActiveWord(prev => (prev?.word === word && prev?.paraIdx === paraIdx) ? { ...prev, translation: t?.text || null, alternatives: t?.alternatives || [], loading: false, error: !t } : prev);
    });
  }, [activeWord]);

  const handleTranslateSentence = useCallback(async () => {
    if (!activeWord) return;
    setActiveWord(prev => ({ ...prev, showSentence: true, sentenceLoading: true }));
    const t = await translate(activeWord.sentence, cacheRef, setCache);
    setActiveWord(prev => prev ? { ...prev, sentenceTranslation: t?.text || null, sentenceLoading: false } : null);
  }, [activeWord]);

  const upsertVocab = useCallback((entry) => {
    setVocab(prev => {
      const i = prev.findIndex(v => v.word.toLowerCase() === entry.word.toLowerCase());
      let updated;
      if (i >= 0) {
        updated = [...prev];
        updated[i] = { ...updated[i], ...entry };
      } else {
        updated = [entry, ...prev];
      }
      saveVocab(updated);
      return updated;
    });
  }, []);

  const handleSaveWord = useCallback(() => {
    if (!activeWord) return;
    const { word, translation, sentence } = activeWord;
    if (!translation) return;
    upsertVocab(normalizeVocabEntry({ word, translation, sentence: sentence || '', addedAt: Date.now(), box: 0, due: 0 }));
  }, [activeWord, upsertVocab]);

  const handleMarkKnown = useCallback(() => {
    if (!activeWord) return;
    const { word, translation, sentence } = activeWord;
    if (!translation) return;
    upsertVocab(normalizeVocabEntry({
      word, translation, sentence: sentence || '', addedAt: Date.now(),
      box: 5, due: Date.now() + BOX_INTERVALS_DAYS[5] * DAY_MS,
    }));
  }, [activeWord, upsertVocab]);

  const handleDeleteVocab = (word) => {
    setVocab(prev => {
      const updated = prev.filter(v => v.word !== word);
      saveVocab(updated);
      return updated;
    });
  };

  const activeVocabEntry = activeWord
    ? vocab.find(v => v.word.toLowerCase() === activeWord.word.toLowerCase())
    : null;
  const isWordSaved = !!activeVocabEntry;

  const toggleParallel = (idx) => {
    setShowParallel(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Stats
  const totalChapters = bookIndex?.chapters?.length || 0;
  const readCount = Object.values(progress).filter(p => p.read).length;
  const vocabCount = vocab.length;
  const knownCount = vocab.filter(v => v.box >= 4).length;
  const dueCount = vocab.filter(v => (v.due || 0) <= nowTs).length;

  // Flashcard deck: due words first, then lowest box. A session walks the
  // order frozen in flashQueue at openCards: grading moves a word's due date
  // into the future, so re-sorting mid-session would put the card just graded
  // at the end and the advanced index would land on it again, skipping the
  // next due word. Entries are looked up in current vocab, so levels and
  // translations stay fresh; only the order is frozen.
  const deck = [...vocab].sort((a, b) => (a.due || 0) - (b.due || 0) || a.box - b.box);
  const sessionCards = flashQueue
    .map(word => vocab.find(v => v.word === word))
    .filter(Boolean);
  const flashCard = sessionCards[flashIdx];
  const sessionDone = flashQueue.length > 0 && flashIdx >= sessionCards.length;

  const openCards = () => {
    if (vocab.length === 0) return;
    setNowTs(Date.now());
    setCardsReturn(view);
    setFlashQueue(deck.map(v => v.word));
    setFlashIdx(0);
    setFlashFlipped(false);
    setPopupPos(null);
    setView('cards');
  };

  const gradeCard = (known) => {
    if (!flashCard) return;
    const newBox = known ? Math.min(5, flashCard.box + 1) : 0;
    const due = known
      ? Date.now() + BOX_INTERVALS_DAYS[newBox] * DAY_MS
      : Date.now() + 10 * 60 * 1000; // repeat again in 10 minutes
    setVocab(prev => {
      const updated = prev.map(v => v.word === flashCard.word ? { ...v, box: newBox, due } : v);
      saveVocab(updated);
      return updated;
    });
    setFlashFlipped(false);
    // No wrap-around: past the last card the session is done (every graded
    // word is due in the future, so the due counter agrees and reads 0).
    setFlashIdx(i => i + 1);
  };

  // Render interactive paragraph
  const renderParagraph = (paragraph, idx, isFirst) => {
    if (paragraph === '***') {
      return (
        <div key={idx} className="scene-break-divider">
          <span>✦</span>
        </div>
      );
    }

    const tokens = tokenize(paragraph);
    let wordInParagraph = 0;
    return (
      <div key={idx} className="learn-para-block">
        <p
          className={`learn-para${isFirst ? ' first-para' : ''}`}
          data-para-idx={idx}
        >
          {tokens.map((token, ti) => {
            const isWord = WORD_TOKEN_TEST.test(token);
            const entry = isWord ? vocab.find(v => v.word.toLowerCase() === token.toLowerCase()) : null;
            const isHighlighted = activeWord?.word?.toLowerCase() === token.toLowerCase() && activeWord?.paraIdx === idx;
            if (isWord) {
              const wordIndex = (learnWordLayout.offsets[idx] || 0) + wordInParagraph;
              wordInParagraph += 1;
              const lvlClass = entry ? (entry.box >= 4 ? ' known' : entry.box >= 2 ? ' learning' : ' saved') : '';
              return (
                <span
                  key={ti}
                  className={`iword${lvlClass}${isHighlighted ? ' highlighted' : ''}`}
                  role="button"
                  tabIndex={wordIndex === activeLearnWordIndex ? 0 : -1}
                  data-learn-word-index={wordIndex}
                  aria-label={`Перевести: ${token}`}
                  onFocus={() => setLearnWordIndex(wordIndex)}
                  onClick={(e) => { setLearnWordIndex(wordIndex); handleWordClick(token, idx, paragraph, e); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleWordClick(token, idx, paragraph, e);
                      return;
                    }
                    const moves = { ArrowLeft: wordIndex - 1, ArrowRight: wordIndex + 1, Home: 0, End: learnWordLayout.total - 1 };
                    if (!Object.prototype.hasOwnProperty.call(moves, e.key) || learnWordLayout.total === 0) return;
                    e.preventDefault();
                    const next = Math.min(Math.max(moves[e.key], 0), learnWordLayout.total - 1);
                    setLearnWordIndex(next);
                    // tabIndex={-1} words are still programmatically
                    // focusable, so focus can move before the re-render
                    // makes the target the Tab stop.
                    (e.currentTarget.closest('.reader-pane') || document)
                      .querySelector(`[data-learn-word-index="${next}"]`)
                      ?.focus();
                  }}
                >
                  {token}
                </span>
              );
            }
            return token;
          })}
        </p>

        {ruContent?.paragraphs?.[idx] && paragraph !== '***' && (
          <button
            className="parallel-toggle"
            style={{
              fontSize: '0.7rem',
              color: showParallel[idx] ? 'var(--accent)' : 'var(--text-dim)',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '2px 0',
              letterSpacing: '0.06em',
              marginTop: '-0.5rem',
              marginBottom: '0.3rem',
              display: 'block',
            }}
            aria-expanded={!!showParallel[idx]}
            onClick={() => toggleParallel(idx)}
          >
            {showParallel[idx] ? '▲ Скрыть русский перевод' : '▼ Показать русский перевод'}
          </button>
        )}

        {showParallel[idx] && ruContent?.paragraphs?.[idx] && (
          <div className="parallel-ru">
            <span className="parallel-ru-label">Перевод</span>
            {ruContent.paragraphs[idx]}
          </div>
        )}
      </div>
    );
  };

  // Shared translation card content (side panel + popup)
  const renderTranslationCard = (inPopup) => {
    if (!activeWord) {
      return (
        <div className="trans-placeholder">
          <div className="trans-placeholder-icon">👆</div>
          <div className="trans-placeholder-text">
            Нажми на любое слово<br />или выдели фразу,<br />чтобы увидеть перевод
          </div>
        </div>
      );
    }
    return (
      <div className={inPopup ? 'translation-card popup-card' : 'translation-card'}>
        <div className="trans-word">
          {activeWord.word}
          <button className="trans-speak-btn" onClick={() => speak(activeWord.word)} title="Произнести" aria-label={`Произнести: ${activeWord.word}`}>
            🔊
          </button>
          {inPopup && (
            <button className="trans-close-btn" onClick={closePopup} title="Закрыть" aria-label="Закрыть">
              {/* SVG cross, not the U+2715 text glyph: that glyph can render
                  as a narrow rectangle when the UI font lacks it. */}
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" focusable="false">
                <path d="M2 2 L12 12 M12 2 L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>

        <span className="trans-type-badge">
          {activeWord.isPhrase ? 'фраза' : 'слово'}
          {activeVocabEntry ? ` · уровень ${activeVocabEntry.box}/5` : ''}
        </span>

        <div className="translation-result">
          {activeWord.loading ? (
            <span className="trans-loading">Переводим...</span>
          ) : activeWord.error ? (
            <span className="trans-error">
              Не удалось перевести.{' '}
              <button className="trans-retry-btn" onClick={handleRetryTranslate}>Повторить</button>
            </span>
          ) : (
            <>
              <div className="trans-translation">{activeWord.translation}</div>
              {activeWord.alternatives?.length > 0 && (
                <div className="trans-alternatives">{activeWord.alternatives.join(' · ')}</div>
              )}
            </>
          )}
        </div>

        <div className="trans-actions">
          {!activeWord.isPhrase && (
            <button
              className="trans-action-btn"
              onClick={handleTranslateSentence}
            >
              📝 Предложение
            </button>
          )}
          <button
            className={`trans-action-btn${isWordSaved ? ' saved' : ''}`}
            onClick={handleSaveWord}
            disabled={isWordSaved || !activeWord.translation}
          >
            {isWordSaved ? '⭐ В словаре' : '☆ В словарь'}
          </button>
          {!activeWord.isPhrase && (
            <button
              className="trans-action-btn"
              onClick={handleMarkKnown}
              disabled={!activeWord.translation || activeVocabEntry?.box >= 5}
            >
              ✓ Знаю
            </button>
          )}
        </div>

        {activeWord.showSentence && (
          <div className="trans-sentence-box">
            <p className="trans-sentence-en">{activeWord.sentence}</p>
            <p className="trans-sentence-ru">
              {activeWord.sentenceLoading ? 'Переводим...' : (activeWord.sentenceTranslation || 'Не удалось перевести предложение')}
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="learn-app">
      {/* TOP BAR */}
      <header className="learn-topbar">
        <div className="topbar-brand">
          <span className="topbar-brand-icon">📖</span>
          <span className="topbar-brand-name">Avotu <span>Learn</span></span>
        </div>

        <nav className="topbar-nav">
          <a className="topbar-book-link" href="/" title="Вернуться на главный сайт книги">
            ← К книге
          </a>
          {view === 'reader' && (
            <button className="topbar-back" onClick={showChapterIndex}>
              ← Все главы
            </button>
          )}
          {view === 'cards' && (
            <button className="topbar-back" onClick={() => setView(cardsReturn)}>
              ← Назад
            </button>
          )}
        </nav>

        <div className="topbar-stats">
          <div className="topbar-stat" title="Главы, дочитанные минимум на 80%">
            <span className="topbar-stat-icon">✅</span>
            <span className="topbar-stat-val">{chapterStat(readCount, totalChapters).read}</span>
            <span>/ {chapterStat(readCount, totalChapters).total} глав прочитано</span>
          </div>
          <button
            className="topbar-stat topbar-stat-btn"
            onClick={openCards}
            disabled={vocabCount === 0}
            title="Карточки повторения слов"
          >
            <span className="topbar-stat-icon">⭐</span>
            <span className="topbar-stat-val">{vocabCount}</span>
            <span>{wordCountLabel(vocabCount)}{dueCount > 0 ? ` · 🃏 ${dueCount}` : ''}</span>
          </button>
        </div>
      </header>

      {/* HOME: Chapter Selection */}
      {view === 'home' && (
        <main className="learn-home">
          {!bookIndex ? (
            <div className="learn-loading"><div className="loading-spinner" /><span>Загрузка...</span></div>
          ) : (
            <>
              <div className="learn-home-hero">
                <h1>Учи английский,<br />читая <em>Avotu</em></h1>
                <p>Нажми на любое слово в тексте — перевод появится прямо у слова. Выдели фразу — получи перевод фразы.</p>
                <div className="learn-how-to">
                  <div className="learn-how-item">
                    <div className="learn-how-item-icon">👆</div>
                    <span>Кликни на слово</span>
                  </div>
                  <div className="learn-how-item">
                    <div className="learn-how-item-icon">🖊️</div>
                    <span>Выдели фразу</span>
                  </div>
                  <div className="learn-how-item">
                    <div className="learn-how-item-icon">🔊</div>
                    <span>Послушай произношение</span>
                  </div>
                  <div className="learn-how-item">
                    <div className="learn-how-item-icon">⭐</div>
                    <span>Сохрани в словарь</span>
                  </div>
                  <div className="learn-how-item">
                    <div className="learn-how-item-icon">🃏</div>
                    <span>Повторяй карточками</span>
                  </div>
                  <div className="learn-how-item">
                    <div className="learn-how-item-icon">🇷🇺</div>
                    <span>Покажи русский абзац</span>
                  </div>
                </div>
                <div className="learn-home-actions">
                  <a className="learn-home-btn" href="/">← Читать обычную версию книги</a>
                  {vocabCount > 0 && (
                    <button className="learn-home-btn accent" onClick={openCards}>
                      🃏 Карточки повторения ({dueCount} к повторению)
                    </button>
                  )}
                </div>
              </div>

              <div className="learn-section-title">Выбери главу</div>
              <div className="chapter-grid">
                {bookIndex.chapters.map((ch, i) => {
                  const p = progress[i];
                  return (
                    <button
                      key={ch.id}
                      className="chapter-card"
                      onClick={() => openChapter(ch, i)}
                    >
                      <div className="chapter-card-num">{i + 1}</div>
                      <div className="chapter-card-body">
                        <div className="chapter-card-title">{ch.title}</div>
                        <div className="chapter-card-meta">
                          {p?.read ? '✅ Прочитана' : p?.pct > 0 ? `Прочитано ${p.pct}%` : 'Не читалась'}
                        </div>
                        {p?.pct > 0 && (
                          <div className="chapter-card-progress">
                            <div className="chapter-card-progress-fill" style={{ width: `${p.pct}%` }} />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </main>
      )}

      {/* FLASHCARDS */}
      {view === 'cards' && (
        <main className="learn-cards">
          <h2 className="cards-title">Карточки повторения</h2>
          <p className="cards-sub">
            Слов: {vocabCount} · выучено: {knownCount} · к повторению сейчас: {dueCount}
          </p>
          {flashCard ? (
            <>
              <button
                className={`flashcard${flashFlipped ? ' flipped' : ''}`}
                onClick={() => setFlashFlipped(f => !f)}
                aria-label="Перевернуть карточку"
              >
                {!flashFlipped ? (
                  <span className="flashcard-face">
                    <span className="flashcard-word">{flashCard.word}</span>
                    {flashCard.sentence && <span className="flashcard-sentence">{flashCard.sentence}</span>}
                    <span className="flashcard-hint">Нажми, чтобы увидеть перевод</span>
                  </span>
                ) : (
                  <span className="flashcard-face">
                    <span className="flashcard-translation">{flashCard.translation}</span>
                    <span className="flashcard-word small">{flashCard.word}</span>
                    <span className="flashcard-hint">Уровень {flashCard.box}/5</span>
                  </span>
                )}
              </button>
              <div className="flashcard-actions">
                <button className="flashcard-speak" onClick={() => speak(flashCard.word)}>🔊 Произнести</button>
                {flashFlipped ? (
                  <>
                    <button className="flashcard-btn again" onClick={() => gradeCard(false)}>Не знаю</button>
                    <button className="flashcard-btn know" onClick={() => gradeCard(true)}>Знаю ✓</button>
                  </>
                ) : (
                  <button className="flashcard-btn" onClick={() => setFlashFlipped(true)}>Показать перевод</button>
                )}
              </div>
              <p className="cards-counter">{flashIdx + 1} / {sessionCards.length}</p>
            </>
          ) : sessionDone ? (
            <div className="vocab-empty">
              <div style={{ fontSize: '2rem' }}>✅</div>
              <span style={{ fontSize: '0.88rem' }}>
                Готово! Все карточки сессии повторены ({sessionCards.length}).
                Слова с ответом «Не знаю» скоро снова появятся к повторению.
              </span>
            </div>
          ) : (
            <div className="vocab-empty">
              <div style={{ fontSize: '2rem' }}>⭐</div>
              <span style={{ fontSize: '0.88rem' }}>
                Сначала сохрани слова в словарь при чтении глав
              </span>
            </div>
          )}
        </main>
      )}

      {/* READER */}
      {view === 'reader' && (
        <div className="learn-reader">
          <div className="reader-progress-bar">
            <div className="reader-progress-fill" style={{ width: `${scrollProgress}%` }} />
          </div>

          <div className="reader-pane" ref={readerPaneRef}>
            {chapterLoading ? (
              <div className="learn-loading"><div className="loading-spinner" /><span>Загрузка главы...</span></div>
            ) : enContent ? (
              <>
                <div className="reader-chapter-header">
                  <h2 className="reader-chapter-title">{enContent.title}</h2>
                  <div className="reader-controls">
                    <button className="reader-btn" onClick={() => speak(enContent.paragraphs.filter(p => p !== '***').join(' '))}>
                      🔊 Читать вслух
                    </button>
                    <button className="reader-btn" onClick={() => window.speechSynthesis?.cancel()}>
                      ⏹ Стоп
                    </button>
                    <button
                      className="reader-btn"
                      onClick={() => {
                        const allVisible = enContent.paragraphs.reduce((acc, _, i) => ({ ...acc, [i]: true }), {});
                        const anyHidden = enContent.paragraphs.some((_, i) => !showParallel[i]);
                        setShowParallel(anyHidden ? allVisible : {});
                      }}
                    >
                      🇷🇺 Параллельный текст
                    </button>
                    {currentChapterIdx !== null && (
                      <a className="reader-btn" href={`/chapter/${currentChapterIdx + 1}?lang=en`}>
                        📖 Обычная версия главы
                      </a>
                    )}
                    {vocabCount > 0 && (
                      <button className="reader-btn" onClick={openCards}>
                        🃏 Карточки ({dueCount})
                      </button>
                    )}
                  </div>
                </div>

                <div className="reader-divider" />

                {enContent.paragraphs.map((para, i) => renderParagraph(para, i, i === 0))}

                <div className="reader-nav-buttons">
                  {currentChapterIdx > 0 && (
                    <button
                      className="reader-nav-btn"
                      onClick={() => openChapter(bookIndex.chapters[currentChapterIdx - 1], currentChapterIdx - 1)}
                    >
                      ← Предыдущая глава
                    </button>
                  )}
                  <button className="reader-nav-btn" onClick={showChapterIndex}>
                    📋 К списку глав
                  </button>
                  {currentChapterIdx !== null && (
                    <a className="reader-nav-btn" href={`/chapter/${currentChapterIdx + 1}?lang=en`}>
                      📖 Читать обычную версию
                    </a>
                  )}
                  {currentChapterIdx < bookIndex.chapters.length - 1 && (
                    <button
                      className="reader-nav-btn accent"
                      onClick={() => openChapter(bookIndex.chapters[currentChapterIdx + 1], currentChapterIdx + 1)}
                    >
                      Следующая глава →
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="learn-loading"><span>Ошибка загрузки главы</span></div>
            )}
          </div>

          {/* Right: Translation + Vocabulary Panel (desktop; on mobile the popup is primary) */}
          <div className="side-panel">
            <div className="side-tabs">
              <button className={`side-tab${sideTab === 'translate' ? ' active' : ''}`} onClick={() => setSideTab('translate')}>
                Перевод
              </button>
              <button className={`side-tab${sideTab === 'vocab' ? ' active' : ''}`} onClick={() => setSideTab('vocab')}>
                Словарь {vocabCount > 0 && `(${vocabCount})`}
              </button>
            </div>

            <div className="side-content">
              {sideTab === 'translate' && renderTranslationCard(false)}

              {sideTab === 'vocab' && (
                <>
                  {vocab.length === 0 ? (
                    <div className="vocab-empty">
                      <div style={{ fontSize: '2rem' }}>⭐</div>
                      <span style={{ fontSize: '0.88rem' }}>
                        Сохраняй слова в словарь,<br />нажав «В словарь» при переводе
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="vocab-count">{vocab.length} {wordCountLabel(vocab.length)} · выучено {knownCount}</div>
                      {vocabCount > 0 && (
                        <button className="vocab-cards-btn" onClick={openCards}>
                          🃏 Повторять карточками ({dueCount} к повторению)
                        </button>
                      )}
                      <div className="vocab-list">
                        {vocab.map(v => (
                          <div key={v.word} className="vocab-item">
                            <div className="vocab-item-left">
                              <span className="vocab-item-word">{v.word}</span>
                              <span className="vocab-item-translation">{v.translation}</span>
                              <span className="vocab-item-level" title={`Уровень ${v.box} из 5`}>
                                {'●'.repeat(v.box)}{'○'.repeat(5 - v.box)} уровень {v.box}/5
                              </span>
                            </div>
                            <div className="vocab-item-actions">
                              <button
                                className="vocab-icon-btn"
                                onClick={() => speak(v.word)}
                                title="Произнести"
                                aria-label={`Произнести: ${v.word}`}
                              >
                                🔊
                              </button>
                              <button
                                className="vocab-icon-btn danger"
                                onClick={() => handleDeleteVocab(v.word)}
                                title="Удалить"
                                aria-label={`Удалить из словаря: ${v.word}`}
                              >
                                {/* SVG cross, not the U+2715 text glyph: that glyph can render
                                    as a narrow rectangle when the UI font lacks it. */}
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" focusable="false">
                                  <path d="M2 2 L12 12 M12 2 L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Floating word popup: shown next to the tapped word on all screens */}
          {popupPos && activeWord && createPortal(
            <>
              <div className="word-popup-backdrop" onClick={closePopup} />
              <div
                className={`word-popup${popupPos.above ? ' above' : ''}`}
                style={{
                  left: `${popupPos.left}px`,
                  width: `${popupPos.width}px`,
                  maxWidth: 'calc(100vw - 24px)',
                  maxHeight: `${popupPos.maxHeight}px`,
                  top: popupPos.above ? undefined : `${Math.max(popupPos.oy + popupPos.margin, popupPos.top)}px`,
                  bottom: popupPos.above ? `${Math.max(popupPos.margin, window.innerHeight - popupPos.top)}px` : undefined,
                }}
                role="dialog"
                aria-label="Перевод слова"
              >
                {renderTranslationCard(true)}
              </div>
            </>,
            document.body,
          )}
        </div>
      )}
    </div>
  );
}
