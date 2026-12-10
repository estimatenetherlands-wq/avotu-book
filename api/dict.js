// Dictionary proxy for Avotu Learn single words.
//
// The browser used to call Wiktionary directly, but that proved unreliable
// in practice (2026-12-10 live check: light still fell through to
// MyMemory's "индикатор" with no alternatives -- shared-IP rate limits /
// slow parse responses against a 6s client timeout). Same-origin
// serverless fetch removes CORS and the visitor's IP from the equation,
// sends a proper User-Agent, and Vercel's CDN caches each word for a week.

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
    if (/see translation subpage/.test(main)) {
      const sub = wiktionaryTerms(await wiktionaryPage(`${word}/translations`));
      if (sub.length) terms = [...sub, ...terms];
    }
    if (!terms.length) return res.status(404).json({ error: 'no russian terms' });
    const counts = new Map();
    terms.forEach((t, i) => {
      const e = counts.get(t) || { t, n: 0, i };
      e.n += 1; counts.set(t, e);
    });
    const ranked = [...counts.values()];
    const primary = [...ranked].sort((a, b) => b.n - a.n || a.i - b.i)[0].t;
    res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=86400');
    return res.status(200).json({
      text: primary,
      alternatives: ranked.filter(e => e.t !== primary).slice(0, 6).map(e => e.t),
      source: 'wiktionary',
      version: 'v5',
    });
  } catch (e) {
    return res.status(502).json({ error: String(e?.message || e) });
  }
}
