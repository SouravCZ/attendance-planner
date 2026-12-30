import { describe, expect, it } from 'vitest';
import {
  calculateClassProjection,
  calculateSubjectAttendance,
  formatPct,
  getClassSkipLabel,
  sortSubjectsRiskiestFirst,
} from '../logic/attendance.js';
import { simulateLeave } from '../logic/simulate.js';

function makeFutureSessions(subjectId, count, startDate = '2026-03-10', weight = 1) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `s-${subjectId}-${idx}`,
    date: startDate,
    time: '09:00',
    subjectId,
    weight,
  }));
}

describe('calculateSubjectAttendance', () => {
  it('Held 40, attended 28, remaining 60, unmarked past 0 -> budget 13, 70%, 8 consecutive', () => {
    const subject = { id: 'sub1', name: 'Math' };
    const sessions = makeFutureSessions('sub1', 60, '2026-03-10', 1);

    const stats = calculateSubjectAttendance({
      subject,
      baseline: { held: 40, attended: 28, asOfDate: '2026-03-01' },
      minPercentage: 75,
      sessions,
      marks: {},
      today: '2026-03-05',
    });

    expect(stats.H).toBe(40);
    expect(stats.A).toBe(28);
    expect(stats.R).toBe(60);
    expect(stats.U).toBe(0);
    expect(stats.T).toBe(100);
    expect(stats.required).toBe(75);
    expect(stats.skipBudget).toBe(13);
    expect(stats.currentPercentage).toBeCloseTo(70, 5);
    expect(stats.consecutiveNeeded).toBe(8);
  });

  it('Held 20, attended 10, remaining 10, unmarked past 0 -> budget -3, highest 66.67%', () => {
    const subject = { id: 'sub2', name: 'OS' };
    const sessions = makeFutureSessions('sub2', 10, '2026-03-10', 1);

    const stats = calculateSubjectAttendance({
      subject,
      baseline: { held: 20, attended: 10, asOfDate: '2026-03-01' },
      minPercentage: 75,
      sessions,
      marks: {},
      today: '2026-03-05',
    });

    expect(stats.T).toBe(30);
    expect(stats.required).toBe(23);
    expect(stats.skipBudget).toBe(-3);
    expect(stats.isReachable).toBe(false);
    expect(formatPct(stats.highestPossiblePercentage)).toBe('66.67%');
  });

  it('excludes cancelled classes from H, A, R, U, and T', () => {
    const subject = { id: 'sub3', name: 'DBMS' };
    const sessions = [
      { id: 's1', date: '2026-03-03', subjectId: 'sub3', weight: 1 },
      { id: 's2', date: '2026-03-04', subjectId: 'sub3', weight: 1 },
      { id: 's3', date: '2026-03-10', subjectId: 'sub3', weight: 1 },
    ];

    const stats = calculateSubjectAttendance({
      subject,
      baseline: { held: 10, attended: 8, asOfDate: '2026-03-01' },
      minPercentage: 75,
      sessions,
      marks: {
        s1: 'present',
        s2: 'cancelled',
      },
      today: '2026-03-05',
    });

    expect(stats.H).toBe(11);
    expect(stats.A).toBe(9);
    expect(stats.U).toBe(0);
    expect(stats.R).toBe(1);
    expect(stats.T).toBe(12);
  });

  it('returns null percentage ("No data") when no classes are held', () => {
    const subject = { id: 'sub4', name: 'AI' };
    const stats = calculateSubjectAttendance({
      subject,
      baseline: { held: 0, attended: 0, asOfDate: '2026-03-01' },
      minPercentage: 75,
      sessions: [],
      marks: {},
      today: '2026-03-05',
    });

    expect(stats.hasData).toBe(false);
    expect(stats.currentPercentage).toBeNull();
    expect(formatPct(stats.currentPercentage)).toBe('No data');
  });

  it('treats unmarked past sessions as missed in current percentage and T', () => {
    const subject = { id: 'sub5', name: 'CN' };
    const sessions = [
      { id: 'past-1', date: '2026-03-02', subjectId: 'sub5', weight: 1 },
      { id: 'fut-1', date: '2026-03-10', subjectId: 'sub5', weight: 1 },
    ];

    const stats = calculateSubjectAttendance({
      subject,
      baseline: { held: 3, attended: 3, asOfDate: '2026-03-01' },
      minPercentage: 75,
      sessions,
      marks: {},
      today: '2026-03-05',
    });

    expect(stats.H).toBe(3);
    expect(stats.U).toBe(1);
    expect(stats.R).toBe(1);
    expect(stats.T).toBe(5);
    expect(stats.currentPercentage).toBeCloseTo(75, 5);
  });

  it('assigns correct class skip labels based on remaining budget after weight', () => {
    expect(getClassSkipLabel(-1, 1)).toBe('Cannot reach target');
    expect(getClassSkipLabel(0, 1)).toBe("Don't miss");
    expect(getClassSkipLabel(1, 2)).toBe("Don't miss");
    expect(getClassSkipLabel(2, 2)).toBe('Risky');
    expect(getClassSkipLabel(3, 1)).toBe('Risky');
    expect(getClassSkipLabel(4, 1)).toBe('Safe');
  });

  it('simulates multiple leave dates together without mutating data', () => {
    const subject = { id: 'sub6', name: 'SE' };
    const sessions = [
      { id: 'a', date: '2026-03-06', subjectId: 'sub6', weight: 1 },
      { id: 'b', date: '2026-03-07', subjectId: 'sub6', weight: 2 },
      { id: 'c', date: '2026-03-08', subjectId: 'sub6', weight: 1 },
    ];

    const sim = simulateLeave({
      dates: ['2026-03-06', '2026-03-07'],
      sessions,
      marks: {},
      subjects: [subject],
      baselines: { sub6: { held: 6, attended: 6, asOfDate: '2026-03-01' } },
      minPercentage: 75,
      today: '2026-03-05',
    });

    expect(sim).toHaveLength(1);
    expect(sim[0].skippedWeight).toBe(3);
    expect(sim[0].beforeBudget).toBe(2); // T=10, req=8, A+R=10 -> budget 2
    expect(sim[0].afterBudget).toBe(-1);
    expect(sim[0].beforeProjectedPct).toBeCloseTo(100, 5);
    expect(sim[0].afterProjectedPct).toBeCloseTo(70, 5);
    expect(sim[0].reachableAfter).toBe(false);
    expect(sim[0].neededWeight).toBeNull();
    expect(sim[0].mustAttendClasses).toEqual([]);
  });

  it('lists upcoming classes that must be attended when leave is possible', () => {
    const subject = { id: 'sub7', name: 'Algorithms' };
    const sessions = [
      { id: 'c1', date: '2026-03-06', time: '09:00', subjectId: 'sub7', weight: 1 },
      { id: 'c2', date: '2026-03-07', time: '09:00', subjectId: 'sub7', weight: 1 },
      { id: 'c3', date: '2026-03-08', time: '09:00', subjectId: 'sub7', weight: 1 },
      { id: 'c4', date: '2026-03-09', time: '09:00', subjectId: 'sub7', weight: 1 },
    ];

    // Baseline: held 6, attended 5. Remaining: 4 -> T = 10, required = ceil(7.5) = 8.
    // Skip c1 (wt 1): afterBudget = 5 + 4 - 8 - 1 = 0 -> reachable, needs 3 more (8 - 5 = 3).
    const sim = simulateLeave({
      dates: ['2026-03-06'],
      sessions,
      marks: {},
      subjects: [subject],
      baselines: { sub7: { held: 6, attended: 5, asOfDate: '2026-03-01' } },
      minPercentage: 75,
      today: '2026-03-05',
    });

    expect(sim).toHaveLength(1);
    expect(sim[0].reachableAfter).toBe(true);
    expect(sim[0].neededWeight).toBe(3);
    expect(sim[0].mustAttendClasses.map((c) => c.id)).toEqual(['c2', 'c3', 'c4']);
  });

  it('calculates per-class attend vs skip projection and difference', () => {
    const stats = { A: 7, R: 3, T: 10 };
    const proj = calculateClassProjection(stats, 1, null);
    expect(proj.attendPct).toBeCloseTo(100, 5);
    expect(proj.skipPct).toBeCloseTo(90, 5);
    expect(proj.diffPct).toBeCloseTo(-10, 5);

    const labProj = calculateClassProjection(stats, 2, null);
    expect(labProj.attendPct).toBeCloseTo(100, 5);
    expect(labProj.skipPct).toBeCloseTo(80, 5);
    expect(labProj.diffPct).toBeCloseTo(-20, 5);
  });

  it('sorts subjects riskiest first by skip budget', () => {
    const subjects = [
      { id: 'safe', name: 'Safe Sub' },
      { id: 'nodata', name: 'Empty Sub' },
      { id: 'risky', name: 'Risky Sub' },
      { id: 'unreach', name: 'Unreachable Sub' },
    ];
    const map = {
      safe: { T: 20, hasData: true, skipBudget: 5, currentPercentage: 85 },
      nodata: { T: 0, hasData: false, skipBudget: 0, currentPercentage: null },
      risky: { T: 20, hasData: true, skipBudget: 1, currentPercentage: 72 },
      unreach: { T: 20, hasData: true, skipBudget: -2, currentPercentage: 50 },
    };

    const sorted = sortSubjectsRiskiestFirst(subjects, map);
    expect(sorted.map((s) => s.id)).toEqual(['unreach', 'risky', 'safe', 'nodata']);
  });
});
