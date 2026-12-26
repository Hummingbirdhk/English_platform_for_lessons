import {
  getStudentSchedule,
  parseScheduleDateTime,
} from '../../../content/teacher/teacherSchedule';

export const labels = {
  planned: 'Запланировано',
  present: 'Проведено',
  moved: 'Перенос',
  cancelled: 'Отмена',
};
export type Status = keyof typeof labels;
export type Session = {
  id: string;
  student: string;
  start: string;
  minutes: number;
  status: Status;
  revision: number;
  series?: string;
  note?: string | null;
  payment?: string | null;
};
export const dayMs = 86400000;
export function moscowTime(now = new Date()) {
  return new Date(now.getTime() + 3 * 3600000).toISOString().slice(0, 16);
}
export function shiftDay(day: string, offset: number) {
  return new Date(Date.parse(day) + offset * dayMs).toISOString().slice(0, 10);
}
export function weekDays(day: string) {
  const monday = shiftDay(day, -((new Date(day).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => shiftDay(monday, i));
}
export function dateLabel(iso: string) {
  return iso.slice(0, 10).split('-').reverse().join('.');
}
export function stamp(iso: string) {
  return dateLabel(iso) + ' ' + iso.slice(11, 16);
}
export function endTime(row: Session) {
  return new Date(Date.parse(row.start + 'Z') + row.minutes * 60000).toISOString().slice(0, 16);
}
export function active(row: Session) {
  return row.status === 'planned' || row.status === 'present';
}
export function conflicts(rows: Session[], target: Session) {
  const end = endTime(target);
  return rows.filter(
    (r) => r.id !== target.id && active(r) && r.start < end && endTime(r) > target.start,
  );
}
export function sortRows(rows: Session[]) {
  return rows.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}
function legacyDate(value: string) {
  return parseScheduleDateTime(value).toISOString().slice(0, 16);
}
export function baseRows(ids: string[]): Session[] {
  return sortRows(
    ids.flatMap((student) =>
      getStudentSchedule(student).map((e) => {
        const start = legacyDate(e.dateTime);
        const status: Status =
          e.attendance === 'Отмена'
            ? 'cancelled'
            : e.attendance === 'Перенос занятия'
              ? 'moved'
              : e.attendance
                ? 'present'
                : 'planned';
        return {
          student,
          id: student + start,
          start,
          minutes: 30,
          status,
          revision: 0,
          note: e.reschedule,
          payment: e.payment,
        };
      }),
    ),
  );
}
export function makeChanges(target: Session, original?: Session): Session[] {
  if (!original || target.start === original.start) return [target];
  return [
    { ...original, status: 'moved', note: 'На ' + stamp(target.start) },
    {
      ...target,
      id: '',
      revision: 0,
      status: 'planned',
      payment: null,
      note: 'С ' + stamp(original.start),
    },
  ];
}
export function applyChanges(rows: Session[], changes: Session[]) {
  const next = [...rows];
  for (const row of changes) {
    const i = next.findIndex((r) => r.id === row.id);
    if (row.id && (i < 0 || next[i].revision !== row.revision)) throw Error('calendar_changed');
    const updated = { ...row, revision: row.revision + 1, id: row.id || crypto.randomUUID() };
    if (i < 0) next.push(updated);
    else next[i] = updated;
  }
  return sortRows(next);
}
type Overrides = Record<string, Record<string, string>>;
type Extra = Record<string, { dateTime: string; source?: string }[]>;
export function fromLegacy(rows: Session[], ids: string[], overrides: Overrides, extras: Extra) {
  const changes: Session[] = [];
  for (const student of ids) {
    const own = rows.filter((r) => r.student === student);
    for (const row of own) {
      const status = overrides[student]?.[stamp(row.start)];
      if (!row.revision && status && Object.hasOwn(labels, status) && status !== row.status)
        changes.push({ ...row, status: status as Status });
    }
    for (const item of extras[student] ?? []) {
      const start = legacyDate(item.dateTime);
      if (
        own.some((r) => r.start === start) ||
        changes.some((r) => r.student === student && r.start === start)
      )
        continue;
      const old = overrides[student]?.[item.dateTime] ?? 'planned';
      changes.push({
        id: '',
        student,
        start,
        minutes: 30,
        status: Object.hasOwn(labels, old) ? (old as Status) : 'planned',
        revision: 0,
        note: item.source ? 'С ' + item.source : null,
      });
    }
  }
  return changes;
}
