import type { Word } from './lib/decks';
import { useState } from 'react';
import { useTeacherAuth } from '../../features/teacher-auth/teacherAuthStore';
import { cloudClient } from '../../shared/config/cloud';

type Card = {
  ru: string;
  example: string;
  exampleRu: string;
  definition: string;
  collocation: string;
  level: string;
};
export function ToriCard({ term, add }: { term: string; add: (words: Word[]) => void }) {
  const { role, status } = useTeacherAuth();
  const teacher = role === 'teacher';
  const [result, setResult] = useState<{ approved: boolean; card: Card } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  if (status !== 'authenticated' || !role) return null;
  async function ask(kind: 'card' | 'approve' | 'read') {
    setBusy(true);
    setNote('');
    try {
      const response = await cloudClient.tori({ kind, term });
      if (response.card && (response.approved || teacher)) {
        setResult({ approved: !!response.approved, card: response.card });
      } else setNote('У меня пока нет проверенной карточки. Загляни в открытый словарь.');
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Попробуй позже.');
    } finally {
      setBusy(false);
    }
  }
  const card = result?.card;
  return (
    <>
      {card && (teacher || result?.approved) && (
        <div>
          <small>
            {result?.approved
              ? 'Карточка от Тори · проверено преподавателем'
              : 'Я подготовила карточку. Проверь перевод и пример.'}{' '}
            · ≈ {card.level}
          </small>
          <b>{card.ru}</b>
          <p lang="en">{card.definition}</p>
          <em lang="en">{card.example}</em>
          <p>{card.exampleRu}</p>
          <small>Сочетание · {card.collocation}</small>
          {result?.approved && (
            <button
              className="dictionary-filter"
              onClick={() =>
                add([
                  { term, translation: card.ru, example: { en: card.example, ru: card.exampleRu } },
                ])
              }
            >
              ＋ В набор
            </button>
          )}
        </div>
      )}
      {!result?.approved && (
        <button
          type="button"
          className="dictionary-filter"
          disabled={busy}
          onClick={() => ask(teacher ? (card ? 'approve' : 'card') : 'read')}
        >
          {busy
            ? card
              ? 'Сохраняю…'
              : teacher
                ? 'Готовлю карточку…'
                : 'Ищу карточку…'
            : teacher
              ? card
                ? 'Подтвердить и показать ученикам'
                : 'Попросить карточку у Тори'
              : 'Открыть карточку от Тори'}
        </button>
      )}
      {note && <small>{note}</small>}
    </>
  );
}
