import { Link, useSearchParams } from 'react-router-dom';
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { useDecks } from './controller/useDecks';
import { collect, remaining, type Deck, type Word } from './lib/decks';
import { Study } from './Study';
import './Decks.css';

type Action =
  | { kind: 'add'; words: Word[] }
  | { kind: 'manual'; deck: Deck }
  | { kind: 'rename'; deck: Deck }
  | { kind: 'delete'; deck: Deck }
  | { kind: 'remove'; deck: Deck; index: number };
type Props = {
  teacher: boolean;
  owner: string;
  speak: (term: string) => void;
  favorites: Word[];
  catalog: (add: (words: Word[]) => void) => ReactNode;
};
export function Decks({ teacher, owner, speak, favorites, catalog }: Props) {
  const { decks, busy, ready, error, save, setError, retry } = useDecks(owner);
  const [params] = useSearchParams();
  const [page, setPage] = useState(params.has('sets') ? 'sets' : 'catalog');
  const [order, setOrder] = useState<number[] | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState('');
  const [last, setLast] = useState('');
  const [target, setTarget] = useState('');
  const [name, setName] = useState('');
  const [term, setTerm] = useState('');
  const [translation, setTranslation] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const deck = decks.find((d) => d.id === page);
  const pending = deck ? remaining(deck.cards) : [];
  const count = decks.reduce((sum, d) => sum + d.cards.length, 0);
  function navigate(id: string, next: number[] | null = null) {
    if (decks.some((d) => d.id === id)) setLast(id);
    setPage(id);
    setOrder(next);
    setNote('');
    setError('');
    requestAnimationFrame(() =>
      (next ? top.current?.querySelector('.wd-study') : top.current)?.scrollIntoView({
        block: 'start',
        behavior: 'instant',
      }),
    );
  }
  function show(a: Action) {
    setAction(a);
    setNote('');
    setError('');
    setTarget(
      a.kind === 'add' && a.words.length
        ? deck?.id || decks.find((d) => d.id === last)?.id || decks[0]?.id || ''
        : '',
    );
    setName(a.kind === 'rename' ? a.deck.name : '');
    setTerm('');
    setTranslation('');
  }
  useEffect(() => {
    if (action) dialog.current?.showModal();
  }, [action]);
  function dismiss() {
    dialog.current?.close();
    setAction(null);
    setError('');
  }
  async function submit() {
    if (!action || busy) return;
    if (action.kind === 'delete') {
      if (await save(action.deck, true)) {
        dismiss();
        navigate('sets');
      }
      return;
    }
    let updated: Deck;
    if (action.kind === 'add' || action.kind === 'manual') {
      const words = action.kind === 'manual' ? [{ term, translation }] : action.words;
      const chosen = action.kind === 'manual' ? action.deck : decks.find((d) => d.id === target);
      const base = chosen ?? { name: name.trim(), cards: [], revision: 0, id: crypto.randomUUID() };
      if (!base.name) {
        setError('Напиши название набора.');
        return;
      }
      const cards = collect(base.cards, words);
      if (words.length && cards.length === base.cards.length) {
        setError('Такая карточка уже есть в наборе.');
        return;
      }
      updated = { ...base, cards };
    } else if (action.kind === 'remove')
      updated = { ...action.deck, cards: action.deck.cards.filter((_, i) => i !== action.index) };
    else updated = { ...action.deck, name: name.trim() };
    if (!updated.name) {
      setError('Напиши название набора.');
      return;
    }
    if (await save(updated)) {
      setLast(updated.id);
      dismiss();
      if (action.kind === 'add' && !action.words.length) navigate(updated.id);
      else if (action.kind === 'add' || action.kind === 'manual')
        setNote('Сохранено в «' + updated.name + '»');
    }
  }
  const message = error && (
    <p role="alert" className="wd-error">
      {error}
    </p>
  );
  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(''), 4500);
    return () => clearTimeout(timer);
  }, [note]);
  const create = () => show({ kind: 'add', words: [] });
  const add = (words: Word[]) => {
    if (ready && !busy) show({ kind: 'add', words });
    else document.getElementById('deck-tabs')?.scrollIntoView();
  };
  return (
    <>
      <div className="wd" id="deck-tabs" ref={top}>
        <div className="wd-row wd-tabs">
          <button
            aria-pressed={page === 'catalog'}
            disabled={busy && ready}
            onClick={() => navigate('catalog')}
          >
            Словарь
          </button>
          <button
            aria-pressed={page !== 'catalog'}
            disabled={busy && ready}
            onClick={() => navigate('sets')}
          >
            Мои карточки · {count}
          </button>
          <button className="wd-primary" disabled={busy || !ready} onClick={create}>
            ＋ Новый набор
          </button>
        </div>
        {owner === 'guest' && (
          <small>
            Наборы сохраняются в этом браузере. Для доступа с других устройств войди в кабинет перед
            созданием набора.
          </small>
        )}
        {!action && message}
        {!ready && !busy && <button onClick={retry}>Загрузить наборы ещё раз</button>}
        {busy && !ready && <p role="status">Загружаю наборы…</p>}
        {note && (
          <p role="status" className="wd-toast">
            {note} <button onClick={() => navigate('sets')}>К наборам →</button>
          </p>
        )}
        {page === 'sets' && ready && (
          <>
            <div className="wd-row">
              <h2>Мои наборы</h2>
              {favorites.length > 0 && (
                <button onClick={() => add(favorites)}>
                  Добавить из избранного ({favorites.length})
                </button>
              )}
            </div>
            {!decks.length && (
              <div className="wd-empty">
                <h2>Собери первый набор</h2>
                <p>Выбери слово в словаре и нажми «＋» или создай набор и впиши свои слова.</p>
                <button className="wd-primary" onClick={() => navigate('catalog')}>
                  Выбрать слова →
                </button>
              </div>
            )}
            <div className="wd-grid">
              {decks.map((d) => {
                const known = d.cards.length - remaining(d.cards).length;
                return (
                  <button key={d.id} className="wd-tile" onClick={() => navigate(d.id)}>
                    <small>Карточек · {d.cards.length}</small>
                    <strong>{d.name}</strong>
                    <progress value={known} max={d.cards.length || 1} />
                    <span>
                      Знаю {known} из {d.cards.length} →
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
        {deck &&
          (order ? (
            <Study
              deck={deck}
              order={order}
              speak={speak}
              busy={busy}
              save={save}
              close={() => navigate(deck.id)}
            />
          ) : (
            <>
              <div className="wd-row">
                <button onClick={() => navigate('sets')}>‹ Все наборы</button>
                <button onClick={() => show({ kind: 'rename', deck })}>Переименовать</button>
                <button onClick={() => show({ kind: 'delete', deck })}>Удалить набор</button>
              </div>
              <h2>{deck.name}</h2>
              {teacher && deck.cards.length > 0 && (
                <Link className="wd-assign" to={'/teacher?deck=' + deck.id}>
                  Назначить на дом →
                </Link>
              )}
              <div className="wd-row">
                <button
                  className="wd-primary"
                  disabled={!deck.cards.length}
                  onClick={() =>
                    navigate(
                      deck.id,
                      deck.cards.map((_, i) => i),
                    )
                  }
                >
                  Учить все ({deck.cards.length})
                </button>
                <button disabled={!pending.length} onClick={() => navigate(deck.id, pending)}>
                  Повторить ({pending.length})
                </button>
                <button onClick={() => show({ kind: 'manual', deck })}>＋ Своё слово</button>
                <button onClick={() => navigate('catalog')}>К словарю →</button>
              </div>
              {deck.cards.length === 0 && (
                <p>Добавь своё слово и перевод или выбери слова в словаре.</p>
              )}
              {deck.cards.map((c, i) => (
                <div className="wd-line" key={i}>
                  <strong lang="en">{c.term}</strong>
                  <span>{c.translation}</span>
                  <small>{c.known ? '✓ Знаю' : 'Повторить'}</small>
                  <button
                    aria-label={'Убрать ' + c.term}
                    onClick={() => show({ kind: 'remove', deck, index: i })}
                  >
                    ×
                  </button>
                </div>
              ))}
            </>
          ))}
      </div>
      <div hidden={page !== 'catalog'}>{catalog(add)}</div>
      {action && (
        <dialog
          className="wd wd-modal"
          ref={dialog}
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) dismiss();
          }}
          aria-labelledby="deck-title"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <h2 id="deck-title">
              {action.kind === 'delete'
                ? 'Удалить набор «' + action.deck.name + '»?'
                : action.kind === 'remove'
                  ? 'Убрать «' + action.deck.cards[action.index].term + '» из набора?'
                  : action.kind === 'manual'
                    ? 'Своя карточка'
                    : action.kind === 'rename'
                      ? 'Название набора'
                      : action.words.length
                        ? 'Добавить в набор'
                        : 'Новый набор'}
            </h2>
            {action.kind === 'delete' && (
              <p>Все карточки этого набора и их прогресс будут удалены.</p>
            )}
            {action.kind === 'add' && action.words.length > 0 && (
              <>
                <p>
                  {action.words.length === 1
                    ? action.words[0].term + ' — ' + action.words[0].translation
                    : 'Карточек для добавления — ' + action.words.length}
                </p>
                {decks.length > 0 && (
                  <label>
                    Выбери набор
                    <select value={target} onChange={(e) => setTarget(e.target.value)}>
                      {decks.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                      <option value="">＋ Создать новый набор</option>
                    </select>
                  </label>
                )}
              </>
            )}
            {(action.kind === 'rename' || (action.kind === 'add' && !target)) && (
              <label>
                Название набора
                <input
                  required
                  maxLength={60}
                  placeholder="Например, Мои путешествия"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            {action.kind === 'manual' && (
              <>
                <label>
                  Слово или фраза
                  <input
                    required
                    maxLength={140}
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                  />
                </label>
                <label>
                  Перевод
                  <input
                    required
                    maxLength={240}
                    value={translation}
                    onChange={(e) => setTranslation(e.target.value)}
                  />
                </label>
              </>
            )}
            {message}
            <div className="wd-row">
              <button type="button" disabled={busy} onClick={dismiss}>
                Отмена
              </button>
              <button type="submit" className="wd-primary" disabled={busy}>
                {busy
                  ? 'Сохраняю…'
                  : action.kind === 'delete' || action.kind === 'remove'
                    ? 'Удалить'
                    : 'Сохранить'}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
