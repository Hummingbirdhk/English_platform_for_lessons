import { useEffect, useState } from 'react';
import { grade, remaining, shuffle, type Deck } from './lib/decks';

type Props = {
  deck: Deck;
  order: number[];
  close: () => void;
  speak: (term: string) => void;
  busy: boolean;
  save?: (deck: Deck) => Promise<boolean>;
  onRate?: (index: number, known: boolean) => Promise<boolean>;
};
export function Study({ deck, order: initial, close, speak, busy, save, onRate }: Props) {
  const [order, setOrder] = useState(initial);
  const [pos, setPos] = useState(0);
  const [back, flip] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [misses, setMisses] = useState<number[]>([]);
  const index = order[pos];
  const card = deck.cards[index];
  function start(next: number[]) {
    setOrder(next);
    setPos(0);
    flip(false);
    setMisses([]);
  }
  async function rate(known: boolean) {
    if (!card || busy || !back) return;
    if (onRate) {
      if (!(await onRate(index, known))) return;
    } else if (
      save &&
      card.known !== known &&
      !(await save({ ...deck, cards: grade(deck.cards, index, known) }))
    )
      return;
    if (!known) setMisses((old) => [...old, index]);
    flip(false);
    setPos(pos + 1);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        document.querySelector('dialog[open],.mt-panel') ||
        e.repeat ||
        busy ||
        !card ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement
      )
        return;
      if (e.key === 'Escape') close();
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        flip((v) => !v);
      }
      if (back && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        void rate(e.key === 'ArrowRight');
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const frontEnglish = back === reverse;
  return (
    <section className="wd-study">
      <div className="wd-row">
        <button disabled={busy} onClick={close}>
          {onRate ? '‹ К заданиям' : '‹ К набору'}
        </button>
        <b>{deck.name}</b>
        <span>
          {Math.min(pos + 1, order.length)} / {order.length}
        </span>
      </div>
      <progress max={order.length} value={pos} aria-label="Пройдено в этом раунде" />
      {card ? (
        <>
          <div className="wd-row">
            <button
              disabled={busy}
              onClick={() => {
                setReverse(!reverse);
                flip(false);
              }}
            >
              {reverse ? 'RU → EN' : 'EN → RU'} ⇄
            </button>
            <button
              disabled={busy}
              onClick={() => {
                setOrder([...order.slice(0, pos), ...shuffle(order.slice(pos))]);
                flip(false);
              }}
            >
              Перемешать
            </button>
            {frontEnglish && 'speechSynthesis' in window && (
              <button onClick={() => speak(card.term)}>Слушать</button>
            )}
          </div>
          <button
            type="button"
            className={'wd-face' + (back ? ' wd-answer' : '')}
            disabled={busy}
            onClick={() => flip(!back)}
          >
            <small>{frontEnglish ? 'ENGLISH' : 'РУССКИЙ'}</small>
            <strong key={String(back)} lang={frontEnglish ? 'en' : 'ru'}>
              {frontEnglish ? card.term : card.translation}
            </strong>
            {back && <span>{frontEnglish ? card.translation : card.term}</span>}
            {back && card.example && (
              <span className="wd-example">
                <em lang="en">{card.example.en}</em>
                {card.example.ru}
              </span>
            )}
            <small>{back ? 'Вернуться к вопросу' : 'Нажми, чтобы проверить себя'}</small>
          </button>
          {back && card.source && (
            <small>
              {' '}
              <a
                href={
                  'https://en.wiktionary.org/wiki/' +
                  encodeURIComponent(card.term.replaceAll(' ', '_')) +
                  '#English'
                }
                target="_blank"
                rel="noreferrer"
              >
                Wiktionary
              </a>{' '}
              · {card.source} ·{' '}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY-SA 4.0
              </a>
            </small>
          )}
          <div className="wd-grades">
            <button disabled={!back || busy} onClick={() => void rate(false)}>
              ← Повторить
            </button>
            <button disabled={!back || busy} onClick={() => void rate(true)}>
              Знаю →
            </button>
          </div>
          <p className="wd-note" role="status">
            {busy
              ? 'Сохраняю…'
              : back
                ? 'Отметь, удалось ли вспомнить ответ.'
                : 'Вспомни ответ и переверни карточку.'}
          </p>
        </>
      ) : (
        <div className="wd-done" role="status">
          <small>ИТОГ РАУНДА</small>
          <h2>{misses.length ? 'Ещё немного практики!' : 'Все карточки пройдены!'}</h2>
          <p>
            Знаю — {order.length - misses.length} · Повторить — {misses.length}
          </p>
          {misses.length > 0 && (
            <button className="wd-primary" onClick={() => start(misses)}>
              Повторить сложные ({misses.length})
            </button>
          )}
          <button onClick={() => start(deck.cards.map((_, i) => i))}>Пройти весь набор</button>
          <p>Осталось выучить в наборе — {remaining(deck.cards).length}</p>
        </div>
      )}
    </section>
  );
}
