export function calculateSubjectAttendance({
  subject,
  baseline,
  minPercentage = 75,
  sessions = [],
  marks = {},
  today,
}) {
  const minPct = Number.isFinite(Number(minPercentage)) ? Number(minPercentage) : 75;
  const baseHeld = Math.max(0, Number(baseline?.held) || 0);
  const baseAttended = Math.max(0, Number(baseline?.attended) || 0);

  let markedHeld = 0;
  let markedAttended = 0;
  let unmarkedFuture = 0;
  let unmarkedPast = 0;

  for (const session of sessions) {
    if (session.subjectId !== subject.id) continue;
    const weight = Number(session.weight) > 0 ? Number(session.weight) : 1;
    const mark = marks[session.id];

    if (mark === 'cancelled') {
      continue;
    }
    if (mark === 'present') {
      markedHeld += weight;
      markedAttended += weight;
    } else if (mark === 'absent') {
      markedHeld += weight;
    } else if (session.date < today) {
      unmarkedPast += weight;
    } else {
      unmarkedFuture += weight;
    }
  }

  const H = baseHeld + markedHeld;
  const A = baseAttended + markedAttended;
  const U = unmarkedPast;
  const R = unmarkedFuture;
  const T = H + U + R;

  const required = T > 0 ? Math.ceil((minPct * T) / 100) : 0;
  const skipBudget = A + R - required;

  const currentHeldIncludingUnmarkedPast = H + U;
  const currentPercentage =
    currentHeldIncludingUnmarkedPast > 0
      ? (A / currentHeldIncludingUnmarkedPast) * 100
      : null;

  const highestPossiblePercentage = T > 0 ? ((A + R) / T) * 100 : null;

  let consecutiveNeeded = 0;
  if (currentHeldIncludingUnmarkedPast > 0 && currentPercentage < minPct) {
    if (skipBudget < 0) {
      consecutiveNeeded = null;
    } else if (minPct >= 100) {
      consecutiveNeeded = A < currentHeldIncludingUnmarkedPast ? null : 0;
    } else {
      const raw =
        (minPct * currentHeldIncludingUnmarkedPast - 100 * A) / (100 - minPct);
      consecutiveNeeded = Math.max(0, Math.ceil(raw));
    }
  }

  return {
    subjectId: subject.id,
    H,
    A,
    U,
    R,
    T,
    required,
    skipBudget,
    currentPercentage,
    highestPossiblePercentage,
    consecutiveNeeded,
    isReachable: skipBudget >= 0,
    hasData: currentHeldIncludingUnmarkedPast > 0,
  };
}

export function getClassSkipLabel(skipBudget, weight = 1) {
  if (skipBudget < 0) {
    return 'Cannot reach target';
  }
  const w = Number(weight) > 0 ? Number(weight) : 1;
  const afterSkip = skipBudget - w;
  if (afterSkip < 0) {
    return "Don't miss";
  }
  if (afterSkip <= 2) {
    return 'Risky';
  }
  return 'Safe';
}

export function formatPct(value) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'No data';
  }
  return `${Number(value.toFixed(2))}%`;
}

export function calculateClassProjection(stats, weight = 1, currentMark = null) {
  if (!stats) {
    return { attendPct: null, skipPct: null, diffPct: null };
  }
  const w = Number(weight) > 0 ? Number(weight) : 1;
  const { A, R, T } = stats;

  let attendNum = A + R;
  let skipNum = A + R - w;
  let denom = T;

  if (currentMark === 'present') {
    attendNum = A + R;
    skipNum = A - w + R;
    denom = T;
  } else if (currentMark === 'absent') {
    attendNum = A + w + R;
    skipNum = A + R;
    denom = T;
  } else if (currentMark === 'cancelled') {
    attendNum = A + R + w;
    skipNum = A + R;
    denom = T + w;
  }

  if (denom <= 0) {
    return { attendPct: null, skipPct: null, diffPct: null };
  }

  const attendPct = (attendNum / denom) * 100;
  const skipPct = (skipNum / denom) * 100;
  const diffPct = skipPct - attendPct;

  return { attendPct, skipPct, diffPct };
}

export function sortSubjectsRiskiestFirst(subjects = [], subjectStatsMap = {}) {
  return [...subjects].sort((a, b) => {
    const sa = subjectStatsMap[a.id];
    const sb = subjectStatsMap[b.id];
    const aHasAny = Boolean(sa && (sa.T > 0 || sa.hasData));
    const bHasAny = Boolean(sb && (sb.T > 0 || sb.hasData));

    if (aHasAny && !bHasAny) return -1;
    if (!aHasAny && bHasAny) return 1;
    if (!aHasAny && !bHasAny) return a.name.localeCompare(b.name);

    if (sa.skipBudget !== sb.skipBudget) {
      return sa.skipBudget - sb.skipBudget;
    }

    const aPct = sa.currentPercentage ?? Number.POSITIVE_INFINITY;
    const bPct = sb.currentPercentage ?? Number.POSITIVE_INFINITY;
    if (aPct !== bPct) {
      return aPct - bPct;
    }
    return a.name.localeCompare(b.name);
  });
}
