/**
 * Local Timezone Date & Time Utilities
 * Avoids UTC offset drift from Date.toISOString().split('T')[0].
 */

/**
 * Returns YYYY-MM-DD in the user's local timezone.
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns YYYY-MM-DD offset by a number of days from a base date.
 * @param {number} days
 * @param {Date} [baseDate=new Date()]
 * @returns {string}
 */
export function addDaysToLocalDate(days, baseDate = new Date()) {
  const next = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  next.setDate(next.getDate() + Number(days || 0));
  return getLocalDateString(next);
}

/**
 * Returns HH:MM in the user's local timezone.
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function getLocalTimeString(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Formats a 24-hour HH:MM string into readable 12-hour format.
 * @param {string} timeStr - HH:MM
 * @returns {string}
 */
export function formatTime12Hour(timeStr) {
  if (!timeStr || typeof timeStr !== 'string' || !timeStr.includes(':')) return '';
  const [hourStr, minuteStr] = timeStr.split(':');
  const hour = Number(hourStr);
  const minute = Number(minuteStr);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return '';
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

/**
 * Determines the due-date status label and visual category.
 * @param {string} dueDate - YYYY-MM-DD string
 * @param {boolean} completed - Whether the task is completed
 * @param {string} [dueTime=''] - Optional HH:MM string
 * @returns {{ text: string, type: 'overdue' | 'today' | 'normal' } | null}
 */
export function getDueDateStatus(dueDate, completed, dueTime = '') {
  if (!dueDate) return null;
  const formattedTime = formatTime12Hour(dueTime);
  const baseLabel = formattedTime ? `${dueDate} · ${formattedTime}` : dueDate;

  if (completed) {
    return { text: baseLabel, type: 'normal' };
  }

  const now = new Date();
  const today = getLocalDateString(now);
  if (dueDate < today) {
    return { text: `${baseLabel} · Overdue`, type: 'overdue' };
  }
  if (dueDate === today) {
    if (dueTime && dueTime < getLocalTimeString(now)) {
      return { text: `${baseLabel} · Overdue`, type: 'overdue' };
    }
    return { text: `${baseLabel} · Today`, type: 'today' };
  }
  return { text: baseLabel, type: 'normal' };
}

/**
 * Computes the next YYYY-MM-DD occurrence date for a recurring task.
 * @param {string} baseDateStr - YYYY-MM-DD (defaults to today if empty)
 * @param {'daily' | 'weekly' | 'monthly'} recurrence
 * @returns {string}
 */
export function getNextRecurrenceDate(baseDateStr, recurrence) {
  let baseDate;
  if (baseDateStr && /^\d{4}-\d{2}-\d{2}$/.test(baseDateStr)) {
    const [y, m, d] = baseDateStr.split('-').map(Number);
    baseDate = new Date(y, m - 1, d);
  } else {
    const now = new Date();
    baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  if (recurrence === 'daily') {
    baseDate.setDate(baseDate.getDate() + 1);
  } else if (recurrence === 'weekly') {
    baseDate.setDate(baseDate.getDate() + 7);
  } else if (recurrence === 'monthly') {
    const originalDay = baseDate.getDate();
    baseDate.setDate(1);
    baseDate.setMonth(baseDate.getMonth() + 1);
    const maxDayInMonth = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0).getDate();
    baseDate.setDate(Math.min(originalDay, maxDayInMonth));
  }

  return getLocalDateString(baseDate);
}

/**
 * Parses a local YYYY-MM-DD string into a Date at midnight, or returns null.
 * @param {string} dateStr
 * @returns {Date|null}
 */
export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

/**
 * Formats a YYYY-MM-DD date in plain language (Today, Tomorrow, Yesterday, Mon, Jan 4).
 * @param {string} dateStr
 * @param {Date} [referenceDate=new Date()]
 * @returns {string}
 */
export function formatFriendlyDate(dateStr, referenceDate = new Date()) {
  const target = parseLocalDate(dateStr);
  if (!target) return dateStr || '';

  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffDays = Math.round((target.getTime() - base.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';

  const sameYear = target.getFullYear() === base.getFullYear();
  if (sameYear) {
    return target.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }
  return target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Formats a number of minutes cleanly (e.g. 30m, 1h, 1h 30m).
 * @param {number} minutes
 * @returns {string}
 */
export function formatDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  if (total === 0) return '';
  if (total < 60) return `${total}m`;
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

/**
 * Returns true if a YYYY-MM-DD date falls between today and N days ahead (inclusive).
 * @param {string} dateStr
 * @param {number} [daysAhead=7]
 * @param {Date} [referenceDate=new Date()]
 * @returns {boolean}
 */
export function isWithinNextDays(dateStr, daysAhead = 7, referenceDate = new Date()) {
  const target = parseLocalDate(dateStr);
  if (!target) return false;
  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffDays = Math.round((target.getTime() - start.getTime()) / 86400000);
  return diffDays >= 0 && diffDays <= daysAhead;
}

/**
 * Formats an ISO timestamp into a short relative phrase like "Deleted today".
 * @param {string} isoStr
 * @param {Date} [referenceDate=new Date()]
 * @returns {string}
 */
export function formatRelativePastDate(isoStr, referenceDate = new Date()) {
  if (!isoStr) return '';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return '';

  const startToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const startThat = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const diffDays = Math.round((startToday.getTime() - startThat.getTime()) / 86400000);

  if (diffDays <= 0) return 'today';
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 30) return `${diffDays} days ago`;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
