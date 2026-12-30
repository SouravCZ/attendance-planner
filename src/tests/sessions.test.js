import { describe, expect, it } from 'vitest';
import { generateSessions } from '../logic/sessions.js';
import { calculateSubjectAttendance } from '../logic/attendance.js';

describe('generateSessions', () => {
  it('excludes holidays, counts lab weight 2 twice, and applies swapped day routine', () => {
    // 2026-03-02 = Monday (1)
    // 2026-03-03 = Tuesday (2) -> marked as Holiday
    // 2026-03-07 = Saturday (6) -> swapped to follow Monday (1) routine
    const semester = {
      name: 'Spring',
      startDate: '2026-03-02',
      lastClassDate: '2026-03-07',
      minPercentage: 75,
    };

    const subjects = [
      { id: 'lec', name: 'Theory' },
      { id: 'lab', name: 'Lab' },
    ];

    const routine = [
      { id: 'r-mon-lec', weekday: 1, time: '09:00', subjectId: 'lec', weight: 1 },
      { id: 'r-mon-lab', weekday: 1, time: '14:00', subjectId: 'lab', weight: 2 },
      { id: 'r-tue-lec', weekday: 2, time: '10:00', subjectId: 'lec', weight: 1 },
    ];

    const holidays = [
      { id: 'h1', startDate: '2026-03-03', endDate: '2026-03-03', label: 'Break' },
    ];

    const swappedDays = [
      { id: 'sw1', date: '2026-03-07', followWeekday: 1, label: 'Sat follows Mon' },
    ];

    const sessions = generateSessions({
      semester,
      subjects,
      routine,
      holidays,
      baselines: {
        lec: { held: 0, attended: 0, asOfDate: '2026-03-01' },
        lab: { held: 0, attended: 0, asOfDate: '2026-03-01' },
      },
      extraClasses: [],
      swappedDays,
    });

    // Monday 03-02: lec (1) + lab (2)
    // Tuesday 03-03: holiday -> 0 sessions
    // Saturday 03-07: swapped to Monday -> lec (1) + lab (2)
    expect(sessions.map((s) => `${s.date}:${s.subjectId}:${s.weight}`)).toEqual([
      '2026-03-02:lec:1',
      '2026-03-02:lab:2',
      '2026-03-07:lec:1',
      '2026-03-07:lab:2',
    ]);

    const labStats = calculateSubjectAttendance({
      subject: subjects[1],
      baseline: { held: 0, attended: 0, asOfDate: '2026-03-01' },
      minPercentage: 75,
      sessions,
      marks: { 'routine:2026-03-02:r-mon-lab': 'present' },
      today: '2026-03-05',
    });

    // Lab weight 2 counts twice in H, A, and R
    expect(labStats.H).toBe(2);
    expect(labStats.A).toBe(2);
    expect(labStats.R).toBe(2);
    expect(labStats.T).toBe(4);
  });
});
