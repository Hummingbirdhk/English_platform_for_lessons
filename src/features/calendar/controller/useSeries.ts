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
  const [whole, setWhole] = useState(false);
  const [days, setDays] = useState<number[]>([]);
  const [until, setUntil] = useState('');
  const [id] = useState(() => crypto.randomUUID());
  const now = moscowTime();
  const group = old ? upcoming(rows, old, now) : [];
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
  const changes = !valid
    ? []
    : repeat
      ? repeatWeekly(target, days, until, id)
      : whole && old
        ? moveSeries(group, old, target)
        : makeChanges(target, old);
  const { planned, overlap } = checkBatch(rows, changes);
  const reason =
    whole && !canChoose
      ? 'Расписание изменилось. Открой занятие заново.'
      : repeat && !days.length
        ? 'Выбери дни недели.'
        : repeat && !planned.length
          ? 'В этом интервале нет выбранных дней.'
          : repeat && planned.length > 500
            ? 'Сократи период до 500 занятий.'
            : whole && planned.some((r) => r.start < now)
              ? 'Часть занятий попадёт в прошлое. Выбери более позднюю дату.'
              : whole &&
                  planned.some((r) => r.start.slice(0, 4) > '2099' || r.start.slice(0, 4) < '2000')
                ? 'Проверь даты серии.'
                : '';
  return {
    repeat,
    toggleRepeat,
    whole,
    setWhole,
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
