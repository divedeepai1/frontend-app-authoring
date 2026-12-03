import {
  calendarDaysBetween,
  calendarDaysOverdue,
  civilDateToGmtMidnightIso,
  getLocalCivilDateString,
  isLessonOpenAt,
  lessonDueEndsAtLocal,
  lessonOpensAtLocal,
  parseCivilDateParts,
  toCivilDateOnly,
} from './dates';

describe('Teacher LMS dates helpers (Benefits Paid pattern)', () => {
  it('parses civil dates without UTC midnight shift', () => {
    expect(parseCivilDateParts('2024-03-10')).toEqual({ year: 2024, month: 3, day: 10 });
    expect(toCivilDateOnly('2024-03-10T00:00:00.000Z')).toBe('2024-03-10');
    expect(civilDateToGmtMidnightIso('2024-03-10')).toBe('2024-03-10T00:00:00.000Z');
  });

  it('builds local open/due bounds from civil Y/M/D', () => {
    const opens = lessonOpensAtLocal('2024-06-15');
    const dueEnds = lessonDueEndsAtLocal('2024-06-15');
    expect(opens.getFullYear()).toBe(2024);
    expect(opens.getMonth()).toBe(5);
    expect(opens.getDate()).toBe(15);
    expect(opens.getHours()).toBe(0);
    expect(opens.getMinutes()).toBe(0);
    expect(dueEnds.getHours()).toBe(23);
    expect(dueEnds.getMinutes()).toBe(59);
    expect(dueEnds.getSeconds()).toBe(59);
    expect(dueEnds.getMilliseconds()).toBe(999);
  });

  it('opens at local midnight and stays open through local end of due day', () => {
    const start = '2024-06-15';
    const due = '2024-06-16';
    expect(isLessonOpenAt(start, due, new Date(2024, 5, 14, 23, 59, 59))).toBe(false);
    expect(isLessonOpenAt(start, due, new Date(2024, 5, 15, 0, 0, 0))).toBe(true);
    expect(isLessonOpenAt(start, due, new Date(2024, 5, 16, 23, 59, 59))).toBe(true);
    expect(isLessonOpenAt(start, due, new Date(2024, 5, 17, 0, 0, 0))).toBe(false);
  });

  it('counts calendar days without relying on wall-clock day length alone for ordering', () => {
    expect(calendarDaysBetween('2024-03-09', '2024-03-11')).toBe(2);
    // US spring-forward weekend (2024-03-10): still 1 civil day.
    expect(calendarDaysBetween('2024-03-09', '2024-03-10')).toBe(1);
  });

  it('computes overdue after local end of due day', () => {
    expect(calendarDaysOverdue('2024-06-15', new Date(2024, 5, 15, 12, 0, 0))).toBe(0);
    expect(calendarDaysOverdue('2024-06-15', new Date(2024, 5, 16, 0, 0, 1))).toBe(1);
    expect(calendarDaysOverdue('2024-06-15', new Date(2024, 5, 17, 8, 0, 0))).toBe(2);
  });

  it('returns viewer-local today string', () => {
    const now = new Date(2024, 0, 5, 22, 30, 0);
    expect(getLocalCivilDateString(now)).toBe('2024-01-05');
  });
});
