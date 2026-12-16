import { useMemo, useState } from 'react';
import { QUIZ_COPY, QUIZ_HEROES, QUIZ_QUESTIONS } from './quiz';
import './quiz.css';

function Quiz({ lang, onReadBook }) {
  const copy = QUIZ_COPY[lang];
  const [answers, setAnswers] = useState([]);
  const [copied, setCopied] = useState(false);

  const step = answers.length;
  const finished = step >= QUIZ_QUESTIONS.length;

  const result = useMemo(() => {
    if (!finished) return null;
    const scores = {};
    answers.forEach((hero) => {
      scores[hero] = (scores[hero] || 0) + 1;
    });
    // При равенстве побеждает тот, кого выбрали раньше.
    let best = answers[0];
    answers.forEach((hero) => {
      if ((scores[hero] || 0) > (scores[best] || 0)) best = hero;
    });
    return { id: best, ...QUIZ_HEROES[best][lang] };
  }, [answers, finished, lang]);

  const choose = (hero) => {
    setCopied(false);
    setAnswers((prev) => [...prev, hero]);
  };

  const back = () => setAnswers((prev) => prev.slice(0, -1));
  const retake = () => {
    setAnswers([]);
    setCopied(false);
  };

  const share = async () => {
    if (!result) return;
    // The language is always explicit: a bare /quiz would open in the
    // recipient's saved language, not the language of the shared text.
    const url = `https://avotu-book.vercel.app/quiz?lang=${lang === 'en' ? 'en' : 'ru'}`;
    const text = copy.shareText(result.name, result.role);
    if (navigator.share) {
      try {
        await navigator.share({ title: copy.title, text, url });
        return;
      } catch (err) {
        // The reader closed the share sheet: do not overwrite their clipboard.
        if (err?.name === 'AbortError') return;
        /* sharing failed for another reason — fall back to copying */
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (finished && result) {
    return (
      <section className="book-content quiz">
        <p className="quiz-kicker">{copy.title}</p>
        <h2 className="chapter-title quiz-result-name">
          {copy.resultTitle} {result.name}
        </h2>
        <p className="quiz-result-role">{result.role}</p>
        <p className="quiz-result-text">{result.text}</p>
        <div className="nav-buttons quiz-actions">
          <button type="button" onClick={share} className="nav-btn accent">
            {copied ? copy.copied : copy.share}
          </button>
          <button type="button" onClick={onReadBook} className="nav-btn">
            {copy.readBook}
          </button>
          <button type="button" onClick={retake} className="nav-btn">
            {copy.retake}
          </button>
        </div>
      </section>
    );
  }

  const current = QUIZ_QUESTIONS[step][lang];

  return (
    <section className="book-content quiz">
      <h2 className="chapter-title">{copy.title}</h2>
      {step === 0 && <p className="home-description">{copy.intro}</p>}
      <div className="quiz-progress" aria-hidden="true">
        <div
          className="quiz-progress-bar"
          style={{ width: `${(step / QUIZ_QUESTIONS.length) * 100}%` }}
        />
      </div>
      <p className="quiz-step">
        {copy.question} {step + 1} {copy.of} {QUIZ_QUESTIONS.length}
      </p>
      <h3 className="quiz-question">{current.question}</h3>
      <div className="quiz-answers">
        {current.answers.map((answer) => (
          <button
            key={answer.hero}
            type="button"
            className="quiz-answer"
            onClick={() => choose(answer.hero)}
          >
            {answer.text}
          </button>
        ))}
      </div>
      {step > 0 && (
        <div className="nav-buttons quiz-actions">
          <button type="button" onClick={back} className="nav-btn">
            {copy.back}
          </button>
        </div>
      )}
    </section>
  );
}

export default Quiz;
