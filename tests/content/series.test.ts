import { describe, it, expect } from 'vitest';
import { type Session, applyChanges } from '../../src/features/calendar/lib/calendar';
import {
  repeatWeekly,
  checkBatch,
  upcoming,
  moveSeries,
} from '../../src/features/calendar/lib/series';
describe('weekly series', () => {
  const target: Session = {
    id: '',
    student: 'a',
    start: '2026-12-28T15:00',
    minutes: 60,
    status: 'planned',
    revision: 0,
  };
  const dates = repeatWeekly(target, [1, 3], '2027-01-07', 'series');
  const rows = applyChanges([], dates);
  it('selects only Tuesdays and Thursdays including the final day', () => {
    expect(dates.map((r) => r.start)).toEqual([
      '2026-12-29T15:00',
      '2026-12-31T15:00',
      '2027-01-05T15:00',
      '2027-01-07T15:00',
    ]);
    expect(repeatWeekly(target, [], '2027-01-07', 'series')).toEqual([]);
  });
  it('protects the past, unrelated lessons, exceptions and completed sessions', () => {
    const group = upcoming(
      [
        ...rows.slice(0, 2),
        { ...rows[2], status: 'present' },
        { ...rows[3], status: 'cancelled' },
        { ...rows[3], series: 'other' },
        { ...rows[3], student: 'b' },
      ],
      rows[1],
      '2026-12-30T00:00',
    );
    expect(group).toEqual([rows[1]]);
  });
  it('releases all the old slots before shifting by a week and checks every new date', () => {
    const moved = moveSeries(rows, rows[0], { ...rows[0], start: rows[2].start });
    expect(moved.slice(0, 4).every((r) => r.status === 'moved')).toBe(true);
    expect(checkBatch(rows, moved).overlap).toEqual([]);
    const busy = { ...target, id: 'busy', start: '2027-01-14T15:45' };
    expect(checkBatch([...rows, busy], moved).overlap).toEqual([busy]);
    expect(
      applyChanges(rows, moved).filter((r) => r.status === 'planned' && r.series === 'series'),
    ).toHaveLength(4);
  });
});
