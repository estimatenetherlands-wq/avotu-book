import './how-to-read.css';

const COPY = {
  ru: {
    title: 'Как читать и слушать',
    intro: 'Avotu — тёмное фэнтези о мире, где восемь лет назад впервые раскололось небо. На сайте все 28 глав бесплатно, на русском и английском. Регистрация не нужна.',
    cards: [
      ['С чего начать', 'С первой главы. Дальше сайт сам предложит следующую главу, а на главной появится «Продолжить чтение» — место сохраняется только на вашем устройстве.'],
      ['Слушать', 'Озвучка с музыкой есть в английской версии каждой главы: откройте главу по-английски и нажмите «Listen to Chapter». Голоса сгенерированы ИИ.'],
      ['Удобно с телефона', 'В главе можно изменить размер шрифта кнопками A− и A+ и включить спокойную сепию кнопкой ◐.'],
      ['Английский по книге', 'Avotu Learn переводит слово по клику, показывает другие значения, сохраняет личный словарь и карточки повторения.'],
      ['Если потерялись в мире', 'Загляните в лор, карточки персонажей и глоссарий — там коротко и без лишних спойлеров.'],
      ['Честно об ИИ', 'Сюжет и герои — автора, Mays. ИИ помогает с редактурой, переводом, озвучкой и публикациями.'],
    ],
    start: 'Читать главу 1',
    contents: '← К оглавлению',
    learn: 'Avotu Learn',
  },
  en: {
    title: 'How to read and listen',
    intro: 'AVOTU is dark fantasy about a world whose sky first split open eight years ago. All 28 chapters are free here, in English and Russian. No account needed.',
    cards: [
      ['Where to start', 'With chapter one. The site then offers the next chapter, and “Continue reading” appears on the home page — your place is saved only on your device.'],
      ['Listen', 'Every chapter has English narration with music: open a chapter and press “Listen to Chapter”. The voices are AI-generated.'],
      ['Comfortable on a phone', 'Inside a chapter you can change the font size with A− and A+ and switch to calm sepia with ◐.'],
      ['Learn English with the book', 'Avotu Learn translates a word on click, shows its other senses, and keeps your dictionary and review flashcards.'],
      ['If the world gets confusing', 'Try the lore, character cards and glossary — short, and without unnecessary spoilers.'],
      ['Honest about AI', 'The plot and characters are the author’s, Mays. AI helps with editing, translation, narration and publishing.'],
    ],
    start: 'Read chapter 1',
    contents: '← To Contents',
    learn: 'Avotu Learn',
  },
};

export default function HowToRead({ lang, onHome, onStart }) {
  const c = COPY[lang] || COPY.ru;
  return (
    <section className="book-content how-to-read">
      <h1 className="chapter-title">{c.title}</h1>
      <p className="home-description">{c.intro}</p>
      <div className="how-grid">
        {c.cards.map(([title, text]) => (
          <article className="how-card" key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <div className="nav-buttons how-actions">
        <button onClick={onStart} className="nav-btn accent">{c.start} →</button>
        <a className="nav-btn how-link" href="/learn.html">{c.learn}</a>
        <button onClick={onHome} className="nav-btn">{c.contents}</button>
      </div>
    </section>
  );
}
