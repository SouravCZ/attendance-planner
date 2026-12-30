import { addDays, eachDateInRange, getWeekday, isValidDateStr, maxDate } from './dates.js';

function normalizeWeight(w) {
  const n = Number(w);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function isHolidayDate(dateStr, holidays = []) {
  return holidays.some((h) => {
    if (!h?.startDate) return false;
    const end = h.endDate || h.startDate;
    return dateStr >= h.startDate && dateStr <= end;
  });
}

export function getHolidayLabel(dateStr, holidays = []) {
  const found = holidays.find((h) => {
    if (!h?.startDate) return false;
    const end = h.endDate || h.startDate;
    return dateStr >= h.startDate && dateStr <= end;
  });
  return found ? found.label || 'Holiday' : null;
}

export function generateSessions({
  semester,
  subjects = [],
  routine = [],
  holidays = [],
  baselines = {},
  extraClasses = [],
  swappedDays = [],
}) {
  if (
    !semester ||
    !isValidDateStr(semester.startDate) ||
    !isValidDateStr(semester.lastClassDate) ||
    semester.startDate > semester.lastClassDate
  ) {
    return [];
  }

  const subjectIds = new Set(subjects.map((s) => s.id));
  const subjectStartMap = new Map();
  let earliestStart = null;

  for (const subject of subjects) {
    const baseline = baselines[subject.id];
    let start = semester.startDate;
    if (baseline && isValidDateStr(baseline.asOfDate)) {
      start = maxDate(addDays(baseline.asOfDate, 1), semester.startDate);
    }
    if (start <= semester.lastClassDate) {
      subjectStartMap.set(subject.id, start);
      if (!earliestStart || start < earliestStart) {
        earliestStart = start;
      }
    }
  }

  if (!earliestStart) {
    return [];
  }

  const swapMap = new Map();
  for (const swap of swappedDays) {
    if (swap && isValidDateStr(swap.date) && swap.followWeekday !== undefined && swap.followWeekday !== '') {
      swapMap.set(swap.date, Number(swap.followWeekday));
    }
  }

  const extraByDate = new Map();
  for (const extra of extraClasses) {
    if (!extra || !isValidDateStr(extra.date) || !subjectIds.has(extra.subjectId)) continue;
    if (!extraByDate.has(extra.date)) extraByDate.set(extra.date, []);
    extraByDate.get(extra.date).push(extra);
  }

  const sessions = [];
  const dates = eachDateInRange(earliestStart, semester.lastClassDate);

  for (const date of dates) {
    const holiday = isHolidayDate(date, holidays);
    const actualWeekday = getWeekday(date);
    const hasSwap = swapMap.has(date);
    const effectiveWeekday = hasSwap ? swapMap.get(date) : actualWeekday;

    if (!holiday) {
      for (const slot of routine) {
        if (Number(slot.weekday) !== effectiveWeekday) continue;
        const subjectStart = subjectStartMap.get(slot.subjectId);
        if (!subjectStart || date < subjectStart) continue;

        sessions.push({
          id: `routine:${date}:${slot.id}`,
          date,
          time: slot.time || '',
          subjectId: slot.subjectId,
          weight: normalizeWeight(slot.weight),
          source: 'routine',
          swappedFrom: hasSwap ? actualWeekday : null,
        });
      }
    }

    const extras = extraByDate.get(date) || [];
    for (const extra of extras) {
      const subjectStart = subjectStartMap.get(extra.subjectId);
      if (!subjectStart || date < subjectStart) continue;

      sessions.push({
        id: `extra:${date}:${extra.id}`,
        date,
        time: extra.time || '',
        subjectId: extra.subjectId,
        weight: normalizeWeight(extra.weight),
        source: 'extra',
        label: extra.label || '',
      });
    }
  }

  sessions.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.time !== b.time) return a.time.localeCompare(b.time);
    return a.id.localeCompare(b.id);
  });

  return sessions;
}
