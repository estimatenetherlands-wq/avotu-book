import { useMemo, useState } from 'react';
import archive from './lore-questions.json';
import './lore-questions.css';

// The only place to change when the Google Form exists. While it is empty,
// the page deliberately shows no link and sends the reader nowhere.
// Questions never appear here automatically: Muse brings a submission to
// the author, and only an answered, checked entry is added to the JSON
// archive in this repository. The archive therefore survives the form.
export const LORE_QUESTIONS_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeWiQAscX0OCEeGU2rtWdAXnZI7bUb9_Y48a7w8TzEJ4ulULA/viewform';

const CATEGORIES = {
  world: ['Мир', 'The world'],
  magic: ['Магия и порталы', 'Magic and portals'],
  characters: ['Персонажи', 'Characters'],
  places: ['Места', 'Places'],
  history: ['История', 'History'],
  other: ['Другое', 'Other'],
};

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function paragraphs(value) {
  return text(value).split(/\n{2,}/).filter(Boolean);
}

function validEntry(entry) {
  return entry && text(entry.id) && text(entry.date)
    && text(entry.question?.ru) && text(entry.question?.en)
    && text(entry.answer?.ru) && text(entry.answer?.en);
}

export default function LoreQuestions({ lang, onHome, onLore }) {
  const ru = lang === 'ru';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const entries = useMemo(
    () => (Array.isArray(archive) ? archive.filter(validEntry) : [])
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)),
    [],
  );
  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase(ru ? 'ru-RU' : 'en-US');
    return entries.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      const haystack = [
        entry.readerName, entry.question[lang], entry.answer[lang],
        CATEGORIES[entry.category]?.[ru ? 0 : 1],
      ].filter(Boolean).join(' ').toLocaleLowerCase(ru ? 'ru-RU' : 'en-US');
      return haystack.includes(q);
    });
  }, [category, entries, lang, query, ru]);

  const formatDate = (date) => {
    const parsed = new Date(`${date}T00:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? date : new Intl.DateTimeFormat(
      ru ? 'ru-RU' : 'en-GB',
      { dateStyle: 'long', timeZone: 'UTC' },
    ).format(parsed);
  };

  const body = (entry) => (
    <>
      <div className="lore-question-text">
        <h2>{ru ? 'Вопрос' : 'Question'}</h2>
        {paragraphs(entry.question[lang]).map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <div className="lore-question-answer">
        <h2>{ru ? 'Ответ автора' : 'The author’s answer'}</h2>
        {paragraphs(entry.answer[lang]).map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </>
  );

  return (
    <section className="book-content lore-questions">
      <h1 className="chapter-title">{ru ? 'Вопросы читателей о лоре' : 'Reader questions about the lore'}</h1>
      <p className="home-description">
        {ru
          ? 'Спрашивайте о мире Avotu. Вопрос сначала попадёт автору, а после ответа вопрос и ответ останутся здесь в постоянном архиве.'
          : 'Ask about the world of AVOTU. Your question goes to the author first; once answered, the question and answer stay here in the permanent archive.'}
      </p>

      {LORE_QUESTIONS_FORM_URL ? (
        <p className="lore-questions-ask">
          <a className="nav-btn accent" href={LORE_QUESTIONS_FORM_URL} target="_blank" rel="noopener noreferrer">
            {ru ? 'Задать вопрос' : 'Ask a question'}
          </a>
          <span>{ru ? 'Регистрация не нужна. Вопрос не публикуется сразу.' : 'No registration needed. Questions are not published immediately.'}</span>
        </p>
      ) : (
        <p className="lore-questions-soon">
          {ru ? 'Форма вопросов скоро откроется.' : 'The question form will open soon.'}
        </p>
      )}

      {entries.length > 0 && (
        <div className="lore-questions-filters">
          <label>
            <span>{ru ? 'Найти в архиве' : 'Search the archive'}</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
          </label>
          <label>
            <span>{ru ? 'Категория' : 'Category'}</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">{ru ? 'Все категории' : 'All categories'}</option>
              {Object.entries(CATEGORIES).map(([id, labels]) => (
                <option key={id} value={id}>{labels[ru ? 0 : 1]}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      <p className="lore-questions-count" aria-live="polite">
        {entries.length === 0
          ? (ru ? 'В архиве пока нет отвеченных вопросов.' : 'There are no answered questions in the archive yet.')
          : (ru ? `Показано вопросов: ${shown.length}` : `Questions shown: ${shown.length}`)}
      </p>

      {entries.length > 0 && shown.length === 0 && (
        <p>{ru ? 'Ничего не нашлось. Попробуйте другое слово или категорию.' : 'Nothing found. Try another word or category.'}</p>
      )}

      <div className="lore-questions-list">
        {shown.map((entry) => {
          const meta = [
            text(entry.readerName) || (ru ? 'Читатель' : 'A reader'),
            formatDate(entry.date),
            CATEGORIES[entry.category]?.[ru ? 0 : 1],
          ].filter(Boolean).join(' · ');
          return entry.spoiler ? (
            <details className="lore-question" key={entry.id} id={`question-${entry.id}`}>
              <summary>
                <span>{ru ? 'Спойлер — показать вопрос и ответ' : 'Spoiler — show the question and answer'}</span>
                <small>{meta}</small>
              </summary>
              {body(entry)}
            </details>
          ) : (
            <article className="lore-question" key={entry.id} id={`question-${entry.id}`}>
              <p className="lore-question-meta">{meta}</p>
              {body(entry)}
            </article>
          );
        })}
      </div>

      <div className="nav-buttons">
        <button onClick={onHome} className="nav-btn">{ru ? '← К оглавлению' : '← To Contents'}</button>
        <button onClick={onLore} className="nav-btn accent">{ru ? 'Читать лор' : 'Read the lore'}</button>
      </div>
    </section>
  );
}
