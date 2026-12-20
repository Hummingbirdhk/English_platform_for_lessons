import { useEffect, useState } from 'react';
import { cloudClient } from '../../../shared/config/cloud';
import { deckList, type Deck } from '../lib/decks';

const table = 'word_decks';
const key = 'victoria:guest-decks:v1';
export function useDecks(owner: string) {
  const guest = owner === 'guest';
  const [decks, setDecks] = useState<Deck[]>([]);
  const [busy, setBusy] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    if (!owner) return;
    async function load() {
      try {
        const rows = guest
          ? JSON.parse(localStorage.getItem(key) ?? '[]')
          : await cloudClient.select(table, 'select=id,name,cards,revision&order=created_at.asc');
        if (active) {
          setDecks(deckList.parse(rows));
          setReady(true);
          setError('');
        }
      } catch {
        if (active) setError('Не удалось открыть наборы. Попробуй ещё раз.');
      } finally {
        if (active) setBusy(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [guest, owner, refresh]);
  async function save(deck: Deck, remove = false) {
    if (!ready || busy) return false;
    setError('');
    if (!remove && deck.cards.length > 500) {
      setError('В наборе помещается 500 карточек. Создай ещё один набор.');
      return false;
    }
    if (
      !remove &&
      decks.some((d) => d.id !== deck.id && d.name.toLowerCase() === deck.name.toLowerCase())
    ) {
      setError('Такой набор уже есть. Выбери другое название.');
      return false;
    }
    setBusy(true);
    try {
      const updated = { ...deck, revision: deck.revision + 1 };
      const next = remove
        ? decks.filter((d) => d.id !== deck.id)
        : deck.revision
          ? decks.map((d) => (d.id === deck.id ? updated : d))
          : [...decks, updated];
      if (guest) localStorage.setItem(key, JSON.stringify(next));
      else {
        if (cloudClient.getSession()?.user.id !== owner) throw Error();
        const filter = 'id=eq.' + deck.id + '&revision=eq.' + deck.revision;
        const rows = remove
          ? await cloudClient.deleteReturning(table, filter)
          : deck.revision
            ? await cloudClient.update(table, filter, {
                name: updated.name,
                cards: updated.cards,
                revision: updated.revision,
              })
            : await cloudClient.insert(table, updated);
        if (!Array.isArray(rows) || rows.length !== 1) throw Error();
      }
      setDecks(next);
      return true;
    } catch {
      setError(
        'Изменения не сохранены. Проверь связь или обнови страницу, если набор изменился на другом устройстве.',
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  return {
    decks,
    busy,
    ready,
    error,
    save,
    setError,
    retry: () => {
      setBusy(true);
      setRefresh((r) => r + 1);
    },
  };
}
