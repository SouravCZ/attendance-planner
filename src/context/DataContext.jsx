import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getTodayLocal } from '../logic/dates.js';
import { generateSessions } from '../logic/sessions.js';
import { calculateSubjectAttendance } from '../logic/attendance.js';
import { clearState, loadState, saveState } from '../storage/storage.js';
import { createDemoData } from '../data/demoData.js';

const DataContext = createContext(null);

export function makeId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function DataProvider({ children }) {
  const [state, setState] = useState(() => loadState());
  const [lastBulkUndo, setLastBulkUndo] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState({ routine: null, holiday: null });
  const today = getTodayLocal();

  useEffect(() => {
    saveState(state);
  }, [state]);

  const sessions = useMemo(
    () =>
      generateSessions({
        semester: state.semester,
        subjects: state.subjects,
        routine: state.routine,
        holidays: state.holidays,
        baselines: state.baselines,
        extraClasses: state.extraClasses,
        swappedDays: state.swappedDays,
      }),
    [state]
  );

  const subjectStatsMap = useMemo(() => {
    const map = {};
    for (const subject of state.subjects) {
      map[subject.id] = calculateSubjectAttendance({
        subject,
        baseline: state.baselines[subject.id],
        minPercentage: state.semester.minPercentage,
        sessions,
        marks: state.marks,
        today,
      });
    }
    return map;
  }, [state.subjects, state.baselines, state.semester.minPercentage, state.marks, sessions, today]);

  const unmarkedPastCount = useMemo(() => {
    return sessions.filter((s) => s.date < today && !state.marks[s.id]).length;
  }, [sessions, today, state.marks]);

  const setMark = (sessionId, status) => {
    setLastBulkUndo(null);
    setState((prev) => {
      const nextMarks = { ...prev.marks };
      if (!status) {
        delete nextMarks[sessionId];
      } else {
        nextMarks[sessionId] = status;
      }
      return { ...prev, marks: nextMarks };
    });
  };

  const setBulkMarks = (sessionIds, status, label) => {
    if (!sessionIds || sessionIds.length === 0) return;
    setState((prev) => {
      const previousSubset = {};
      const nextMarks = { ...prev.marks };
      for (const id of sessionIds) {
        previousSubset[id] = prev.marks[id] ?? null;
        if (!status) {
          delete nextMarks[id];
        } else {
          nextMarks[id] = status;
        }
      }
      setLastBulkUndo({ label, previousSubset });
      return { ...prev, marks: nextMarks };
    });
  };

  const undoBulkMark = () => {
    if (!lastBulkUndo) return;
    const { previousSubset } = lastBulkUndo;
    setState((prev) => {
      const nextMarks = { ...prev.marks };
      for (const [id, oldStatus] of Object.entries(previousSubset)) {
        if (!oldStatus) {
          delete nextMarks[id];
        } else {
          nextMarks[id] = oldStatus;
        }
      }
      return { ...prev, marks: nextMarks };
    });
    setLastBulkUndo(null);
  };

  const setUploadedFile = (kind, file) => {
    setUploadedFiles((prev) => {
      const old = prev[kind];
      if (old?.previewUrl) {
        URL.revokeObjectURL(old.previewUrl);
      }
      if (!file) {
        return { ...prev, [kind]: null };
      }
      const isImage = file.type.startsWith('image/');
      return {
        ...prev,
        [kind]: {
          name: file.name,
          size: file.size,
          type: file.type,
          isImage,
          previewUrl: isImage ? URL.createObjectURL(file) : null,
        },
      };
    });
  };

  const updateSemester = (patch) => {
    setState((prev) => ({
      ...prev,
      semester: { ...prev.semester, ...patch },
    }));
  };

  const addSubject = ({ name, code }) => {
    const id = makeId('sub');
    setState((prev) => ({
      ...prev,
      subjects: [...prev.subjects, { id, name: name.trim(), code: code.trim() }],
    }));
  };

  const updateSubject = (id, patch) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const deleteSubject = (id) => {
    setState((prev) => {
      const nextBaselines = { ...prev.baselines };
      delete nextBaselines[id];
      return {
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        routine: prev.routine.filter((r) => r.subjectId !== id),
        extraClasses: prev.extraClasses.filter((e) => e.subjectId !== id),
        baselines: nextBaselines,
      };
    });
  };

  const addRoutineSlot = ({ weekday, time, subjectId, weight }) => {
    setState((prev) => ({
      ...prev,
      routine: [
        ...prev.routine,
        {
          id: makeId('slot'),
          weekday: Number(weekday),
          time: time || '',
          subjectId,
          weight: Number(weight) > 0 ? Number(weight) : 1,
        },
      ],
    }));
  };

  const deleteRoutineSlot = (id) => {
    setState((prev) => ({
      ...prev,
      routine: prev.routine.filter((r) => r.id !== id),
    }));
  };

  const addHoliday = ({ startDate, endDate, label }) => {
    setState((prev) => ({
      ...prev,
      holidays: [
        ...prev.holidays,
        {
          id: makeId('hol'),
          startDate,
          endDate: endDate || startDate,
          label: label.trim() || 'Holiday',
        },
      ],
    }));
  };

  const deleteHoliday = (id) => {
    setState((prev) => ({
      ...prev,
      holidays: prev.holidays.filter((h) => h.id !== id),
    }));
  };

  const setBaseline = (subjectId, { held, attended, asOfDate }) => {
    setState((prev) => ({
      ...prev,
      baselines: {
        ...prev.baselines,
        [subjectId]: {
          held: Math.max(0, Number(held) || 0),
          attended: Math.max(0, Number(attended) || 0),
          asOfDate: asOfDate || '',
        },
      },
    }));
  };

  const addExtraClass = ({ date, time, subjectId, weight, label }) => {
    setState((prev) => ({
      ...prev,
      extraClasses: [
        ...prev.extraClasses,
        {
          id: makeId('ext'),
          date,
          time: time || '',
          subjectId,
          weight: Number(weight) > 0 ? Number(weight) : 1,
          label: (label || '').trim(),
        },
      ],
    }));
  };

  const deleteExtraClass = (id) => {
    setState((prev) => ({
      ...prev,
      extraClasses: prev.extraClasses.filter((e) => e.id !== id),
    }));
  };

  const addSwappedDay = ({ date, followWeekday, label }) => {
    setState((prev) => ({
      ...prev,
      swappedDays: [
        ...prev.swappedDays.filter((s) => s.date !== date),
        {
          id: makeId('swap'),
          date,
          followWeekday: Number(followWeekday),
          label: (label || '').trim(),
        },
      ],
    }));
  };

  const deleteSwappedDay = (id) => {
    setState((prev) => ({
      ...prev,
      swappedDays: prev.swappedDays.filter((s) => s.id !== id),
    }));
  };

  const loadDemo = () => {
    setState(createDemoData(today));
  };

  const replaceState = (nextState) => {
    setState(nextState);
  };

  const resetAll = () => {
    setState(clearState());
  };

  const value = {
    state,
    today,
    sessions,
    subjectStatsMap,
    unmarkedPastCount,
    lastBulkUndo,
    uploadedFiles,
    setMark,
    setBulkMarks,
    undoBulkMark,
    setUploadedFile,
    updateSemester,
    addSubject,
    updateSubject,
    deleteSubject,
    addRoutineSlot,
    deleteRoutineSlot,
    addHoliday,
    deleteHoliday,
    setBaseline,
    addExtraClass,
    deleteExtraClass,
    addSwappedDay,
    deleteSwappedDay,
    loadDemo,
    replaceState,
    resetAll,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
