// Dictionary proxy for Avotu Learn single words.
//
// The browser used to call Wiktionary directly, but that proved unreliable
// in practice (2026-12-10 live check: light still fell through to
// MyMemory's "индикатор" with no alternatives -- shared-IP rate limits /
// slow parse responses against a 6s client timeout). Same-origin
// serverless fetch removes CORS and the visitor's IP from the equation,
// sends a proper User-Agent, and Vercel's CDN caches each word for a week.

import { wiktionarySenses, ruTerms, englishSection, dictionaryResult, formOfLemma } from '../src/dictSenses.js';

function wiktionaryTerms(w){ return ruTerms(englishSection(w)); }

async function wiktionaryPage(page) {
  const url = `https://en.wiktionary.org/w/api.php?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&format=json&formatversion=2`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AvotuLearn/1.0 (https://avotu-book.vercel.app; dictionary lookup)' },
    signal: AbortSignal.timeout(10000),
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
    async function entry(page) {
      const main = await wiktionaryPage(page);
      if (!main) return null;
      let terms = wiktionaryTerms(main);
      let senses = wiktionarySenses(main);
      if (/see translation subpage/.test(main)) {
        const subPage = await wiktionaryPage(`${page}/translations`);
        const sub = wiktionaryTerms(subPage);
        if (sub.length) terms = [...sub, ...terms];
        senses = [...wiktionarySenses(subPage), ...senses];
      }
      return { main, terms, senses };
    }
    let found = await entry(word);
    if (!found) return res.status(404).json({ error: 'not found' });
    // Plural/inflected forms have no senses of their own: follow the
    // form-of lemma exactly once (no recursion, so no cycles).
    const lemma = formOfLemma(found.main, word, found.senses);
    if (lemma) found = (await entry(lemma)) || found;
    const { terms, senses } = found;
    if (!terms.length) return res.status(404).json({ error: 'no russian terms' });
    const result = dictionaryResult(senses, terms, String(req.query.context || '').slice(0, 300), word);
    res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=86400');
    return res.status(200).json({
      text: result.text,
      alternatives: result.alternatives,
      source: 'wiktionary',
      sense: result.sense,
      version: 'v10',
    });
  } catch (e) {
    return res.status(502).json({ error: String(e?.message || e) });
  }
}
