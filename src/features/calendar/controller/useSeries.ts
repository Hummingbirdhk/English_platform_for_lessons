import { useState } from 'react';
import { makeChanges, moscowTime, shiftDay, type Session } from '../lib/calendar';
import { checkBatch, moveSeries, repeatWeekly, upcoming, weekday } from '../lib/series';

export function useSeries(
  rows: Session[],
  old: Session | undefined,
  target: Session,
  valid: boolean,
  initialDay: string,
) {
  const [repeat, setRepeat] = useState(false);
  const [scope, setScope] = useState<'single' | 'weekday' | 'following' | 'all'>('single');
  const batchEdit = scope !== 'single';
  const [days, setDays] = useState<number[]>([]);
  const [split, setSplit] = useState(false);
  const [times, setTimes] = useState<Partial<Record<number, string>>>({});
  const separate = repeat && split;
  function setDayTime(index: number, time: string) {
    setTimes((prev) => ({ ...prev, [index]: time }));
  }
  const incomplete = separate && days.some((day) => times[day] === '');
  const [until, setUntil] = useState('');
  const [id] = useState(() => crypto.randomUUID());
  const now = moscowTime();
  const all = old ? upcoming(rows, old, now) : [];
  // Keep the cutoff anchored to the original slot, even while the teacher edits the date.
  const following = old ? all.filter((r) => r.start >= old.start) : [];
  const originalWeekday = old ? weekday(old.start.slice(0, 10)) : null;
  const sameDay = following.filter((r) => weekday(r.start.slice(0, 10)) === originalWeekday);
  const group = scope === 'weekday' ? sameDay : scope === 'following' ? following : all;
  const canChoose =
    !!old?.series && group.some((r) => r.id === old.id && r.revision === old.revision);

  function toggleRepeat(on: boolean) {
    setRepeat(on);
    if (on && !until) {
      const day = valid ? target.start.slice(0, 10) : initialDay;
      setUntil(shiftDay(day, 27));
      setDays([weekday(day)]);
    }
  }
  function toggleDay(day: number) {
    setDays(days.includes(day) ? days.filter((d) => d !== day) : [...days, day]);
  }
  const changes =
    !valid || incomplete
      ? []
      : repeat
        ? repeatWeekly(target, days, until, id, separate ? times : undefined)
        : batchEdit && old
          ? moveSeries(group, old, target)
          : makeChanges(target, old);
  const { planned, overlap } = checkBatch(rows, changes);
  const reason = incomplete
    ? 'Укажи время для каждого выбранного дня.'
    : batchEdit && !canChoose
      ? 'Расписание изменилось. Открой занятие заново.'
      : repeat && !days.length
        ? 'Выбери дни недели.'
        : repeat && !planned.length
          ? 'В этом интервале нет выбранных дней.'
          : repeat && planned.length > 500
            ? 'Сократи период до 500 занятий.'
            : batchEdit && planned.some((r) => r.start < now)
              ? 'Часть занятий попадёт в прошлое. Выбери более позднюю дату.'
              : batchEdit &&
                  planned.some((r) => r.start.slice(0, 4) > '2099' || r.start.slice(0, 4) < '2000')
                ? 'Проверь даты серии.'
                : '';
  return {
    repeat,
    toggleRepeat,
    separate,
    setSplit,
    times,
    setDayTime,
    batchEdit,
    scope,
    setScope,
    allCount: all.length,
    originalWeekday,
    weekdayCount: sameDay.length,
    followingCount: following.length,
    days,
    toggleDay,
    until,
    setUntil,
    group,
    canChoose,
    changes,
    planned,
    overlap,
    reason,
  };
}
