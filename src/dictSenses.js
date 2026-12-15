// Shared Wiktionary sense selection for /api/dict and the Learn fallback.
// Live defect 2026-12-10: "On the summit of a broken basalt cliff" still
// showed «саммит». The real entry has the geographical sense first
// (пик/вершина/верхушка) and the leaders-meeting sense second, yet the
// live primary was «саммит»: the direct-browser fallback ignored context
// entirely and ranked every Russian template in the entry by frequency.
// So: terms come from translation senses when present,
// both paths use this scorer, and cues are weighted, not one point total.
export function englishSection(wikitext) {
  let sec = wikitext || '';
  const en = sec.indexOf('==English==');
  if (en >= 0) sec = sec.slice(en);
  const next = sec.slice(10).search(/\n==[^=]/);
  if (next >= 0) sec = sec.slice(0, next + 10);
  return sec;
}
export function ruTerms(text) {
  return [...String(text).matchAll(/\{\{tt?\+?\|ru\|([^}|]+)/g)]
    .map(m => m[1].replace(/[\u0301[\]]/g, '').trim()).filter(Boolean);
}
export function wiktionarySenses(wikitext) {
  const sec = englishSection(wikitext);
  const senses = [];
  const re = /\{\{trans-top\|([^}]*)\}\}([\s\S]*?)(?=\{\{trans-top(?:-also)?\||\{\{trans-bottom\}\}|$)/g;
  for (const m of sec.matchAll(re)) {
    const terms = [...new Set(ruTerms(m[2]))];
    if (terms.length) senses.push({ gloss: m[1].trim(), terms });
  }
  return senses;
}
// cues = words in the book sentence; gloss = words in Wiktionary's label.
const CLUSTERS = [
  { cues: 'cliff mountain mountains hill hills rock rocks basalt ridge slope peak peaks stone sky world tower height heights crag precipice', gloss: 'mountain hill geographical highest peak top topmost point' },
  { cues: 'meeting conference leaders leader talks talk council gathering assembly countries political discuss ministers summit', gloss: 'meeting conference leaders talks council gathering assembly political countries' },
  { cues: 'fire flame flames sun glow burn burning bright torch light', gloss: 'fire flame illumination light brightness' },
  { cues: 'heavy weight carry burden', gloss: 'weight heavy light' },
  { cues: 'river bank shore water stream lake sea', gloss: 'river bank shore water' },
  { cues: 'money gold coins bank treasure', gloss: 'money financial bank' },
  { cues: 'sword battle war blade strike hit fight', gloss: 'sword battle blade strike weapon' },
  { cues: 'shadow dark night shade darkness', gloss: 'shadow dark shade darkness' },
  // Body/eye/burial clusters (live QA 2026-12-14: pressure in the temples,
  // dilated pupils, mass grave). Gloss words are deliberately narrow:
  // no "large"/"together"/"body" -- real Wiktionary check 2026-12-15 showed
  // mass's quantity gloss "cohering together to make one body" ties with
  // "involving a mass of people" if generic words like those are included.
  { cues: 'pressure pain ache head forehead skull brain headache body face', gloss: 'head forehead skull brain anatomy' },
  { cues: 'dilated eye eyes iris gaze stare staring vision blink looking', gloss: 'eye eyes iris aperture vision' },
  { cues: 'grave graves burial buried corpse corpses dead deaths massacre crowd', gloss: 'people collective burial grave' },
].map(c => ({ cues: c.cues.split(' '), gloss: c.gloss.split(' ') }));
// Function words are not sense evidence. Live defect 2026-12-12:
// "The world screamed." chose the gloss "the universe" (вселенная)
// purely because both contain "the"; without context the same entry
// correctly gave мир. Any gloss with "the/and/with" had the same bug.
const STOPWORDS = new Set(('the and for with from that this these those there their they them then than into onto upon about was were are been being have has had not but its her his him she you your our ours who whom whose which what when where while will would can could should may might must also just very').split(' '));
function tokens(text) {
  return new Set((String(text || '').toLowerCase().match(/[a-z]{3,}/g) || []).filter(w => !STOPWORDS.has(w)));
}
export function contextSense(senses, context, word) {
  const ctx = tokens(context);
  if (!ctx.size || senses.length < 2) return null;
  const lower = String(context || '').toLowerCase();
  // "summit of a broken basalt cliff" / "summit of the world": a physical
  // "of ..." phrase right after the word is strong geographical evidence.
  const physicalOf = new RegExp(`\\b${word}\\s+of\\b[^.!?]{0,60}\\b(cliff|mountain|hill|rock|ridge|peak|world|tower|stone)\\b`).test(lower);
  let best = null;
  for (const sense of senses) {
    const gloss = tokens(sense.gloss); gloss.delete(word);
    let score = 0;
    for (const t of gloss) if (ctx.has(t) && t !== word) score += 2;
    CLUSTERS.forEach((c, i) => {
      const cueHits = c.cues.filter(w => w !== word && ctx.has(w)).length;
      if (cueHits && c.gloss.some(w => gloss.has(w))) {
        score += cueHits * 3;
        if (i === 0 && physicalOf) score += 10;
      }
    });
    if (score && (!best || score > best.score)) best = { sense, score };
  }
  return best?.sense || null;
}
// Within a chosen sense prefer the ordinary Russian word over a narrow one
// (geographical summit: вершина, not пик). Lexical, not page-specific.
const PREFERRED = [
  { gloss: /mountain|hill|geographical|highest point|peak/, terms: ['вершина', 'верхушка', 'пик'] },
  { gloss: /meeting|gathering|assembly|leaders/, terms: ['саммит', 'встреча'] },
];
export function sensePrimary(sense) {
  if (!sense) return null;
  for (const p of PREFERRED) {
    if (p.gloss.test(sense.gloss.toLowerCase())) {
      const hit = p.terms.find(t => sense.terms.includes(t));
      if (hit) return hit;
    }
  }
  return sense.terms[0];
}
export function dictionaryResult(senses, allTerms, context, word) {
  // Translation-table terms only when available: descendants/etymology
  // templates elsewhere in the entry must not outvote the senses.
  const terms = senses.length ? senses.flatMap(s => s.terms) : allTerms;
  if (!terms.length) return null;
  const counts = new Map();
  terms.forEach((t, i) => { const e = counts.get(t) || { t, n: 0, i }; e.n += 1; counts.set(t, e); });
  const ranked = [...counts.values()];
  const chosen = contextSense(senses, context, word);
  const primary = sensePrimary(chosen) || [...ranked].sort((a, b) => b.n - a.n || a.i - b.i)[0].t;
  return { text: primary, alternatives: ranked.filter(e => e.t !== primary).slice(0, 6).map(e => e.t), sense: chosen?.gloss || null };
}

// Non-lemma pages (temples, pupils) usually have no translation table of
// their own, so the word fell through to a generic translator. Wiktionary
// form-of templates name the lemma: {{plural of|en|temple}},
// {{inflection of|en|go||...}} / {{infl of|en|...}} (template docs:
// parameter 1 = language, 2 = lemma). Only when the page has no senses of
// its own, so ordinary entries are never redirected. Callers follow this
// exactly once, which makes form-of cycles impossible.
export function formOfLemma(wikitext, word, senses) {
  if (senses?.length) return null;
  const m = englishSection(wikitext).match(/\{\{(?:plural of|inflection of|infl of)\|en\|([^}|<,]+)/);
  const lemma = m?.[1]?.replace(/[\u0301[\]]/g, '').trim().toLowerCase();
  return lemma && lemma !== word && /^[a-z][a-z'-]*$/.test(lemma) ? lemma : null;
}
// A Russian single-word answer must contain Cyrillic. Generic fallbacks
// returned untranslated "Temples" and transliterated "ZRACHOK" live
// (2026-12-14): drop such terms, promote the first real alternative.
export function isRussianTerm(text) { return /[\u0400-\u04FF]/.test(String(text || '')); }
export function russianWordResult(text, alternatives = []) {
  const alts = [...new Set(alternatives.filter(a => isRussianTerm(a) && a.toLowerCase() !== String(text || '').toLowerCase()))].slice(0, 6);
  if (isRussianTerm(text)) return { text, alternatives: alts };
  return alts.length ? { text: alts[0], alternatives: alts.slice(1) } : null;
}
