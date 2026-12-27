import { active, conflicts, dayMs, endTime, makeChanges, shiftDay, type Session } from './calendar';

export function weekday(day: string) {
  return (new Date(day).getUTCDay() + 6) % 7;
}

export function repeatWeekly(
  target: Session,
  days: number[],
  until: string,
  series: string,
  times: Partial<Record<number, string>> = {},
) {
  const start = target.start.slice(0, 10);
  const sessions: Session[] = [];
  if (!days.length || !until || until < start) return sessions;
  for (let day = start; day <= until && sessions.length <= 500; day = shiftDay(day, 1)) {
    const index = weekday(day);
    if (days.includes(index))
      sessions.push({
        ...target,
        series,
        start: day + 'T' + (times[index] ?? target.start.slice(11)),
      });
  }
  return sessions;
}

export function upcoming(rows: Session[], old: Session, now: string) {
  return rows.filter(
    (r) =>
      old.series &&
      r.series === old.series &&
      r.student === old.student &&
      r.status === 'planned' &&
      r.start >= now,
  );
}

export function moveSeries(group: Session[], old: Session, target: Session) {
  const delta =
    (Date.parse(target.start.slice(0, 10)) - Date.parse(old.start.slice(0, 10))) / dayMs;
  const changes = group.flatMap((r) => {
    const start =
      shiftDay(r.start.slice(0, 10), delta) +
      (target.start.slice(10) === old.start.slice(10) ? r.start : target.start).slice(10);
    const minutes = old.minutes === target.minutes ? r.minutes : target.minutes;
    return makeChanges({ ...r, start, minutes }, r);
  });
  // Release old slots first, including when a shift lands on the next occurrence.
  return [...changes.filter((r) => !active(r)), ...changes.filter(active)];
}

export function checkBatch(rows: Session[], changes: Session[]) {
  const replaced = new Set(changes.map((r) => r.id).filter(Boolean));
  const others = rows.filter((r) => !replaced.has(r.id));
  const planned = changes.filter(active).sort((a, b) => a.start.localeCompare(b.start));
  const overlap = new Set<Session>();
  for (const [i, r] of planned.entries()) {
    if (i && endTime(planned[i - 1]) > r.start) overlap.add(r);
    for (const hit of conflicts(others, r)) overlap.add(hit);
  }
  return { planned, overlap: [...overlap] };
}
