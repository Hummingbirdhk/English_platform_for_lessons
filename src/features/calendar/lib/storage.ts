import { cloudClient, isCloudConfigured } from '../../../shared/config/cloud';
import {
  active,
  applyChanges,
  baseRows,
  fromLegacy,
  moscowTime,
  sortRows,
  type Session,
} from './calendar';

type RecordRow = {
  id: string;
  student_id: string;
  lesson_at: string;
  duration_minutes: number;
  status: Session['status'];
  revision: number;
  series_id: string | null;
  reschedule_note: string | null;
};
const localKey = 'teacher-calendar-v1';

export function browserChanges(rows: Session[], ids: string[]) {
  return fromLegacy(
    rows,
    ids,
    JSON.parse(localStorage.getItem('teacher-attendance-status') || '{}'),
    JSON.parse(localStorage.getItem('teacher-extra-sessions') || '{}'),
  );
}
export async function readCalendar(ids: string[], personal = false) {
  const base = baseRows(ids);
  if (!isCloudConfigured) {
    const local = localStorage.getItem(localKey);
    if (local) return (JSON.parse(local) as Session[]).filter((r) => ids.includes(r.student));
    return applyChanges(base, browserChanges(base, ids));
  }
  const result: Session[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const rows = await cloudClient.select<RecordRow[]>(
      'attendance',
      'select=id,student_id,lesson_at,duration_minutes,status,revision,reschedule_note,series_id&order=lesson_at.asc,id.asc&limit=' +
        pageSize +
        '&offset=' +
        offset +
        (personal ? '&student_id=eq.' + encodeURIComponent(ids[0]) : ''),
    );
    for (const r of rows) {
      const start = moscowTime(new Date(r.lesson_at));
      const old = base.find((b) => b.student === r.student_id && b.start === start);
      result.push({
        id: r.id,
        student: r.student_id,
        start,
        minutes: r.duration_minutes,
        status: r.status,
        revision: r.revision,
        series: r.series_id ?? undefined,
        note: r.reschedule_note ?? old?.note,
        payment: old?.payment,
      });
    }
    if (rows.length < pageSize) break;
  }
  return sortRows(result);
}
export async function ownDates(student: string) {
  const rows = await readCalendar([student], true);
  return [...new Set(rows.filter(active).map((r) => r.start.slice(0, 10)))];
}
export async function writeCalendar(rows: Session[], changes: Session[]) {
  if (!isCloudConfigured) {
    const result = applyChanges(rows, changes);
    localStorage.setItem(localKey, JSON.stringify(result));
    return result;
  }
  const saved = await cloudClient.insert<RecordRow[]>('rpc/save_calendar_changes', {
    changes: changes.map((r) => ({
      id: r.id,
      student: r.student,
      start: r.start,
      minutes: r.minutes,
      status: r.status,
      revision: r.revision,
      series: r.series,
      note: r.note ?? null,
    })),
  });
  if (saved.length !== changes.length) throw Error('calendar_changed');
  const updated = saved.map((r, i) => ({ ...changes[i], id: r.id, revision: r.revision }));
  return sortRows([...rows.filter((r) => !updated.some((u) => u.id === r.id)), ...updated]);
}
