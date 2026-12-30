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

    results.push({
      subject,
      skippedCount: affectedSessions.length,
      skippedWeight,
      beforeBudget,
      afterBudget,
      beforeProjectedPct,
      afterProjectedPct,
      reachableAfter: afterBudget >= 0,
    });
  }

  return results;
}
