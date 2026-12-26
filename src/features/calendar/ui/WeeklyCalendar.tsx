import { useEffect, useRef, useState } from 'react';
import type { StudentProfile } from '../../../content/types';
import type { Calendar, Editor } from '../controller/useCalendar';
import {
  weekDays,
  shiftDay,
  moscowTime,
  endTime,
  labels,
  conflicts,
  makeChanges,
  stamp,
  type Session,
} from '../lib/calendar';
import './calendar.css';

type Props = { calendar: Calendar; students: StudentProfile[] };
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const fmt = (date: string) =>
  new Date(date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const range = (r: Session) => r.start.slice(11) + ' – ' + endTime(r).slice(11);
function EditorDialog({ calendar: c, students, editor }: Props & { editor: Editor }) {
  const { original: old } = editor;
  const dialog = useRef<HTMLDialogElement>(null);
  const [student, setStudent] = useState(editor.student);
  const [date, setDate] = useState(editor.day);
  const [time, setTime] = useState(old?.start.slice(11) ?? '19:00');
  const [duration, setDuration] = useState(String(old?.minutes ?? 60));
  const [approved, setApproved] = useState('');
  const [cancel, setCancel] = useState(false);
  const [batch] = useState(c.pending);
  const name = (id: string) => students.find((s) => s.id === id)?.displayName ?? id;
  const target: Session = {
    id: old?.id ?? '',
    student,
    start: date + 'T' + time,
    status: old?.status ?? 'planned',
    minutes: Number(duration),
    revision: old?.revision ?? 0,
    note: old?.note,
    payment: old?.payment,
  };
  const valid =
    !!date &&
    !!time &&
    date.length === 10 &&
    +duration > 0 &&
    +duration <= 1440 &&
    Number.isInteger(+duration);
  const overlap = valid ? conflicts(c.rows, target) : [];
  const duplicate = overlap.some((r) => r.student === student);
  const key = target.start + duration + student + overlap.map((r) => r.id + r.revision).join();
  const needsApproval = overlap.length > 0 && approved !== key;
  const moved = old && old.start !== target.start;
  const locked = old && (old.status === 'cancelled' || old.status === 'moved');
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="cal-dialog"
      aria-labelledby="cal-title"
      onCancel={(event) => {
        event.preventDefault();
        c.open(null);
      }}
    >
      <div className="cal-line">
        <h2 id="cal-title">
          {editor.importing
            ? 'Перенести в облако'
            : cancel
              ? 'Отменить занятие?'
              : old
                ? name(old.student)
                : 'Новое занятие'}
        </h2>
        <button
          className="cal-icon"
          disabled={c.saving}
          aria-label="Закрыть"
          onClick={() => c.open(null)}
        >
          ×
        </button>
      </div>
      {old && (
        <p className="cal-summary">
          {cancel ? name(old.student) + ' · ' : ''}
          {stamp(old.start)} МСК · {old.minutes} мин · {labels[old.status]}
          {old.note ? ' · ' + old.note : ''}
        </p>
      )}
      {c.error && <p role="alert">{c.error}</p>}
      {c.saving && <p role="status">Сохраняю…</p>}
      {editor.importing ? (
        <>
          <p>
            Найдены изменения из этого браузера. Проверь список перед сохранением. Уже изменённые в
            облаке записи сохранятся.
          </p>
          <ul>
            {batch.map((r, i) => (
              <li key={i}>
                {name(r.student)} · {stamp(r.start)} · {labels[r.status]}
              </li>
            ))}
          </ul>
          <button className="cal-primary" disabled={c.saving} onClick={() => void c.save(batch)}>
            Подтвердить импорт
          </button>
        </>
      ) : cancel && old ? (
        <div className="cal-actions">
          <button disabled={c.saving} onClick={() => setCancel(false)}>
            Назад
          </button>
          <button
            disabled={c.saving}
            className="cal-danger"
            onClick={() => void c.save([{ ...old, status: 'cancelled' }])}
          >
            Да, отменить
          </button>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!valid || duplicate || needsApproval) return;
            void c.save(
              makeChanges({ ...target, status: locked ? 'planned' : target.status }, old),
              date,
            );
          }}
        >
          <fieldset disabled={c.saving}>
            {old && !locked && <p>Чтобы перенести занятие, выбери новую дату или время.</p>}
            {!old && (
              <label>
                Ученик
                <select value={student} onChange={(event) => setStudent(event.target.value)}>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.displayName}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="cal-fields">
              <label>
                Дата
                <input
                  type="date"
                  required
                  min="2000-01-01"
                  max="2099-12-31"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label>
                Начало · МСК
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
            </div>
            <label>
              Длительность, мин
              <input
                type="number"
                min="1"
                max="1440"
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </label>
            <div className="cal-actions">
              {[30, 45, 60, 90].map((t) => (
                <button
                  type="button"
                  key={t}
                  aria-pressed={duration === String(t)}
                  onClick={() => setDuration(String(t))}
                >
                  {t} мин
                </button>
              ))}
            </div>
            {valid && (
              <p className="cal-finish">
                Окончание · {endTime(target).slice(11)}{' '}
                {endTime(target).slice(0, 10) !== date ? 'на следующий день' : ''}
              </p>
            )}
            {overlap.length > 0 && (
              <div className="cal-warning">
                В это время уже есть занятие
                {overlap.map((r) => (
                  <div key={r.id}>
                    {name(r.student)} · {range(r)}
                  </div>
                ))}
                {duplicate ? (
                  <p>Выбери другое время для этого ученика.</p>
                ) : (
                  <label>
                    <input
                      type="checkbox"
                      checked={!needsApproval}
                      onChange={(e) => setApproved(e.target.checked ? key : '')}
                    />{' '}
                    Поставить одновременно
                  </label>
                )}
              </div>
            )}
            <button
              type="submit"
              className="cal-primary"
              disabled={
                !valid ||
                needsApproval ||
                duplicate ||
                !!(old && !locked && !moved && target.minutes === old.minutes)
              }
            >
              {!old
                ? 'Добавить занятие'
                : moved
                  ? 'Перенести занятие'
                  : locked
                    ? 'Восстановить занятие'
                    : 'Сохранить изменения'}
            </button>
            {old && !locked && (
              <div className="cal-actions">
                <button
                  type="button"
                  onClick={() =>
                    void c.save([
                      { ...old, status: old.status === 'planned' ? 'present' : 'planned' },
                    ])
                  }
                >
                  {old.status === 'planned' ? 'Проведено' : 'Вернуть в план'}
                </button>
                <button type="button" className="cal-danger" onClick={() => setCancel(true)}>
                  Отменить занятие
                </button>
              </div>
            )}
          </fieldset>
        </form>
      )}
    </dialog>
  );
}

