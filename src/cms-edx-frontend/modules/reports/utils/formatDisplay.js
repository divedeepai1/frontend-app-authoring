import {
  formatCivilDateLocal,
  formatInstantLocalDateTime,
  isCivilDateString,
  parseCivilDateParts,
} from '../../../utils/dates';

const EMPTY_DISPLAY = '—';

function isBlank(value) {
  return value == null || String(value).trim() === '';
}

function isNaToken(value) {
  const text = String(value).trim().toLowerCase();
  return text === 'n/a' || text === 'na' || text === 'null' || text === 'none';
}

/**
 * Parse API dates for report UX.
 * Civil date-only → local calendar date; GMT instants → local date/time.
 * Never hard-codes a timeZone / en-US-only locale.
 */
export function formatReportDate(value, { includeTime = true } = {}) {
  if (isBlank(value) || isNaToken(value)) return EMPTY_DISPLAY;

  const text = value instanceof Date ? null : String(value).trim();
  if (text && (isCivilDateString(text) || (parseCivilDateParts(text) && !text.includes('T')))) {
    return formatCivilDateLocal(text, EMPTY_DISPLAY);
  }

  if (!includeTime) {
    // Prefer civil display when the value is a date-ish field without time intent.
    const civil = formatCivilDateLocal(value, '');
    if (civil) return civil;
  }

  return formatInstantLocalDateTime(value, EMPTY_DISPLAY);
}

/**
 * Backend durations are in seconds. Display as minutes for UX.
 * Returns "N/A" when no timer was configured.
 */
export function formatDurationMinutes(value, { emptyAs = 'N/A' } = {}) {
  if (isBlank(value) || isNaToken(value)) return emptyAs;

  if (typeof value === 'string' && /min|hr|hour|sec/i.test(value) && Number.isNaN(Number(value))) {
    return value;
  }

  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds < 0) return emptyAs;
  if (seconds === 0) return emptyAs === 'N/A' ? 'N/A' : '0 min';

  const totalMinutes = seconds / 60;
  if (totalMinutes < 1) {
    return `${Math.round(seconds)} sec`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.round(totalMinutes % 60);

  if (hours <= 0) {
    return `${Math.round(totalMinutes)} min`;
  }
  if (minutes === 0) {
    return hours === 1 ? '1 hr' : `${hours} hr`;
  }
  return `${hours} hr ${minutes} min`;
}
