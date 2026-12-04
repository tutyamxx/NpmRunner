const compactNumberFormat = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const shortDateFormat = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/**
 * Formats a number in short form.
 *
 * @param   {number} value - The number to format
 * @returns {string}       The formatted number, e.g. "12.3M"
 */
export const formatCompactNumber = (value) => compactNumberFormat.format(value);

/**
 * Formats an ISO date as a short UTC date.
 *
 * @param   {string} isoDate - ISO 8601 date string
 * @returns {string}         The formatted date, e.g. "Sep 22, 2026"
 */
export const formatShortDate = (isoDate) => shortDateFormat.format(new Date(isoDate));
