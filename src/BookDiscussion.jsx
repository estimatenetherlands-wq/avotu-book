import { useMemo } from 'react';
import archive from './book-discussion.json';
import './book-discussion.css';

// Whole-book discussion: readers talk about the book in general —
// impressions, theories, favourite characters and scenes — not about one
// chapter (that is what the per-chapter comments are for). Readers post
// through a Google Form (no account, no email). Nothing appears here
// automatically: a submission is checked first, and only approved entries
// are added to book-discussion.json in this repository, so the public
// archive survives the form and spam never lands on the site. Never put
// contacts or personal data in the JSON. Entries keep the language the
// reader wrote in, so Russian and English readers see each other, exactly
// like the chapter comments.
export const BOOK_DISCUSSION_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSe6EMlpJpSEUeor90JkfPGJ0Y4bm2Y_rsK9BEU4yKtwUMxn-A/viewform';

const COPY = {
  ru: {
    title: 'Обсуждение книги',
    intro: 'Впечатления от книги в целом, теории о мире и героях, любимые сцены и персонажи. О конкретной главе удобнее писать в комментариях под самой главой, а вопросы о лоре автору — в разделе «Вопросы о лоре».',
    add: 'Написать в обсуждение',
    note: 'Регистрация не нужна. Сообщение не публикуется сразу: сначала проверка, обычные сообщения появляются здесь в течение нескольких часов.',
    soon: 'Форма обсуждения скоро откроется.',
    empty: 'Пока пусто. Напишите первым, что думаете о книге.',
    count: (n) => `Сообщений в обсуждении: ${n}`,
    reader: 'Читатель',
    spoiler: 'Спойлер — показать сообщение',
    toToc: '← К оглавлению',
    toQuestions: 'Вопросы о лоре',
  },
  en: {
    title: 'Book discussion',
    intro: 'Impressions of the book as a whole, theories about the world and the heroes, favourite scenes and characters. For one specific chapter, the comments under that chapter are the better place; questions about the lore for the author live under “Lore questions”.',
    add: 'Join the discussion',
    note: 'No account needed. Messages are not published immediately: they are checked first, and ordinary messages appear here within a few hours.',
    soon: 'The discussion form will open soon.',
    empty: 'Nothing here yet. Be the first to say what you think of the book.',
    count: (n) => `Messages in the discussion: ${n}`,
    reader: 'Reader',
    spoiler: 'Spoiler — show the message',
    toToc: '← To Contents',
    toQuestions: 'Lore questions',
  },
};

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validEntry(entry) {
  return entry && text(entry.id) && text(entry.date) && text(entry.text);
}

export default function BookDiscussion({ lang, onHome, onQuestions }) {
  const c = COPY[lang] || COPY.ru;
  const ru = lang === 'ru';
  const entries = useMemo(
    () => (Array.isArray(archive) ? archive.filter(validEntry) : [])
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)),
    [],
  );

  const formatDate = (date) => {
    const parsed = new Date(`${date}T00:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? date : new Intl.DateTimeFormat(
      ru ? 'ru-RU' : 'en-GB',
      { dateStyle: 'long', timeZone: 'UTC' },
    ).format(parsed);
  };

  const body = (entry) => entry.text.split(/\n{2,}/).filter(Boolean)
    .map((p, i) => <p key={i}>{p}</p>);

  return (
    <section className="book-content book-discussion">
      <h1 className="chapter-title">{c.title}</h1>
      <p className="home-description">{c.intro}</p>

      {BOOK_DISCUSSION_FORM_URL ? (
        <p className="book-discussion-add">
          <a className="nav-btn accent" href={BOOK_DISCUSSION_FORM_URL} target="_blank" rel="noopener noreferrer">
            {c.add}
          </a>
          <span>{c.note}</span>
        </p>
      ) : (
        <p className="book-discussion-soon">{c.soon}</p>
      )}

      <p className="book-discussion-count" aria-live="polite">
        {entries.length === 0 ? c.empty : c.count(entries.length)}
      </p>

      <div className="book-discussion-list">
        {entries.map((entry) => {
          const meta = [
            text(entry.readerName) || c.reader,
            formatDate(entry.date),
          ].filter(Boolean).join(' · ');
          return entry.spoiler ? (
            <details className="book-discussion-entry" key={entry.id} id={`discussion-${entry.id}`}>
              <summary>
                <span>{c.spoiler}</span>
                <small>{meta}</small>
              </summary>
              {body(entry)}
            </details>
          ) : (
            <article className="book-discussion-entry" key={entry.id} id={`discussion-${entry.id}`}>
              <p className="book-discussion-meta">{meta}</p>
              {body(entry)}
            </article>
          );
        })}
      </div>

      <div className="nav-buttons">
        <button onClick={onHome} className="nav-btn">{c.toToc}</button>
        <button onClick={onQuestions} className="nav-btn accent">{c.toQuestions}</button>
      </div>
    </section>
  );
}
