import { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { cloudClient } from '../../shared/config/cloud';
import { useHomework } from './controller/useHomework';
import { useDecks } from './controller/useDecks';
import { dateLabel, localDay, report, type Assignment } from './lib/homework';
import { speak } from './lib/speak';
import { Study } from './Study';
import './Decks.css';
import './CardHomework.css';

type Student = { id: string; displayName: string };
const groups = ['known', 'repeat', 'unrated'] as const;
const titles = { known: 'Знаю', repeat: 'Повторить', unrated: 'Без отметки' };

function Summary({ row, teacher = false }: { row: Assignment; teacher?: boolean }) {
  const stats = report(row);
  const total = row.cards.length;
  const done = stats.known.length === total;
  return (
    <>
      <div className="hw-head">
        <strong>{row.name}</strong>
        <small>
          {row.archived
            ? 'В архиве'
            : done
              ? 'Все слова отмечены «Знаю»'
              : row.due_date && row.due_date < localDay()
                ? 'Срок прошёл'
                : row.deck_marks.length
                  ? 'В процессе'
                  : 'Без отметок'}
        </small>
      </div>
      <small>
        Выдано {new Date(row.created_at).toLocaleDateString('ru-RU')} ·{' '}
        {row.due_date ? 'Срок — ' + dateLabel(row.due_date) : 'Без срока'}
      </small>
      <progress
        aria-label={'Знаю ' + stats.known.length + ' из ' + total}
        value={stats.known.length}
        max={total}
      />
      <div className="hw-stats">
        {groups.map((k) => (
          <span key={k}>
            {titles[k]} · {stats[k].length}
          </span>
        ))}
      </div>
      {teacher && (
        <details>
          <summary>Посмотреть слова · {total}</summary>
          {groups.map(
            (k) =>
              stats[k].length > 0 && (
                <div className="hw-words" key={k}>
                  <b>{titles[k]}</b>
                  {stats[k].map((i) => (
                    <div key={i}>
                      <strong lang="en">{row.cards[i].term}</strong>
                      <span>{row.cards[i].translation}</span>
                    </div>
                  ))}
                </div>
              ),
          )}
        </details>
      )}
    </>
  );
}

export function TeacherCards({ students, student }: { students: Student[]; student: Student }) {
  const [params] = useSearchParams();
  const initial = params.get('deck') ?? '';
  const homework = useHomework();
  const library = useDecks(cloudClient.getSession()?.user.id ?? '');
  const [deckId, select] = useState(initial);
  const [selected, choose] = useState<string[]>(initial ? [] : [student.id]);
  const [due, date] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState('');
  const [history, setHistory] = useState(false);
  const top = useRef<HTMLElement>(null);
  useEffect(() => {
    if (initial) top.current?.scrollIntoView({ block: 'start' });
  }, [initial]);
  const deck = library.decks.find((d) => d.id === deckId);
  const assigned = new Set(
    homework.rows.filter((r) => !r.archived && r.deck_id === deckId).map((r) => r.student_id),
  );
  const recipients = students.filter((s) => selected.includes(s.id) && !assigned.has(s.id));
  const rows = homework.rows.filter((r) => r.student_id === student.id && r.archived === history);
  const blocked = homework.loading || homework.busy;
  async function assign() {
    if (!deck?.cards.length || !recipients.length) return;
    setNotice('');
    if (
      await homework.assign(
        deck,
        recipients.map((s) => s.id),
        due,
      )
    ) {
      setNotice(
        'Набор «' +
          deck.name +
          '» назначен. Получатели — ' +
          recipients.map((s) => s.displayName).join(', ') +
          '.',
      );
      choose([]);
      date('');
      setHistory(false);
    }
  }
  return (
    <section className="wd hw-cards" ref={top} aria-label="Карточки на дом">
      <div className="hw-head">
        <h2>Карточки на дом</h2>
        <Link to="/dictionary?sets=1" className="wd-assign">
          Собрать набор →
        </Link>
      </div>
      <details open={!!initial} className="hw-compose">
        <summary>Назначить набор</summary>
        {library.error && (
          <p role="alert">
            {library.error} <button onClick={library.retry}>Повторить</button>
          </p>
        )}
        {library.busy ? (
          <p>Загружаю наборы…</p>
        ) : library.ready && !library.decks.some((d) => d.cards.length) ? (
          <p>Нажми «Собрать набор», создай набор и добавь в него слова из словаря.</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void assign();
            }}
          >
            <fieldset disabled={blocked}>
              <label>
                Набор карточек
                <select
                  value={deckId}
                  required
                  onChange={(e) => {
                    select(e.target.value);
                    setNotice('');
                  }}
                >
                  <option value="">Выбери набор</option>
                  {library.decks.map((d) => (
                    <option key={d.id} value={d.id} disabled={!d.cards.length}>
                      {d.name} · {d.cards.length}
                    </option>
                  ))}
                </select>
              </label>
              {deck && (
                <details>
                  <summary>Проверить слова ({deck.cards.length})</summary>
                  <div className="hw-words">
                    {deck.cards.map((c, i) => (
                      <div key={i}>
                        <strong>{c.term}</strong>
                        <span>{c.translation}</span>
                      </div>
                    ))}
                  </div>
                </details>
              )}
              <b>Кому назначить</b>
              <div className="hw-people">
                {students.map((s) => (
                  <label key={s.id}>
                    <input
                      type="checkbox"
                      disabled={assigned.has(s.id)}
                      checked={selected.includes(s.id) && !assigned.has(s.id)}
                      onChange={(e) =>
                        choose(
                          e.target.checked
                            ? [...selected, s.id]
                            : selected.filter((id) => id !== s.id),
                        )
                      }
                    />
                    {s.displayName}
                    {assigned.has(s.id) && ' · уже назначено'}
                  </label>
                ))}
              </div>
              <label>
                Срок сдачи (по желанию)
                <input
                  type="date"
                  min={localDay()}
                  value={due}
                  onChange={(e) => date(e.target.value)}
                />
              </label>
              <small>
                У каждого ученика будет своя копия. Изменения в исходном наборе не затронут выданное
                задание.
              </small>
              <button
                className="wd-primary"
                type="submit"
                disabled={!deck?.cards.length || !recipients.length}
              >
                {homework.busy ? 'Сохраняю…' : 'Назначить на дом'}
                {recipients.length > 0 && ' · ' + recipients.length}
              </button>
            </fieldset>
          </form>
        )}
      </details>
      {notice && <p role="status">{notice}</p>}
      <div className="hw-head">
        <h3>Прогресс · {student.displayName}</h3>
        <button disabled={blocked} onClick={homework.refresh}>
          Обновить
        </button>
      </div>
      <small>Здесь видны последние отметки ученика по каждой карточке.</small>
      <div className="wd-row">
        <button aria-pressed={!history} onClick={() => setHistory(false)}>
          Задания
        </button>
        <button aria-pressed={history} onClick={() => setHistory(true)}>
          Архив
        </button>
      </div>
      {homework.error && <p role="alert">{homework.error}</p>}
      {homework.loading ? (
        <p>Загружаю прогресс…</p>
      ) : !rows.length && !homework.error ? (
        <p>{history ? 'Архив пока пуст.' : 'Пока нет назначенных наборов.'}</p>
      ) : (
        rows.map((row) => (
          <article key={row.id}>
            <Summary row={row} teacher />
            {!history &&
              (confirm === row.id ? (
                <>
                  <p>Убрать набор из кабинета ученика? Отметки останутся в архиве.</p>
                  <div className="wd-row">
                    <button onClick={() => setConfirm('')}>Отмена</button>
                    <button
                      disabled={blocked}
                      onClick={async () => {
                        if (await homework.archive(row)) {
                          setConfirm('');
                          setNotice('Задание перенесено в архив.');
                        }
                      }}
                    >
                      В архив
                    </button>
                  </div>
                </>
              ) : (
                <button disabled={blocked} onClick={() => setConfirm(row.id)}>
                  Снять задание
                </button>
              ))}
          </article>
        ))
      )}
    </section>
  );
}

