import './timeline.css';

// Only facts already published in the site lore/glossary, in order.
// No invented dates and no spoilers from later chapters: the single
// dated point in canon here is the first rupture, eight years ago.
const COPY = {
  ru: {
    title: 'Таймлайн мира',
    intro: 'Увядающий мир по порядку — только то, что уже есть в лоре, без спойлеров поздних глав.',
    items: [
      ['Древность', 'Сиварус и двенадцать учеников', 'Легендарный маг Сиварус наделил двенадцать учеников осколками своей колоссальной силы. Один из них — Авоту, огненный эльф с красной кожей и живым чёрным пламенем вместо волос.'],
      ['Восемь лет назад', 'Первый большой разрыв', 'Небо раскололось в первый раз. Из разрывов хлынули монстры, и цивилизация была разрушена; от земель остались руины и пепел.'],
      ['После катастрофы', 'Порталы, которые нельзя закрыть магией', 'Портальные воронки поглощают ману: заклинание в портал рассеивается или помогает ему расшириться. Физически закрыть можно только мелкие разрывы. По пустошам бродят локальные чудовища, а организованные демоны Захана противостоят тварям из порталов.'],
      ['Начало книги', 'Пятеро друзей с Земли', 'Александр, Анар, Юрий, Евгений и Раван попадают в мир Авоту прямо из своего прошлого дома и начинают находить своё место в реалиях Агдаша. Дальше — сама книга.'],
    ],
    contents: '← К оглавлению', lore: 'Читать лор',
  },
  en: {
    title: 'Timeline',
    intro: 'The fading world in order — only what the lore already says, with no spoilers from later chapters.',
    items: [
      ['Antiquity', 'Sivarus and the twelve disciples', 'The legendary mage Sivarus endowed twelve disciples with shards of his colossal power. One of them is Avotu, a fire elf with red skin and living black flame instead of hair.'],
      ['Eight years ago', 'The first great rupture', 'The sky split open for the first time. Monsters flooded through the rifts and civilization was destroyed, leaving ruins and ash.'],
      ['After the catastrophe', 'Portals magic cannot close', 'Portal vortexes consume mana: a spell cast into one dissipates or helps it expand. Only small rifts can be physically closed. Local monsters roam the wastes, while Zakhan’s organized demons oppose the creatures from the portals.'],
      ['Where the book begins', 'Five friends from Earth', 'Alexander, Anar, Yuri, Evgeniy and Ravan enter Avotu’s world straight from their former home and begin to find their place in the realities of Agdash. The rest is the book itself.'],
    ],
    contents: '← To Contents', lore: 'Read the lore',
  },
};

export default function Timeline({ lang, onHome, onLore }) {
  const c = COPY[lang] || COPY.ru;
  return (
    <section className="book-content timeline">
      <h1 className="chapter-title">{c.title}</h1>
      <p className="home-description">{c.intro}</p>
      <ol className="timeline-list">
        {c.items.map(([when, title, text]) => (
          <li className="timeline-item" key={title}>
            <p className="timeline-when">{when}</p>
            <h2>{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <div className="nav-buttons timeline-actions">
        <button onClick={onHome} className="nav-btn">{c.contents}</button>
        <button onClick={onLore} className="nav-btn accent">{c.lore}</button>
      </div>
    </section>
  );
}
