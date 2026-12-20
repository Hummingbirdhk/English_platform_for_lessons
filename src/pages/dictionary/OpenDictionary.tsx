import type { Word } from './lib/decks';
import { ToriCard } from './ToriCard';
import { useEffect, useState } from 'react';
import { lookup } from './lib/lookup';

export function OpenDictionary({ term, add }: { term: string; add: (words: Word[]) => void }) {
  const [state, setState] = useState<
    Awaited<ReturnType<typeof lookup>> | 'idle' | 'loading' | 'error'
  >('idle');
  const [request, setRequest] = useState(0);
  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    lookup(term, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setState(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setState('error');
      });
    return () => controller.abort();
  }, [request, term]);
  if (!/^[a-z][a-z'-]*( [a-z][a-z'-]*){0,7}$/.test(term) || term.length > 80) return null;
  const article =
    'https://en.wiktionary.org/wiki/' + encodeURIComponent(term.replaceAll(' ', '_')) + '#English';
  return (
    <section className="dictionary-online" aria-live="polite">
      {typeof state === 'string' || !state ? (
        <button
          className="dictionary-filter active"
          type="button"
          disabled={state === 'loading'}
          onClick={() => {
            setState('loading');
            setRequest((n) => n + 1);
          }}
        >
          {state === 'loading'
            ? 'Ищу…'
            : state === 'error'
              ? 'Повторить поиск'
              : 'Найти «' + term + '» в открытом словаре'}
        </button>
      ) : (
        <strong lang="en">{term}</strong>
      )}
      {state === 'idle' && (
        <small>
          Слово или фраза отправится в FreeDictionaryAPI.com, при необходимости — в
          dictionaryapi.dev.
        </small>
      )}
      {state === 'error' && (
        <p>Онлайн-словарь сейчас недоступен. Поиск по темам продолжает работать.</p>
      )}
      {state === null && <p>Такой записи нет. Попробуй начальную форму слова.</p>}
      {state && typeof state === 'object' && (
        <>
          {state.items.map((item, index) => (
            <div key={index} lang="en">
              <small>
                {item.part} {item.ipa}
              </small>
              {item.ru && <b lang="ru">{item.ru}</b>}
              <p>{item.definition}</p>
              {item.example && <em>{item.example}</em>}
              {item.ru && (
                <button
                  className="dictionary-filter"
                  onClick={() =>
                    add([
                      {
                        term,
                        translation: item.ru,
                        example: item.example ? { en: item.example } : undefined,
                        source: state.source,
                      },
                    ])
                  }
                >
                  ＋ В набор
                </button>
              )}
            </div>
          ))}
          <small>
            Выдержки из{' '}
            <a href={article} target="_blank" rel="noreferrer">
              Wiktionary
            </a>{' '}
            ·{' '}
            <a href={'https://' + state.source} target="_blank" rel="noreferrer">
              {state.source}
            </a>{' '}
            ·{' '}
            <a
              href={
                'https://creativecommons.org/licenses/by-sa/' +
                (state.source === 'dictionaryapi.dev' ? '3.0' : '4.0') +
                '/'
              }
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA
            </a>
          </small>
        </>
      )}
      <ToriCard add={add} key={term} term={term} />
    </section>
  );
}
