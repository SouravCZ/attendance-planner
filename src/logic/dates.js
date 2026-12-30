export const WEEKDAYS = [
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' },
  { value: 0, label: 'Sunday', short: 'Sun' },
];

export function isValidDateStr(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function parseLocalDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return { year, month, day };
}

export function formatLocalDate(year, month, day) {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toLocalDateObj(dateStr) {
  const { year, month, day } = parseLocalDate(dateStr);
  return new Date(year, month - 1, day);
}

export function fromLocalDateObj(dt) {
  return formatLocalDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

export function getTodayLocal() {
  return fromLocalDateObj(new Date());
}

export function addDays(dateStr, days) {
  const { year, month, day } = parseLocalDate(dateStr);
  const dt = new Date(year, month - 1, day + days);
  return fromLocalDateObj(dt);
}

export function getWeekday(dateStr) {
  return toLocalDateObj(dateStr).getDay();
}

export function getWeekdayLabel(weekday) {
  const found = WEEKDAYS.find((w) => w.value === Number(weekday));
  return found ? found.label : '';
}

export function getWeekdayShort(weekday) {
  const found = WEEKDAYS.find((w) => w.value === Number(weekday));
  return found ? found.short : '';
}

export function maxDate(a, b) {
  return a >= b ? a : b;
}

export function minDate(a, b) {
  return a <= b ? a : b;
}

export function eachDateInRange(startStr, endStr) {
  if (!isValidDateStr(startStr) || !isValidDateStr(endStr) || startStr > endStr) {
    return [];
  }
  const result = [];
  let current = startStr;
  while (current <= endStr) {
    result.push(current);
    current = addDays(current, 1);
  }
  return result;
}

export function formatDisplayDate(dateStr) {
  if (!isValidDateStr(dateStr)) return dateStr || '';
  const dt = toLocalDateObj(dateStr);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
