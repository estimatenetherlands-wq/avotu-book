import { useMemo, useState } from 'react';
import './glossary.css';

// Terms are deliberately limited to facts already published in the site
// lore (public/content/{ru,en}/lore.json), so the glossary helps a new
// reader without spoiling later chapters or inventing new canon.
const TERMS = {
  ru: [
    ['Агдаш', 'Город, в реалиях которого пятеро друзей с Земли начинают находить своё место.'],
    ['Гидроли', 'Раса прозрачных человекоподобных существ из желеобразной водоподобной материи. Их истинное царство скрыто глубоко под водой, но многие живут и на суше.'],
    ['Демоны Захана', 'Жестокие, но организованные демоны под предводительством Захана. Они противостоят тварям, приходящим из порталов.'],
    ['Клинок Природы', 'Меч Авоту. Когда он обнажён, металл впитывает силу окружающей среды и усиливает владельца в зависимости от того, где происходит бой.'],
    ['Мана', 'Запас магической силы. У каждого он свой: у кого-то больше, у кого-то меньше, у многих маны нет вообще. Как мышцу, запас можно тренировать и увеличивать.'],
    ['Мелкие разрывы', 'Небольшие разрывы, которые, в отличие от больших портальных воронок, можно закрыть физически.'],
    ['Огненные эльфы', 'Народ Авоту. У самого Авоту красная кожа, а вместо волос — живое чёрное пламя.'],
    ['Первый большой разрыв', 'Разрыв небес восемь лет назад. Из разрывов хлынули монстры, разрушившие цивилизацию; от земель остались руины и пепел.'],
    ['Портальные воронки', 'Живые расширяющиеся раны в ткани реальности. Они поглощают ману: заклинание в портал рассеивается или помогает ему расшириться, поэтому классической магией их практически невозможно закрыть.'],
    ['Пустоши', 'Руины и пепел, оставшиеся от мира после катастрофы. По ним бродят локальные чудовища.'],
    ['Разрывы реальности', 'Раны в ткани реальности, из которых в увядающий мир лезут твари иных миров.'],
    ['Сиварус и двенадцать учеников', 'Сиварус — легендарный маг древности. У него было двенадцать учеников, наделённых осколками его колоссальной силы; один из них — Авоту.'],
    ['Чужаки', 'Александр, Анар, Юрий, Евгений и Раван — пятеро лучших друзей с Земли, попавшие в мир Авоту прямо из своего прошлого дома.'],
  ],
  en: [
    ['Agdash', 'The city in whose realities the five friends from Earth begin to find their place.'],
    ['Blade of Nature', 'Avotu’s sword. When unsheathed, its metal absorbs the energy of the environment and strengthens him depending on where the battle takes place.'],
    ['Fire elves', 'Avotu’s people. Avotu himself has red skin, and living black flame instead of hair.'],
    ['First great rupture', 'The rupture of the heavens eight years ago. Monsters flooded out and destroyed civilization, leaving ruins and ash.'],
    ['Hydroli', 'A race of transparent humanoid beings made of jelly-like, water-like matter. Their true kingdom is hidden deep underwater, though many live on land.'],
    ['Mana', 'A pool of magical strength. It differs for everyone: some have more, some less, and many have none. Like a muscle, it can be trained and expanded.'],
    ['Portal vortexes', 'Living, expanding wounds in the fabric of reality. They consume mana: a spell cast into one dissipates or helps it expand, so classical magic can virtually never close them.'],
    ['Rifts in reality', 'Wounds in the fabric of reality through which creatures from other worlds crawl into the fading world.'],
    ['Sivarus and the twelve disciples', 'Sivarus is a legendary mage of antiquity. He had twelve disciples endowed with shards of his colossal power; Avotu is one of them.'],
    ['Small rifts', 'Smaller rifts that, unlike the great portal vortexes, can be physically closed.'],
    ['The Strangers', 'Alexander, Anar, Yuri, Evgeniy and Ravan — five best friends from Earth who entered Avotu’s world straight from their former home.'],
    ['The wastes', 'The ruins and ash left of the world after the catastrophe, roamed by local monsters.'],
    ['Zakhan’s demons', 'Cruel but organized demons led by Zakhan, opposed to the creatures coming through the portals.'],
  ],
};

// Russian inflection: searching «мана» must also find «поглощают ману»
// (live 2026-12-10 RU gave 1 hit, EN mana 2; no term was missing).
function stem(word) {
  const w = word.replace(/ё/g, 'е');
  return w.length > 3 ? w.replace(/(ого|ому|ыми|ой|ою|ов|ам|ах|а|у|ы|е|и|о|я|ю)$/, '') : w;
}
function matches(query, text) {
  if (text.includes(query)) return true;
  const q = stem(query);
  return q.length >= 3 && (text.match(/[a-zа-я]+/g) || []).some(w => stem(w) === q);
}

export default function Glossary({ lang, onHome, onLore }) {
  const [query, setQuery] = useState('');
  const ru = lang === 'ru';
  const terms = useMemo(() => {
    const q = query.trim().toLocaleLowerCase(ru ? 'ru-RU' : 'en-US');
    if (!q) return TERMS[lang];
    return TERMS[lang].filter(([term, text]) =>
      matches(q, `${term} ${text}`.toLocaleLowerCase(ru ? 'ru-RU' : 'en-US')));
  }, [lang, query, ru]);

  return (
    <section className="book-content glossary">
      <h1 className="chapter-title">{ru ? 'Глоссарий' : 'Glossary'}</h1>
      <p className="home-description">
        {ru
          ? 'Коротко о словах увядающего мира — без спойлеров дальше уже опубликованного лора.'
          : 'The fading world in short — with no spoilers beyond the lore already published here.'}
      </p>
      <label className="glossary-search">
        <span>{ru ? 'Найти термин' : 'Find a term'}</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={ru ? 'Например: мана' : 'For example: mana'}
          autoComplete="off"
        />
      </label>
      <p className="glossary-count" aria-live="polite">
        {ru ? `Показано терминов: ${terms.length}` : `Terms shown: ${terms.length}`}
      </p>
      {terms.length > 0 ? (
        <dl className="glossary-list">
          {terms.map(([term, text]) => (
            <div className="glossary-item" key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="glossary-empty">
          {ru ? 'Такого термина пока нет. Попробуйте другое слово.' : 'No such term yet. Try another word.'}
        </p>
      )}
      <div className="nav-buttons">
        <button onClick={onHome} className="nav-btn">{ru ? '← К оглавлению' : '← To Contents'}</button>
        <button onClick={onLore} className="nav-btn accent">{ru ? 'Читать лор' : 'Read the lore'}</button>
      </div>
    </section>
  );
}
