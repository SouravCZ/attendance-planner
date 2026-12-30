import { calculateSubjectAttendance } from './attendance.js';

export function simulateLeave({
  dates = [],
  sessions = [],
  marks = {},
  subjects = [],
  baselines = {},
  minPercentage = 75,
  today,
}) {
  const dateSet = new Set(dates);
  if (dateSet.size === 0) return [];

  const results = [];

  for (const subject of subjects) {
    const subjectSessions = sessions.filter((s) => s.subjectId === subject.id);
    const affectedSessions = subjectSessions.filter(
      (s) => dateSet.has(s.date) && s.date >= today && !marks[s.id]
    );

    if (affectedSessions.length === 0) continue;

    const skippedWeight = affectedSessions.reduce(
      (sum, s) => sum + (Number(s.weight) > 0 ? Number(s.weight) : 1),
      0
    );

    const stats = calculateSubjectAttendance({
      subject,
      baseline: baselines[subject.id],
      minPercentage,
      sessions: subjectSessions,
      marks,
      today,
    });

    const beforeBudget = stats.skipBudget;
    const afterBudget = beforeBudget - skippedWeight;
    const beforeProjectedPct =
      stats.T > 0 ? ((stats.A + stats.R) / stats.T) * 100 : null;
    const afterProjectedPct =
      stats.T > 0 ? ((stats.A + stats.R - skippedWeight) / stats.T) * 100 : null;
    const reachableAfter = afterBudget >= 0;

    const otherFutureSessions = subjectSessions.filter(
      (s) => s.date >= today && !marks[s.id] && !dateSet.has(s.date)
    );

    const neededWeight = reachableAfter ? Math.max(0, stats.required - stats.A) : null;
    const mustAttendClasses = [];
    if (reachableAfter && neededWeight > 0) {
      let acc = 0;
      for (const s of otherFutureSessions) {
        if (acc >= neededWeight) break;
        mustAttendClasses.push(s);
        acc += Number(s.weight) > 0 ? Number(s.weight) : 1;
      }
    }

    results.push({
      subject,
      skippedCount: affectedSessions.length,
      skippedWeight,
      beforeBudget,
      afterBudget,
      beforeProjectedPct,
      afterProjectedPct,
      reachableAfter,
      neededWeight,
      remainingOtherCount: otherFutureSessions.length,
      mustAttendClasses,
    });
  }

  return results;
}
