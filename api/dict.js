// Dictionary proxy for Avotu Learn single words.
//
// The browser used to call Wiktionary directly, but that proved unreliable
// in practice (2026-12-10 live check: light still fell through to
// MyMemory's "индикатор" with no alternatives -- shared-IP rate limits /
// slow parse responses against a 6s client timeout). Same-origin
// serverless fetch removes CORS and the visitor's IP from the equation,
// sends a proper User-Agent, and Vercel's CDN caches each word for a week.

function englishSection(wikitext) {
  let sec = wikitext || '';
  const en = sec.indexOf('==English==');
  if (en >= 0) sec = sec.slice(en);
  const next = sec.slice(10).search(/\n==[^=]/);
  if (next >= 0) sec = sec.slice(0, next + 10);
  return sec;
}
function ruTerms(text) {
  return [...String(text).matchAll(/\{\{tt?\+?\|ru\|([^}|]+)/g)]
    .map(m => m[1].replace(/[\u0301[\]]/g, '').trim()).filter(Boolean);
}
// Wiktionary groups translations under English gloss labels
// ({{trans-top|peak, top}} ...). Keeping those labels lets the sentence
// the reader clicked in pick the sense: "summit of a broken basalt cliff"
// is a peak, not a meeting of leaders.
function wiktionarySenses(wikitext) {
  const sec = englishSection(wikitext);
  const senses = [];
  const re = /\{\{trans-top\|([^}]*)\}\}([\s\S]*?)(?=\{\{trans-top\||\{\{trans-bottom\}\}|$)/g;
  for (const m of sec.matchAll(re)) {
    const terms = [...new Set(ruTerms(m[2]))];
    if (terms.length) senses.push({ gloss: m[1].trim(), terms });
  }
  return senses;
}
const CUE_CLUSTERS = [
  'mountain cliff hill rock peak top highest ridge stone basalt slope height point',
  'meeting conference leaders talks council gathering assembly',
  'fire flame sun glow burn bright torch light illumination',
  'heavy weight carry burden light',
  'river bank shore water stream lake sea',
  'money gold coins bank treasure',
  'sword battle war blade strike hit fight',
  'shadow dark night shade darkness',
].map(c => c.split(' '));
function tokens(text) {
  return new Set(String(text || '').toLowerCase().match(/[a-z]{3,}/g) || []);
}
function contextSense(senses, context, word) {
  const ctx = tokens(context); ctx.delete(word);
  if (!ctx.size || senses.length < 2) return null;
  let best = null;
  for (const sense of senses) {
    const gloss = tokens(sense.gloss); gloss.delete(word);
    let score = 0;
    for (const t of gloss) if (ctx.has(t)) score += 2;
    for (const cluster of CUE_CLUSTERS) {
      if (cluster.some(w => ctx.has(w)) && cluster.some(w => gloss.has(w))) score += 1;
    }
    if (score && (!best || score > best.score)) best = { sense, score };
  }
  return best?.sense || null;
}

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
  const url = `https://en.wiktionary.org/w/api.php?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&format=json&formatversion=2`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AvotuLearn/1.0 (https://avotu-book.vercel.app; dictionary lookup)' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return '';
  const data = await res.json().catch(() => null);
  return data?.parse?.wikitext || '';
}

export default async function handler(req, res) {
  const word = String(req.query.word || '').trim().toLowerCase();
  if (!/^[a-z][a-z'-]*$/.test(word)) {
    return res.status(400).json({ error: 'bad word' });
  }
  try {
    const main = await wiktionaryPage(word);
    if (!main) return res.status(404).json({ error: 'not found' });
    let terms = wiktionaryTerms(main);
    let senses = wiktionarySenses(main);
    if (/see translation subpage/.test(main)) {
      const subPage = await wiktionaryPage(`${word}/translations`);
      const sub = wiktionaryTerms(subPage);
      if (sub.length) terms = [...sub, ...terms];
      senses = [...wiktionarySenses(subPage), ...senses];
    }
    if (!terms.length) return res.status(404).json({ error: 'no russian terms' });
    const counts = new Map();
    terms.forEach((t, i) => {
      const e = counts.get(t) || { t, n: 0, i };
      e.n += 1; counts.set(t, e);
    });
    const ranked = [...counts.values()];
    const chosen = contextSense(senses, String(req.query.context || '').slice(0, 300), word);
    const primary = chosen?.terms[0] || [...ranked].sort((a, b) => b.n - a.n || a.i - b.i)[0].t;
    res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=86400');
    return res.status(200).json({
      text: primary,
      alternatives: ranked.filter(e => e.t !== primary).slice(0, 6).map(e => e.t),
      source: 'wiktionary',
      sense: chosen?.gloss || null,
      version: 'v6',
    });
  } catch (e) {
    return res.status(502).json({ error: String(e?.message || e) });
  }
}
