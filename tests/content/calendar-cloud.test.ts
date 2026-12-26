import { describe, it, expect, vi } from 'vitest';
import { ownDates, readCalendar, writeCalendar } from '../../src/features/calendar/lib/storage';
import { makeChanges } from '../../src/features/calendar/lib/calendar';

const api = vi.hoisted(() => ({ select: vi.fn(), insert: vi.fn() }));
vi.mock('../../src/shared/config/cloud', () => ({ isCloudConfigured: true, cloudClient: api }));

describe('cloud calendar', () => {
  const student = 'student-varya';
  const record = {
    id: 'existing',
    student_id: student,
    lesson_at: '2027-01-03T22:00:00+00:00',
    duration_minutes: 60,
    status: 'planned',
    revision: 3,
    reschedule_note: null,
  };
  it('uses the Moscow date and excludes cancelled lessons from the student date picker', async () => {
    api.select.mockResolvedValueOnce([
      record,
      { ...record, status: 'cancelled', lesson_at: '2027-01-05T12:00:00Z' },
    ]);
    expect(await ownDates(student)).toEqual(['2027-01-04']);
    expect(api.select).toHaveBeenCalledWith(
      'attendance',
      expect.stringContaining('student_id=eq.student-varya'),
    );
  });
  it('sends one atomic move and reports conflicts instead of silently saving offline', async () => {
    api.select.mockResolvedValueOnce([record]);
    const rows = await readCalendar([student]);
    const changes = makeChanges({ ...rows[0], start: '2027-01-09T15:00' }, rows[0]);
    api.insert.mockRejectedValueOnce(new Error('calendar_changed'));
    await expect(writeCalendar(rows, changes)).rejects.toThrow('calendar_changed');
    expect(rows[0].status).toBe('planned');
    expect(api.insert).toHaveBeenCalledWith('rpc/save_calendar_changes', {
      changes: [
        expect.objectContaining({
          id: 'existing',
          revision: 3,
          status: 'moved',
          start: '2027-01-04T01:00',
        }),
        expect.objectContaining({ id: '', status: 'planned', start: '2027-01-09T15:00' }),
      ],
    });
    api.insert.mockResolvedValueOnce([
      { id: 'existing', revision: 4 },
      { id: 'new', revision: 1 },
    ]);
    expect((await writeCalendar(rows, changes)).map((r) => [r.id, r.status])).toEqual([
      ['existing', 'moved'],
      ['new', 'planned'],
    ]);
  });
});
