import './world-map.css';

const COPY = {
  ru: {
    title: 'Карта мира',
    alt: 'Примерная карта мира Avotu с основными локациями',
    caption: 'Примерная карта мира: отмечены основные локации. Карта схематична и приведена в уменьшенном масштабе.',
    open: 'Открыть карту в полном размере',
    contents: '← К оглавлению',
    lore: 'Лор мира',
  },
  en: {
    title: 'World Map',
    alt: 'Approximate map of the world of Avotu with the main locations',
    caption: 'An approximate map of the world with the main locations marked. The map is schematic and shown at a reduced scale.',
    open: 'Open the map full size',
    contents: '← To Contents',
    lore: 'World lore',
  },
};

export default function WorldMap({ lang, onHome, onLore }) {
  const c = COPY[lang] || COPY.ru;
  return (
    <section className="book-content world-map">
      <h1 className="chapter-title">{c.title}</h1>
      <figure className="world-map-figure">
        <a href="/world-map.svg" target="_blank" rel="noreferrer" title={c.open}>
          <img className="world-map-img" src="/world-map.svg" alt={c.alt} width="4096" height="2304" />
        </a>
        <figcaption className="world-map-caption">{c.caption}</figcaption>
      </figure>
      <div className="nav-buttons places-actions">
        <button onClick={onHome} className="nav-btn">{c.contents}</button>
        <button onClick={onLore} className="nav-btn accent">{c.lore}</button>
      </div>
    </section>
  );
}
