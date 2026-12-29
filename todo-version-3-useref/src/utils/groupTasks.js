/**
 * Groups tasks into clean sections for List view.
 */
import { addDaysToLocalDate, getDueDateStatus, getLocalDateString } from './dateUtils.js';

export const GROUP_MODES = {
  NONE: 'none',
  DUE_DATE: 'dueDate',
  CATEGORY: 'category',
  PRIORITY: 'priority',
};

const PRIORITY_META = {
  urgent: { label: 'Urgent', order: 0 },
  high: { label: 'Important', order: 1 },
  medium: { label: 'Normal', order: 2 },
  low: { label: 'Low', order: 3 },
};

const DUE_BUCKET_ORDER = [
  { key: 'overdue', title: 'Overdue', tone: 'danger' },
  { key: 'today', title: 'Today', tone: 'warning' },
  { key: 'tomorrow', title: 'Tomorrow', tone: 'primary' },
  { key: 'week', title: 'This week', tone: 'secondary' },
  { key: 'later', title: 'Later', tone: 'secondary' },
  { key: 'none', title: 'No due date', tone: 'muted' },
];

function getDueBucketKey(item, todayStr, tomorrowStr, nextWeekStr) {
  if (!item.dueDate) return 'none';
  const status = getDueDateStatus(item.dueDate, item.completed, item.dueTime);
  if (status?.type === 'overdue') return 'overdue';
  if (item.dueDate === todayStr) return 'today';
  if (item.dueDate === tomorrowStr) return 'tomorrow';
  if (item.dueDate <= nextWeekStr) return 'week';
  return 'later';
}

/**
 * Returns an ordered array of `{ key, title, tone, items }` groups.
 * @param {Array<Object>} items
 * @param {'none' | 'dueDate' | 'category' | 'priority'} groupBy
 * @param {Date} [referenceDate=new Date()]
 */
export function groupTasks(items = [], groupBy = GROUP_MODES.NONE, referenceDate = new Date()) {
  const list = Array.isArray(items) ? items : [];
  if (groupBy === GROUP_MODES.NONE || list.length === 0) {
    return [{ key: 'all', title: '', tone: 'default', items: list }];
  }

  if (groupBy === GROUP_MODES.DUE_DATE) {
    const todayStr = getLocalDateString(referenceDate);
    const tomorrowStr = addDaysToLocalDate(1, referenceDate);
    const nextWeekStr = addDaysToLocalDate(7, referenceDate);
    const buckets = new Map();

    for (const item of list) {
      const key = getDueBucketKey(item, todayStr, tomorrowStr, nextWeekStr);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(item);
    }

    return DUE_BUCKET_ORDER
      .filter((meta) => buckets.has(meta.key))
      .map((meta) => ({
        ...meta,
        items: buckets.get(meta.key),
      }));
  }

  if (groupBy === GROUP_MODES.PRIORITY) {
    const buckets = new Map();
    for (const item of list) {
      const key = (item.priority || 'medium').toLowerCase();
      const safeKey = PRIORITY_META[key] ? key : 'medium';
      if (!buckets.has(safeKey)) buckets.set(safeKey, []);
      buckets.get(safeKey).push(item);
    }
    return Object.entries(PRIORITY_META)
      .sort((a, b) => a[1].order - b[1].order)
      .filter(([key]) => buckets.has(key))
      .map(([key, meta]) => ({
        key,
        title: meta.label,
        tone: key === 'urgent' ? 'danger' : key === 'high' ? 'warning' : 'secondary',
        items: buckets.get(key),
      }));
  }

  if (groupBy === GROUP_MODES.CATEGORY) {
    const buckets = new Map();
    for (const item of list) {
      const cat = item.category || 'General';
      if (!buckets.has(cat)) buckets.set(cat, []);
      buckets.get(cat).push(item);
    }
    return Array.from(buckets.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([cat, groupItems]) => ({
        key: `cat-${cat.toLowerCase()}`,
        title: cat,
        tone: 'secondary',
        items: groupItems,
      }));
  }

  return [{ key: 'all', title: '', tone: 'default', items: list }];
}
