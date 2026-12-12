import './connections.css';

// Relations only as already published in the site lore and character cards.
// Late-chapter turns (Atysh, Utmysh, the arena) are deliberately left out.
const COPY = {
  ru: {
    title: 'Связи персонажей',
    intro: 'Кто с кем связан в начале истории — только по опубликованному лору и карточкам персонажей, без поздних поворотов. Нажмите имя, чтобы открыть карточку.',
    groups: [
      ['Пятеро друзей с Земли', 'Они попали в увядающий мир вместе и держатся друг за друга: стратег, маг молний, организатор, механик и боец-медик.', [['sasha','Саша'],['anar','Анар'],['yura','Юра'],['zhenya','Женя'],['ravan','Раван']]],
      ['Авоту и его прошлое', 'Авоту — один из двенадцати учеников Сиваруса, наделённых осколками его силы. Биотрикс осталась в его памяти теплом и доверием, а её гибель — раной, из-за которой чёрное пламя больше не греет.', [['avotu','Авоту'],['sivarus','Сиварус'],['biotrix','Биотрикс']]],
      ['Агдаш', 'Городом правит король Агшам. В Гильдии Механиков мастер Бранн сталкивается с земной механикой Жени, а Саша становится голосом группы во дворце.', [['agsham','Агшам'],['brann','Бранн'],['zhenya','Женя'],['sasha','Саша'],['stephanie','Стефани']]],
      ['За стенами', 'Организованные демоны Захана сражаются с тварями из порталов. Кирах, демон Захана, рядом с Яшилом учится выбирать не разрушение, а защиту; тихая доброта Яшила меняет также Ренэ и Джанавара.', [['zahan','Захан'],['kirah','Кирах'],['yashil','Яшил'],['rene','Ренэ'],['djanavar','Джанавар']]],
    ],
    contents: '← К оглавлению', characters: 'Все персонажи',
  },
  en: {
    title: 'Character connections',
    intro: 'Who is connected to whom at the start of the story — only from the published lore and character cards, with no late twists. Tap a name to open the card.',
    groups: [
      ['The five friends from Earth', 'They entered the fading world together and hold on to each other: a strategist, a lightning mage, an organizer, a mechanic and a fighter-medic.', [['sasha','Sasha'],['anar','Anar'],['yura','Yura'],['zhenya','Zhenya'],['ravan','Ravan']]],
      ['Avotu and his past', 'Avotu is one of the twelve disciples of Sivarus, endowed with shards of his power. Biotrix remains in his memory as warmth and trust, and her death is the wound that stopped his black flame from giving warmth.', [['avotu','Avotu'],['sivarus','Sivarus'],['biotrix','Biotrix']]],
      ['Agdash', 'King Agsham rules the city. In the Mechanics Guild, Master Brann meets Zhenya’s Earth engineering, while Sasha becomes the group’s voice at the palace.', [['agsham','Agsham'],['brann','Brann'],['zhenya','Zhenya'],['sasha','Sasha'],['stephanie','Stefani']]],
      ['Beyond the walls', 'Zakhan’s organized demons fight the creatures from the portals. Kirakh, a demon of Zakhan, learns beside Yashil to choose protection over destruction; Yashil’s quiet kindness also changes Rene and Djanavar.', [['zahan','Zakhan'],['kirah','Kirakh'],['yashil','Yashil'],['rene','Rene'],['djanavar','Djanavar']]],
    ],
    contents: '← To Contents', characters: 'All characters',
  },
};

export default function Connections({ lang, onHome, onCharacters, onCharacter }) {
  const c = COPY[lang] || COPY.ru;
  return (
    <section className="book-content connections">
      <h1 className="chapter-title">{c.title}</h1>
      <p className="home-description">{c.intro}</p>
      <div className="connections-list">
        {c.groups.map(([title, text, people]) => (
          <article className="connections-group" key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
            <div className="connections-people">
              {people.map(([id, name]) => (
                <button type="button" key={id} onClick={() => onCharacter(id)}>{name}</button>
              ))}
            </div>
          </article>
        ))}
      </div>
      <div className="nav-buttons connections-actions">
        <button onClick={onHome} className="nav-btn">{c.contents}</button>
        <button onClick={onCharacters} className="nav-btn accent">{c.characters}</button>
      </div>
    </section>
  );
}
