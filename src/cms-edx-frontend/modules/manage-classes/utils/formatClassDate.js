import { formatInstantLocalDate } from '../../../utils/dates';

/**
 * Format a classroom created timestamp for display (viewer local zone).
 * Server stamps are GMT; never hard-code America/New_York or en-US-only.
 */
export function formatClassCreatedDate(value) {
  if (value == null || value === '') {
    return '';
  }
  const formatted = formatInstantLocalDate(value, '');
  return formatted;
}
