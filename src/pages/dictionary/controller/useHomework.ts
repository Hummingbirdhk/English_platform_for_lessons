import { useEffect, useState } from 'react';
import { cloudClient } from '../../../shared/config/cloud';
import { assignments, type Assignment } from '../lib/homework';
import type { Deck } from '../lib/decks';

const table = 'deck_assignments';
export function useHomework(studentId?: string) {
  const [rows, setRows] = useState<Assignment[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  function refresh() {
    setError('');
    setLoading(true);
    setVersion((v) => v + 1);
  }
  useEffect(() => {
    let active = true;
    const filter = studentId
      ? '&archived=eq.false&student_id=eq.' + encodeURIComponent(studentId)
      : '';
    cloudClient
      .select(
        table,
        'select=id,name,revision,student_id,deck_id,due_date,created_at,archived,cards,deck_marks(card_index,known)&order=created_at.desc' +
          filter,
      )
      .then((data) => {
        if (active) setRows(assignments.parse(data));
      })
      .catch(() => {
        if (active) setError('Не удалось загрузить задания. Нажми «Обновить».');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentId, version]);
  async function run(task: () => Promise<void>, failure: string) {
    if (busy || loading) return false;
    setBusy(true);
    setError('');
    try {
      await task();
      return true;
    } catch {
      setError(failure);
      return false;
    } finally {
      setBusy(false);
    }
  }
  function assign(deck: Deck, ids: string[], due: string) {
    return run(async () => {
      const items = await cloudClient.insert<unknown[]>(
        table,
        ids.map((student_id) => ({
          student_id,
          deck_id: deck.id,
          revision: deck.revision,
          due_date: due || null,
        })),
      );
      if (items.length !== ids.length) throw Error();
      refresh();
    }, 'Не удалось назначить набор. Обнови страницу и проверь, не изменились ли карточки или список заданий.');
  }
  function archive(row: Assignment) {
    return run(async () => {
      const result = await cloudClient.update(table, 'id=eq.' + row.id, { archived: true });
      if (!Array.isArray(result) || !result.length) throw Error();
      setRows((old) => old.map((r) => (r.id === row.id ? { ...r, archived: true } : r)));
    }, 'Не удалось снять задание. Обнови список и попробуй ещё раз.');
  }
  function rate(row: Assignment, index: number, known: boolean) {
    return run(async () => {
      const mark = { card_index: index, known };
      const result = await cloudClient.upsert<unknown[]>(
        'deck_marks',
        'on_conflict=assignment_id,card_index',
        { assignment_id: row.id, ...mark },
      );
      if (result.length !== 1) throw Error();
      setRows((old) =>
        old.map((r) =>
          r.id !== row.id
            ? r
            : { ...r, deck_marks: [...r.deck_marks.filter((m) => m.card_index !== index), mark] },
        ),
      );
    }, 'Ответ не сохранился. Проверь связь и повтори отметку. Если задание снято, вернись к списку и обнови его.');
  }
  return { rows, loading, busy, error, refresh, assign, archive, rate };
}
