const STORAGE_KEY = 'attendance_planner_v1';

export function createEmptyState() {
  return {
    semester: {
      name: '',
      startDate: '',
      lastClassDate: '',
      minPercentage: 75,
    },
    subjects: [],
    routine: [],
    holidays: [],
    baselines: {},
    extraClasses: [],
    swappedDays: [],
    marks: {},
  };
}

export function normalizeState(raw) {
  const empty = createEmptyState();
  if (!raw || typeof raw !== 'object') return empty;

  return {
    semester: {
      name: typeof raw.semester?.name === 'string' ? raw.semester.name : '',
      startDate: typeof raw.semester?.startDate === 'string' ? raw.semester.startDate : '',
      lastClassDate:
        typeof raw.semester?.lastClassDate === 'string' ? raw.semester.lastClassDate : '',
      minPercentage:
        Number.isFinite(Number(raw.semester?.minPercentage)) &&
        Number(raw.semester.minPercentage) > 0 &&
        Number(raw.semester.minPercentage) <= 100
          ? Number(raw.semester.minPercentage)
          : 75,
    },
    subjects: Array.isArray(raw.subjects) ? raw.subjects : [],
    routine: Array.isArray(raw.routine) ? raw.routine : [],
    holidays: Array.isArray(raw.holidays) ? raw.holidays : [],
    baselines: raw.baselines && typeof raw.baselines === 'object' ? raw.baselines : {},
    extraClasses: Array.isArray(raw.extraClasses) ? raw.extraClasses : [],
    swappedDays: Array.isArray(raw.swappedDays) ? raw.swappedDays : [],
    marks: raw.marks && typeof raw.marks === 'object' ? raw.marks : {},
  };
}

export function loadState() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return createEmptyState();
    return normalizeState(JSON.parse(text));
  } catch {
    return createEmptyState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in prototype
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createEmptyState();
}
