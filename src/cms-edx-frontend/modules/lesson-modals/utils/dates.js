import {
  civilDateToGmtMidnightIso,
  parseCivilDateParts,
  toCivilDateOnly,
} from '../../../utils/dates';

/**
 * Normalize API start/due values into YYYY-MM-DD for date inputs.
 * Uses civil Y/M/D parts — never `new Date("YYYY-MM-DD")`.
 */
export function toDateOnly(value) {
  return toCivilDateOnly(value) || '';
}

/**
 * Persist a date-input value as GMT midnight of that civil date.
 * (Replaces the old local T13:00:00 + offset hack.)
 */
export function toIsoFromDateOnly(value) {
  if (!value) return null;
  return civilDateToGmtMidnightIso(value);
}

export function validateDateRange(start, due) {
  const hasStart = Boolean(start);
  const hasDue = Boolean(due);

  if (!hasStart && !hasDue) {
    return 'Enter a start date, due date, or both.';
  }

  const startParts = hasStart ? parseCivilDateParts(start) : null;
  const dueParts = hasDue ? parseCivilDateParts(due) : null;

  if (hasStart && !startParts) return 'Start date must be valid.';
  if (hasDue && !dueParts) return 'Due date must be valid.';

  if (startParts && dueParts) {
    // Compare via UTC ordinal of civil parts (DST-safe).
    const startUtc = Date.UTC(startParts.year, startParts.month - 1, startParts.day);
    const dueUtc = Date.UTC(dueParts.year, dueParts.month - 1, dueParts.day);
    if (startUtc > dueUtc) return 'Start date cannot be after due date.';
  }

  return '';
}
