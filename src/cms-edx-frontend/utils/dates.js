/**
 * Shared Teacher LMS date helpers (Benefits Paid pattern).
 *
 * Contracts:
 * - True timestamps (created/submitted/updated/logs/transactions) are GMT
 *   instants (ISO-8601 with Z, or epoch). Timezone-less ISO datetimes are
 *   treated as GMT by appending Z.
 * - Calendar dates (lesson start_date / due_date, date inputs) are civil
 *   year-month-day values. Store as YYYY-MM-DD (or midnight GMT of that civil
 *   date). Never parse date-only with `new Date("YYYY-MM-DD")` (UTC midnight
 *   shifts the day west of GMT).
 * - Display with browser locale formatters; never pass a hard-coded timeZone.
 * - Day counts use viewer calendar days (local Y/M/D), not wall-clock ms/864e5
 *   for DST-safe day lengths — ordinal math uses UTC noon-free Y/M/D parts.
 */

const CIVIL_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

const pad2 = (value) => String(value).padStart(2, '0');

/** True when the string looks like a date-only value (no time component). */
export function isCivilDateString(value) {
  const trimmed = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  return parseCivilDateParts(trimmed) != null;
}

/**
 * Parse a civil YYYY-MM-DD (optionally with time/Z suffix — only Y/M/D used).
 * Does not use `new Date("YYYY-MM-DD")`.
 */
