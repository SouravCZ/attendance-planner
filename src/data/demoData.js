import { addDays, getTodayLocal, getWeekday } from '../logic/dates.js';

export function createDemoData(today = getTodayLocal()) {
  const startDate = addDays(today, -35);
  const lastClassDate = addDays(today, 45);
  const asOfDate = addDays(today, -4);

  const subjects = [
    { id: 'sub-cs301', name: 'Data Structures', code: 'CS301' },
    { id: 'sub-cs302', name: 'Operating Systems', code: 'CS302' },
    { id: 'sub-cs303', name: 'DBMS Lab', code: 'CS303L' },
    { id: 'sub-ma301', name: 'Discrete Math', code: 'MA301' },
  ];

  const routine = [
    // Monday
    { id: 'r-mon-1', weekday: 1, time: '09:00', subjectId: 'sub-cs301', weight: 1 },
    { id: 'r-mon-2', weekday: 1, time: '10:00', subjectId: 'sub-cs302', weight: 1 },
    { id: 'r-mon-3', weekday: 1, time: '14:00', subjectId: 'sub-cs303', weight: 2 },
    // Tuesday
    { id: 'r-tue-1', weekday: 2, time: '09:00', subjectId: 'sub-ma301', weight: 1 },
    { id: 'r-tue-2', weekday: 2, time: '11:00', subjectId: 'sub-cs301', weight: 1 },
    // Wednesday
    { id: 'r-wed-1', weekday: 3, time: '10:00', subjectId: 'sub-cs302', weight: 1 },
    { id: 'r-wed-2', weekday: 3, time: '11:00', subjectId: 'sub-ma301', weight: 1 },
    // Thursday
    { id: 'r-thu-1', weekday: 4, time: '09:00', subjectId: 'sub-cs301', weight: 1 },
    { id: 'r-thu-2', weekday: 4, time: '14:00', subjectId: 'sub-cs303', weight: 2 },
    // Friday
    { id: 'r-fri-1', weekday: 5, time: '09:00', subjectId: 'sub-cs302', weight: 1 },
    { id: 'r-fri-2', weekday: 5, time: '10:00', subjectId: 'sub-ma301', weight: 1 },
    // Saturday
    { id: 'r-sat-1', weekday: 6, time: '10:00', subjectId: 'sub-cs301', weight: 1 },
  ];

  // Ensure today and tomorrow have classes even if today is Friday/Saturday/Sunday
  const todayWd = getWeekday(today);
  if (todayWd === 0) {
    routine.push({ id: 'r-sun-demo', weekday: 0, time: '10:00', subjectId: 'sub-cs301', weight: 1 });
  }

  const holidays = [
    {
      id: 'hol-1',
      startDate: addDays(today, 10),
      endDate: addDays(today, 11),
      label: 'Mid-Sem Break (Demo)',
    },
  ];

  const baselines = {
    'sub-cs301': { held: 20, attended: 17, asOfDate },
    'sub-cs302': { held: 16, attended: 11, asOfDate },
    'sub-cs303': { held: 16, attended: 14, asOfDate },
    'sub-ma301': { held: 15, attended: 8, asOfDate },
  };

  const extraClasses = [
    {
      id: 'ext-1',
      date: addDays(today, 1),
      time: '16:00',
      subjectId: 'sub-cs302',
      weight: 1,
      label: 'Tutorial Makeup',
    },
  ];

  const swappedDays = [
    {
      id: 'swap-1',
      date: addDays(today, 6),
      followWeekday: 1,
      label: 'Follows Monday routine',
    },
  ];

  return {
    semester: {
      name: 'Demo Semester',
      startDate,
      lastClassDate,
      minPercentage: 75,
    },
    subjects,
    routine,
    holidays,
    baselines,
    extraClasses,
    swappedDays,
    marks: {},
  };
}
