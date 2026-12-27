import { useEffect, useRef, useState } from 'react';
import type { StudentProfile } from '../../../content/types';
import type { Calendar, Editor } from '../controller/useCalendar';
import {
  weekDays,
  shiftDay,
  moscowTime,
  endTime,
  labels,
  dateLabel,
  stamp,
  type Session,
} from '../lib/calendar';
import { useSeries } from '../controller/useSeries';
import './calendar.css';

type Props = { calendar: Calendar; students: StudentProfile[] };
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const dayTitles = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
];
const weekdayNames = [
  'понедельникам',
  'вторникам',
  'средам',
  'четвергам',
  'пятницам',
  'субботам',
  'воскресеньям',
];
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
    series: old?.series,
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
  const locked = old && (old.status === 'cancelled' || old.status === 'moved');
  const series = useSeries(
    c.rows,
    old,
    { ...target, status: locked ? 'planned' : target.status },
    valid,
    editor.day,
  );
  const { repeat, batchEdit, planned, changes, overlap, group, reason } = series;
  const cancelRows = batchEdit ? group : old ? [old] : [];
  const subset = series.scope === 'following' || series.scope === 'weekday';
  const scope = old?.series && (series.canChoose || batchEdit) && (
    <div className="cal-scope">
      <div className="cal-selection" role="group" aria-label="Какие занятия изменить">
        {(
          [
            ['single', 'Только это занятие'],
            [
              'weekday',
              'Только по ' +
                weekdayNames[series.originalWeekday ?? 0] +
                ' с этой даты · ' +
                series.weekdayCount,
            ],
            ['following', 'Это и все последующие занятия · ' + series.followingCount],
            ['all', 'Вся серия · ' + series.allCount],
          ] as const
        ).map(([key, title]) => (
          <button
            type="button"
            key={key}
            disabled={c.saving}
            aria-pressed={series.scope === key}
            onClick={() => series.setScope(key)}
          >
            {title}
          </button>
        ))}
      </div>
      {subset ? (
        <small>
          С {stamp(old.start)} МСК включительно.{' '}
          {series.scope === 'weekday'
            ? 'Другие дни недели и более ранние занятия останутся без изменений.'
            : 'Более ранние занятия останутся без изменений.'}
        </small>
      ) : (
        batchEdit && (
          <small>
            Только предстоящие занятия. Прошедшие, проведённые и отменённые останутся без изменений.
          </small>
        )
      )}
    </div>
  );
  const duplicate = overlap.some((r) => r.student === student);
  const key =
    JSON.stringify(planned.map((r) => [r.start, r.minutes])) +
    student +
    overlap.map((r) => r.id + r.revision).join();
  const needsApproval = overlap.length > 0 && approved !== key;
  const moved = old && old.start !== target.start;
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
              ? batchEdit
                ? subset
                  ? 'Отменить выбранные занятия?'
                  : 'Отменить серию?'
                : 'Отменить занятие?'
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
        <>
          {scope}
          {batchEdit && (
            <p>
              К отмене · {group.length}{' '}
              {group.length > 0 &&
                ' · ' +
                  dateLabel(group[0].start) +
                  ' — ' +
                  dateLabel(group[group.length - 1].start)}
            </p>
          )}
          <div className="cal-actions">
            <button disabled={c.saving} onClick={() => setCancel(false)}>
              Назад
            </button>
            <button
              disabled={c.saving || (batchEdit && !series.canChoose)}
              className="cal-danger"
              onClick={() => void c.save(cancelRows.map((r) => ({ ...r, status: 'cancelled' })))}
            >
              {batchEdit
                ? subset
                  ? 'Да, отменить выбранные'
                  : 'Да, отменить серию'
                : 'Да, отменить'}
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!valid || duplicate || needsApproval || reason || !planned.length) return;
            void c.save(changes, repeat ? planned[0].start.slice(0, 10) : date);
          }}
        >
          <fieldset disabled={c.saving}>
            {scope}
            {old && !locked && (
              <p>
                {batchEdit
                  ? 'Смена даты сдвинет выбранные занятия на столько же дней. Новое время и длительность применятся к выбранным занятиям.'
                  : 'Чтобы перенести занятие, выбери новую дату или время.'}
              </p>
            )}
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
            {!old && (
              <label className="cal-repeat">
                <input
                  type="checkbox"
                  checked={repeat}
                  onChange={(e) => series.toggleRepeat(e.target.checked)}
                />
                Повторять каждую неделю
              </label>
            )}
            <div className={series.separate ? 'cal-period' : 'cal-fields'}>
              <label>
                {repeat ? 'Начало периода' : 'Дата'}
                <input
                  type="date"
                  required
                  min="2000-01-01"
                  max="2099-12-31"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              {!series.separate && (
                <label>
                  Начало · МСК
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </label>
              )}
            </div>
            {repeat && (
              <div className="cal-scope">
                <div className="cal-weekdays">
                  {weekdays.map((d, i) => (
                    <button
                      type="button"
                      key={d}
                      aria-pressed={series.days.includes(i)}
                      onClick={() => series.toggleDay(i)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                <label className="cal-repeat">
                  <input
                    type="checkbox"
                    checked={series.separate}
                    onChange={(e) => {
                      if (!time) setTime('19:00');
                      series.setSplit(e.target.checked);
                    }}
                  />
                  Разное время по дням
                </label>
                {series.separate && (
                  <div className="cal-day-times">
                    {dayTitles.map((day, i) => {
                      if (!series.days.includes(i)) return null;
                      const start = series.times[i] ?? time;
                      const end =
                        valid && start ? endTime({ ...target, start: date + 'T' + start }) : '';
                      return (
                        <div key={day}>
                          <label>
                            {day} · МСК
                            <input
                              type="time"
                              required
                              value={start}
                              onChange={(e) => series.setDayTime(i, e.target.value)}
                            />
                          </label>
                          {end && (
                            <small>
                              До {end.slice(11)}
                              {end.slice(0, 10) !== date ? ' (+1 день)' : ''}
                            </small>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                <label>
                  Повторять до (включительно)
                  <input
                    type="date"
                    required
                    min={date}
                    max="2099-12-31"
                    value={series.until}
                    onChange={(e) => series.setUntil(e.target.value)}
                  />
                </label>
              </div>
            )}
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
            {valid && !series.separate && (
              <p className="cal-finish">
                Окончание · {endTime(target).slice(11)}{' '}
                {endTime(target).slice(0, 10) !== date ? 'на следующий день' : ''}
              </p>
            )}
            {reason ? (
              <p role="alert">{reason}</p>
            ) : (
              (repeat || batchEdit) &&
              planned.length > 0 && (
                <details className="cal-preview">
                  <summary>
                    Занятий · {planned.length} · {dateLabel(planned[0].start)} —{' '}
                    {dateLabel(planned[planned.length - 1].start)}
                  </summary>
                  <ul>
                    {planned.map((r, i) => (
                      <li key={i}>
                        {stamp(r.start)} · {r.minutes} мин
                      </li>
                    ))}
                  </ul>
                </details>
              )
            )}
            {!reason && overlap.length > 0 && (
              <div className="cal-warning">
                В это время уже есть занятие
                {overlap.map((r, i) => (
                  <div key={i}>
                    {dateLabel(r.start)} · {name(r.student)} · {range(r)}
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
                !!reason ||
                !planned.length ||
                needsApproval ||
                duplicate ||
                !!(old && !locked && !moved && target.minutes === old.minutes)
              }
            >
              {repeat
                ? 'Добавить серию'
                : batchEdit
                  ? moved
                    ? subset
                      ? 'Перенести выбранные'
                      : 'Перенести серию'
                    : subset
                      ? 'Сохранить выбранные'
                      : 'Сохранить серию'
                  : !old
                    ? 'Добавить занятие'
                    : moved
                      ? 'Перенести занятие'
                      : locked
                        ? 'Восстановить занятие'
                        : 'Сохранить изменения'}
            </button>
            {old && !locked && (
              <div className="cal-actions">
                {!batchEdit && (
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
                )}
                <button type="button" className="cal-danger" onClick={() => setCancel(true)}>
                  {batchEdit
                    ? subset
                      ? 'Отменить выбранные'
                      : 'Отменить серию'
                    : 'Отменить занятие'}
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
                    <small>
                      {r.series && <span title="Серия занятий">↻ </span>}
                      {r.status === 'planned' ? r.minutes + ' мин' : labels[r.status]}
                    </small>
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