export function parseCivilDateParts(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return {
      year: value.getFullYear(),
      month: value.getMonth() + 1,
      day: value.getDate(),
    };
  }
  if (value == null) return null;
  const text = String(value).trim();
  if (!text || text.toLowerCase() === 'null') return null;
  const match = CIVIL_DATE_RE.exec(text);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year
    || probe.getMonth() !== month - 1
    || probe.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function formatCivilDateParts(parts) {
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

/** Viewer "today" as YYYY-MM-DD in the browser zone. */
export function getLocalCivilDateString(now = new Date()) {
  return formatCivilDateParts({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

/** Local midnight for a civil date — lesson opens at 00:00:00.000 local. */
export function startOfLocalCivilDay(parts) {
  return new Date(parts.year, parts.month - 1, parts.day, 0, 0, 0, 0);
}

/** Local end of civil day — lesson past due after 23:59:59.999 local. */
export function endOfLocalCivilDay(parts) {
  return new Date(parts.year, parts.month - 1, parts.day, 23, 59, 59, 999);
}

export function lessonOpensAtLocal(startDate) {
  const parts = parseCivilDateParts(startDate);
  if (!parts) return null;
  return startOfLocalCivilDay(parts);
}

export function lessonDueEndsAtLocal(dueDate) {
  const parts = parseCivilDateParts(dueDate);
  if (!parts) return null;
  return endOfLocalCivilDay(parts);
}

/**
 * Lesson availability: disabled when there is no start_date; opens at local
 * midnight on start_date; remains open through local end of due_date.
 */
export function isLessonOpenAt(startDate, dueDate, now = new Date()) {
  if (startDate == null || String(startDate).trim() === '') return false;
  const opensAt = lessonOpensAtLocal(startDate);
  if (!opensAt || now.getTime() < opensAt.getTime()) return false;
  if (dueDate == null || String(dueDate).trim() === '') return true;
  const dueEnds = lessonDueEndsAtLocal(dueDate);
  if (!dueEnds) return true;
  return now.getTime() <= dueEnds.getTime();
}

/**
 * Store a civil date as GMT midnight of that civil Y-M-D (date-only contract).
 */
export function civilDateToGmtMidnightIso(value) {
  const parts = parseCivilDateParts(value);
  if (!parts) return null;
  return `${formatCivilDateParts(parts)}T00:00:00.000Z`;
}

/** Normalize to YYYY-MM-DD for APIs / date inputs that store date-only GMT civil values. */
export function toCivilDateOnly(value) {
  const parts = parseCivilDateParts(value);
  if (!parts) return null;
  return formatCivilDateParts(parts);
}

/**
 * Parse a GMT instant. Timezone-less ISO datetimes get a trailing Z.
 * Date-only strings expand as local civil midnight for accidental display paths.
 */
export function parseInstantGmt(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (value == null) return null;
  const text = String(value).trim();
  if (!text || text.toLowerCase() === 'null') return null;

  if (isCivilDateString(text)) {
    const parts = parseCivilDateParts(text);
    return parts ? startOfLocalCivilDay(parts) : null;
  }

  const hasTime = text.includes('T');
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text);
  const normalized = hasTime && !hasTimezone ? `${text}Z` : text;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Stamp "now" (or any Date) as GMT ISO for logs / transactions / submitted_at. */
export function toGmtIso(value = new Date()) {
  return value.toISOString();
}

/** Local calendar YYYY-MM-DD of a GMT instant (viewer zone). */
export function instantToLocalCivilDateString(value) {
  const date = parseInstantGmt(value);
  if (!date) return null;
  return getLocalCivilDateString(date);
}

/**
 * Calendar-day difference between two civil dates in the viewer zone.
 * Uses UTC ordinal math on local Y/M/D parts so DST 23/25-hour days do not drift.
 */
export function calendarDaysBetween(from, to) {
  const fromParts = parseCivilDateParts(from) ?? (() => {
    const instant = parseInstantGmt(from);
    return instant
      ? {
        year: instant.getFullYear(),
        month: instant.getMonth() + 1,
        day: instant.getDate(),
      }
      : null;
  })();
  const toParts = parseCivilDateParts(to) ?? (() => {
    const instant = parseInstantGmt(to);
    return instant
      ? {
        year: instant.getFullYear(),
        month: instant.getMonth() + 1,
        day: instant.getDate(),
      }
      : null;
  })();
  if (!fromParts || !toParts) return null;

  const fromUtc = Date.UTC(fromParts.year, fromParts.month - 1, fromParts.day);
  const toUtc = Date.UTC(toParts.year, toParts.month - 1, toParts.day);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

/** Days from today until a civil end date (negative if past). Viewer calendar days. */
export function calendarDaysUntil(endDate, now = new Date()) {
  return calendarDaysBetween(getLocalCivilDateString(now), endDate);
}

/**
 * Days overdue after local end of due_date.
 * 0 when still on/before the due day; null when due date missing/invalid.
 */
export function calendarDaysOverdue(dueDate, now = new Date()) {
  const parts = parseCivilDateParts(dueDate);
  if (!parts) return null;
  const dueEnd = endOfLocalCivilDay(parts);
  if (now.getTime() <= dueEnd.getTime()) return 0;
  const days = calendarDaysBetween(formatCivilDateParts(parts), getLocalCivilDateString(now));
  return days == null ? null : Math.max(0, days);
}

/** Display a civil date with the browser locale (no timeZone option). */
export function formatCivilDateLocal(value, placeholder = '—', options) {
  const parts = parseCivilDateParts(value);
  if (!parts) return placeholder;
  const date = startOfLocalCivilDay(parts);
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  });
}

/** Display a GMT instant as a local date (browser locale, no timeZone). */
export function formatInstantLocalDate(value, placeholder = '—', options) {
  const date = parseInstantGmt(value);
  if (!date) return placeholder;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  });
}

/** Display a GMT instant as local date + time (browser locale, no timeZone). */
export function formatInstantLocalDateTime(value, placeholder = '—', options) {
  const date = parseInstantGmt(value);
  if (!date) return placeholder;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    ...options,
  });
}

/** Auto display: civil date-only → local date; otherwise GMT instant → local date. */
export function formatDisplayDate(value, placeholder = '—') {
  if (value == null) return placeholder;
  const text = String(value).trim();
  if (!text) return placeholder;
  if (isCivilDateString(text) || (CIVIL_DATE_RE.test(text) && !text.includes('T'))) {
    return formatCivilDateLocal(text, placeholder);
  }
  return formatInstantLocalDate(text, placeholder);
}

export function formatDisplayDateTime(value, placeholder = '—') {
  if (value == null) return placeholder;
  const text = String(value).trim();
  if (!text) return placeholder;
  if (isCivilDateString(text)) {
    return formatCivilDateLocal(text, placeholder);
  }
  return formatInstantLocalDateTime(text, placeholder);
}

/** Add N calendar days to a civil date (viewer-zone arithmetic on Y/M/D). */
export function addCalendarDays(value, days) {
  const parts = parseCivilDateParts(value);
  if (!parts) return null;
  const date = startOfLocalCivilDay(parts);
  date.setDate(date.getDate() + days);
  return getLocalCivilDateString(date);
}