export function StudentCards({ studentId }: { studentId: string }) {
  const { rows, busy, error, loading, refresh, rate } = useHomework(studentId);
  const [session, start] = useState<{ id: string; order: number[] } | null>(null);
  const row = rows.find((r) => r.id === session?.id);
  const anchor = useRef<HTMLElement>(null);
  function scroll() {
    requestAnimationFrame(() =>
      anchor.current?.scrollIntoView({ block: 'start', behavior: 'instant' }),
    );
  }
  if (!rows.length && !loading && !error) return null;
  return (
    <section ref={anchor} className="wd hw-cards" aria-label="Карточки от преподавателя">
      <div className="hw-head">
        <h2>Карточки на дом</h2>
        {!session && (
          <button disabled={loading} onClick={refresh}>
            Обновить
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {row && session ? (
        <Study
          key={row.id}
          deck={{ ...row, cards: report(row).cards }}
          speak={speak}
          busy={busy}
          onRate={(i, known) => rate(row, i, known)}
          close={() => {
            start(null);
            scroll();
          }}
          order={session.order}
        />
      ) : (
        <>
          <small>
            Переверни карточку и выбери «Знаю» или «Повторить». Преподаватель увидит твои отметки.
          </small>
          {loading ? (
            <p>Загружаю наборы…</p>
          ) : (
            rows.map((item) => {
              const { unrated, repeat, cards } = report(item);
              const all = cards.map((_, i) => i);
              const pending = [...unrated, ...repeat];
              function study(order: number[]) {
                start({ id: item.id, order });
                scroll();
              }
              return (
                <article key={item.id}>
                  <Summary row={item} />
                  <div className="wd-row">
                    <button
                      className="wd-primary"
                      onClick={() => study(pending.length ? pending : all)}
                    >
                      {!pending.length
                        ? 'Повторить всё'
                        : !item.deck_marks.length
                          ? 'Начать'
                          : unrated.length
                            ? 'Продолжить'
                            : 'Повторить сложные'}
                    </button>
                    {item.deck_marks.length > 0 && pending.length > 0 && (
                      <button onClick={() => study(all)}>Учить все</button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </>
      )}
    </section>
  );
}
