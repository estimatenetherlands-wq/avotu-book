import { useEffect, useRef } from 'react';
import { INTERACTIVE_MAP_MARKUP } from './interactive-map-markup';
import { initInteractiveWorldMap } from './interactive-map-runtime';
import './interactive-map.css';
import './world-map.css';

const COPY = {
  ru: {
    title: 'Карта мира',
    caption: 'Примерная карта мира: отмечены основные локации. Карта схематична и приведена в уменьшенном масштабе.',
    contents: '← К оглавлению',
    lore: 'Лор мира',
  },
  en: {
    title: 'World Map',
    caption: 'An approximate map of the world with the main locations marked. The map is schematic and shown at a reduced scale.',
    contents: '← To Contents',
    lore: 'World lore',
  },
};

export default function WorldMap({ lang, onHome, onLore }) {
  const c = COPY[lang] || COPY.ru;
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return undefined;
    const cleanup = initInteractiveWorldMap();
    return cleanup;
  }, []);

  return (
    <section className="book-content world-map">
      <h1 className="chapter-title">{c.title}</h1>
      <p className="world-map-caption">{c.caption}</p>
      <div
        ref={mountRef}
        className="avotu-interactive-map"
        dangerouslySetInnerHTML={{ __html: INTERACTIVE_MAP_MARKUP }}
      />
      <div className="nav-buttons places-actions">
        <button onClick={onHome} className="nav-btn">{c.contents}</button>
        <button onClick={onLore} className="nav-btn accent">{c.lore}</button>
      </div>
    </section>
  );
}
