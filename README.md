# Avotu — Хроники Увядающего Мира

Сайт тёмного фэнтези-романа **Avotu**: https://avotu-book.vercel.app/

27 глав на русском и английском, озвучка глав 1–24, галерея персонажей, лор мира и страница **Avotu Learn** для изучения английского по тексту книги.

## Структура

- `src/App.jsx` — основной сайт книги (главы, персонажи, лор, комикс)
- `src/LearnApp.jsx` — Avotu Learn (`learn.html`)
- `public/content/{ru,en}/` — тексты глав, `book_index.json`, `characters.json`, `lore.json` в JSON
- `public/audio/{ru,en}/` — озвучка глав (`chapter-N.mp3`)
- `public/characters/` — референсы и аватары персонажей
- `api/tts.js` — серверная озвучка (Edge TTS)
- `scripts/` — скрипты генерации аудио глав
- `dataset/` — датасет изображений Авоту для генерации артов

## Разработка

```bash
npm install
npm run dev     # локальный сервер
npm run build   # сборка в dist/
npm run lint
```

## Публикация новой главы

1. Добавить `public/content/ru/chapter-N.json` и `public/content/en/chapter-N.json` (`{ "title": "...", "paragraphs": [...] }`).
2. Добавить главу в оба `book_index.json` — название должно совпадать с названием внутри файла главы.
3. Положить озвучку в `public/audio/{ru,en}/chapter-N.mp3` и поднять `LAST_AUDIO_CHAPTER` в `src/App.jsx`.
4. Добавить главу в `public/sitemap.xml`.

Деплой — Vercel, автоматически из ветки `main`. Маршруты глав вида `/chapter/N` обслуживаются через `vercel.json`.
