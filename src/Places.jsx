import './places.css';

// Gazetteer companion to the approximate world map: the published chapters
// do not agree on exact directions and distances, so the map stays schematic.
const COPY = {
  ru: {
    title: 'Места увядающего мира',
    introBefore: 'Справочник мест из опубликованного лора и ранних глав, без поздних спойлеров. Он дополняет ',
    mapLink: 'примерную карту мира',
    introAfter: ': на ней отмечены основные локации, однако расстояния и направления между ними схематичны и не точны.',
    places: [
      ['Пепельные пустоши', 'Руины и пепел на месте погибшей цивилизации. Здесь бродят местные чудовища, а из разрывов реальности выходят твари иных миров; выживание стало роскошью.'],
      ['Катакомбы рухнувшего города', 'Тёмное укрытие под руинами, где пятеро друзей с Земли впервые прячутся от твари наверху. Название города книга не называет.'],
      ['Обсерватория Сиваруса', 'Разрушенное здание белого камня с полуобрушившимся куполом. Когда-то маги изучали здесь звёзды и ткань мироздания; в алтарном зале сохранилась фреска Биотрикс.'],
      ['Агдаш', 'Город за стенами из чёрного металла с рунами, где беженцы разных рас ищут убежища. Городом правит король Агшам, а вход сюда не бесплатный.'],
      ['Врата Жизни', 'Ворота Агдаша. Стража требует за вход еду, чистую воду или зелья — валюту выживания увядающего мира.'],
      ['Нижний ярус и Гильдия Механиков', 'Полуподвальные мастерские в вулканической скале. Гильдия строит механизмы на остаточной мане портальных кристаллов, и именно здесь Женя находит своё место.'],
      ['Королевский дворец Агдаша', 'Обсидиановый шпиль и лавовые рвы в центре города, тронный зал короля Агшама.'],
      ['Подводное царство гидроли', 'Истинное царство прозрачных гидроли скрыто глубоко под водой, куда не достаёт магия порталов. Многие гидроли при этом мирно живут и на суше.'],
    ],
    contents: '← К оглавлению', lore: 'Лор мира',
  },
  en: {
    title: 'Places of the fading world',
    introBefore: 'A gazetteer from the published lore and early chapters, with no late spoilers. It complements the ',
    mapLink: 'approximate world map',
    introAfter: ': the main locations are marked there, but the distances and directions between them are schematic and not exact.',
    places: [
      ['The ash wastes', 'Ruins and ash where civilization stood. Local monsters roam here, creatures from other worlds crawl out of the rifts in reality, and survival has become a luxury.'],
      ['Catacombs of a fallen city', 'A dark shelter under the ruins where the five friends from Earth first hide from the creature above. The book never names the city.'],
      ['The Observatory of Sivarus', 'A ruined white-stone building with a half-collapsed dome. Mages once studied the stars and the fabric of creation here; a fresco of Biotrix survives in the altar hall.'],
      ['Agdash', 'A city behind black-metal walls carved with runes, where refugees of many races seek shelter. King Agsham rules it, and entry is not free.'],
      ['The Gates of Life', 'The gates of Agdash. The guard demands food, clean water or potions for entry — the currency of survival in the fading world.'],
      ['The Lower Tier and the Mechanics Guild', 'Half-buried workshops cut into volcanic rock. The Guild builds machines powered by the residual mana of portal crystals, and this is where Zhenya finds his place.'],
      ['The royal palace of Agdash', 'An obsidian spire and lava moats at the centre of the city, the throne hall of King Agsham.'],
      ['The underwater kingdom of the Hydroli', 'The true kingdom of the transparent Hydroli is hidden deep underwater, beyond the reach of portal magic. Many of them still live peacefully on land.'],
    ],
    contents: '← To Contents', lore: 'World lore',
  },
};

export default function Places({ lang, onHome, onLore }) {
  const c = COPY[lang] || COPY.ru;
  return (
    <section className="book-content places">
      <h1 className="chapter-title">{c.title}</h1>
      <p className="home-description">
        {c.introBefore}
        <a
          href={lang === 'en' ? '/map?lang=en' : '/map'}
          style={{ color: 'var(--lightning)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
        >
          {c.mapLink}
        </a>
        {c.introAfter}
      </p>
      <div className="places-list">
        {c.places.map(([title, text]) => (
          <article className="places-card" key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <div className="nav-buttons places-actions">
        <button onClick={onHome} className="nav-btn">{c.contents}</button>
        <button onClick={onLore} className="nav-btn accent">{c.lore}</button>
      </div>
    </section>
  );
}
