import './chapter-comments.css';
import comments from './chapter-comments.json';

// Reader comments, shared by chapter number for both languages so Russian
// and English readers see each other. Readers send a comment through a
// Google Form (no account, no email); it is checked for spam first and
// ordinary comments are added to chapter-comments.json in the repository,
// so the public archive does not depend on the form and spam never lands
// on the site. Never put contacts or personal data in the JSON.
export const CHAPTER_COMMENTS_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfLz7sj-w3CBf4PqATIDCjxlhvCN2RVqrOlhqkwyRmTZidIzA/viewform';

const COPY = {
  ru: {
    title: 'Комментарии',
    empty: 'Пока пусто. Напишите первым, что думаете о главе.',
    add: 'Оставить комментарий',
    note: 'Регистрация не нужна. В форме выберите номер этой главы. Комментарий не появляется мгновенно: сначала проверка от спама, обычные комментарии выходят здесь в течение нескольких часов.',
    reader: 'Читатель',
  },
  en: {
    title: 'Comments',
    empty: 'Nothing here yet. Be the first to say what you think of this chapter.',
    add: 'Leave a comment',
    note: 'No account needed. In the form, choose this chapter number. Comments do not appear instantly: they are checked for spam first, and ordinary comments appear here within a few hours.',
    reader: 'Reader',
  },
};

export default function ChapterComments({ chapter, lang }) {
  const c = COPY[lang] || COPY.ru;
  const list = (Array.isArray(comments) ? comments : [])
    .filter((item) => item && item.chapter === chapter && typeof item.text === 'string' && item.text.trim());
  return (
    <section className="chapter-comments" aria-label={c.title}>
      <h3>{c.title} ({list.length})</h3>
      {list.length === 0 ? (
        <p className="chapter-comments-empty">{c.empty}</p>
      ) : (
        <div className="chapter-comments-list">
          {list.map((item) => (
            <article className="chapter-comment" key={item.id}>
              <p className="chapter-comment-meta">
                <strong>{item.readerName || c.reader}</strong>
                {item.date ? <span> · {item.date}</span> : null}
              </p>
              {item.text.split(/\n{2,}/).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </article>
          ))}
        </div>
      )}
      <p className="chapter-comments-add">
        <a className="nav-btn accent" href={CHAPTER_COMMENTS_FORM_URL} target="_blank" rel="noopener noreferrer">{c.add}</a>
      </p>
      <p className="chapter-comments-note">{c.note}</p>
    </section>
  );
}