export function WeeklyCalendar({ calendar: c, students }: Props) {
  const days = weekDays(c.day);
  const today = moscowTime().slice(0, 10);
  const [filter, setFilter] = useState('');
  const [history, setHistory] = useState(true);
  const all = c.rows.filter(
    (r) => days.includes(r.start.slice(0, 10)) && (!filter || r.student === filter),
  );
  const planned = all.filter((r) => r.status === 'planned');
  const total = planned.reduce((n, r) => n + r.minutes, 0);
  function add(day: string) {
    c.open({ day, student: filter || students[0].id });
  }
  return (
    <section className="cal" aria-label="Расписание на неделю">
      <div className="cal-line">
        <div>
          <div className="cal-caption">МОЯ НЕДЕЛЯ · МСК</div>
          <h2>
            {fmt(days[0])} — {fmt(days[6])} {days[6].slice(0, 4)}
          </h2>
        </div>
        <div className="cal-actions">
          <button aria-label="Предыдущая неделя" onClick={() => c.setDay(shiftDay(days[0], -7))}>
            ←
          </button>
          <button onClick={() => c.setDay(today)}>Сегодня</button>
          <button aria-label="Следующая неделя" onClick={() => c.setDay(shiftDay(days[0], 7))}>
            →
          </button>
          <input
            aria-label="Перейти к дате"
            type="date"
            value={c.day}
            onChange={(e) => {
              if (e.target.value.length === 10) c.setDay(e.target.value);
            }}
          />
          <button className="cal-primary" disabled={!c.ready} onClick={() => add(c.day)}>
            + Занятие
          </button>
        </div>
      </div>
      <div className="cal-line cal-options">
        <div className="cal-actions">
          <select
            aria-label="Фильтр по ученику"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">Все ученики</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.displayName}
              </option>
            ))}
          </select>
          <label>
            <input
              type="checkbox"
              checked={history}
              onChange={(e) => setHistory(e.target.checked)}
            />{' '}
            Отмены и переносы
          </label>
        </div>
        <span>
          {c.ready
            ? 'В плане · ' +
              planned.length +
              ' · ' +
              Math.floor(total / 60) +
              ' ч ' +
              (total % 60) +
              ' мин'
            : ''}
        </span>
      </div>
      {c.syncError && <p role="alert">{c.syncError}</p>}
      {c.ready && (
        <div className="cal-grid">
          {days.map((day, i) => {
            const items = all.filter(
              (r) =>
                r.start.startsWith(day) &&
                (history || r.status === 'planned' || r.status === 'present'),
            );
            return (
              <section className={'cal-day' + (day === today ? ' is-today' : '')} key={day}>
                <div className="cal-day-title">
                  <strong>
                    {weekdays[i]} <b>{Number(day.slice(-2))}</b>
                  </strong>
                  <button aria-label={'Добавить занятие ' + day} onClick={() => add(day)}>
                    +
                  </button>
                </div>
                {items.length === 0 && <span className="cal-free">Свободно</span>}
                {items.map((r) => (
                  <button
                    className={
                      'cal-event cal-' +
                      r.status +
                      ' color-' +
                      (students.findIndex((s) => s.id === r.student) % 4)
                    }
                    key={r.id}
                    onClick={() => c.open({ original: r, student: r.student, day })}
                  >
                    <span>{range(r)}</span>
                    <strong>
                      {students.find((s) => s.id === r.student)?.displayName ?? r.student}
                    </strong>
                    <small>{r.status === 'planned' ? r.minutes + ' мин' : labels[r.status]}</small>
                    {r.note && <small>{r.note}</small>}
                  </button>
                ))}
              </section>
            );
          })}
        </div>
      )}
      <div className="cal-line cal-foot">
        <span role="status">
          {c.notice ||
            (!c.ready
              ? 'Загрузка расписания…'
              : c.cloud
                ? 'Синхронизация с облаком'
                : 'Только в этом браузере')}
        </span>
        {c.pending.length > 0 && (
          <button onClick={() => c.open({ day: c.day, student: '', importing: true })}>
            Из браузера · {c.pending.length} изменений
          </button>
        )}
        <button disabled={c.saving} onClick={() => void c.refresh()}>
          Обновить
        </button>
      </div>
      {c.editor && <EditorDialog calendar={c} students={students} editor={c.editor} />}
    </section>
  );
}
