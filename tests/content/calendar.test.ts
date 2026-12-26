import { describe, it, expect } from 'vitest';
import {
  weekDays,
  moscowTime,
  baseRows,
  conflicts,
  fromLegacy,
  applyChanges,
  makeChanges,
} from '../../src/features/calendar/lib/calendar';

describe('teacher calendar', () => {
  it('starts on Monday across the year and uses Moscow dates', () => {
    expect(weekDays('2027-01-03')[0]).toBe('2026-12-28');
    expect(moscowTime(new Date('2026-12-31T21:15:00Z'))).toBe('2027-01-01T00:15');
  });
  it('keeps moved dates in history and makes cancelled periods available', () => {
    const rows = baseRows(['student-artem']);
    const original = rows.find((x) => x.start === '2026-12-30T18:30')!;
    expect(original.status).toBe('planned');
    const target = { ...original, start: '2027-01-03T19:00', minutes: 60 };
    const after = applyChanges(rows, makeChanges(target, original));
    expect(after.find((x) => x.id === original.id)?.status).toBe('moved');
    expect(conflicts(after, { ...target, id: '', start: '2027-01-03T19:45' })).toHaveLength(1);
    expect(conflicts(after, { ...target, id: '', start: '2027-01-03T20:00' })).toHaveLength(0);
    expect(conflicts(after, { ...original, id: '' })).toHaveLength(0);
  });
  it('imports browser entries once without overwriting newer cloud edits', () => {
    const rows = baseRows(['student-zlata']);
    const old = { 'student-zlata': { '30.12.2026 19:00': 'cancelled' } };
    const extra = { 'student-zlata': [{ dateTime: '31.12.2026 10:00' }] };
    const changes = fromLegacy(rows, ['student-zlata'], old, extra);
    expect(changes).toHaveLength(2);
    const after = applyChanges(rows, changes);
    expect(fromLegacy(after, ['student-zlata'], old, extra)).toEqual([]);
    expect(
      fromLegacy(
        rows.map((r) => ({ ...r, revision: 2 })),
        ['student-zlata'],
        old,
        {},
      ),
    ).toEqual([]);
  });
});
