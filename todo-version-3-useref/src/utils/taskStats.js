/**
 * Helpers for task progress, streaks, time estimates, and weekly activity.
 */
import { getLocalDateString, addDaysToLocalDate, getDueDateStatus } from './dateUtils.js';

/**
 * Computes completed task counts for the last N days (oldest -> newest).
 * @param {Array<Object>} todos
 * @param {number} [days=7]
 * @param {Date} [referenceDate=new Date()]
 * @returns {Array<{ dateStr: string, label: string, count: number, isToday: boolean }>}
 */
export function getRecentCompletions(todos = [], days = 7, referenceDate = new Date()) {
  const safeDays = Math.max(1, Number(days) || 7);
  const todayStr = getLocalDateString(referenceDate);
  const countsByDate = new Map();

  for (const item of todos) {
    if (!item || item.trashed || !item.completed || !item.completedAt) continue;
    const completedDate = new Date(item.completedAt);
    if (Number.isNaN(completedDate.getTime())) continue;
    const key = getLocalDateString(completedDate);
    countsByDate.set(key, (countsByDate.get(key) || 0) + 1);
  }

  const buckets = [];
  for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
    const dateStr = addDaysToLocalDate(-offset, referenceDate);
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
    d.setDate(d.getDate() - offset);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    buckets.push({
      dateStr,
      label,
      count: countsByDate.get(dateStr) || 0,
      isToday: dateStr === todayStr,
    });
  }
  return buckets;
}

/**
 * Computes the current consecutive-day streak of completing at least one task.
 * @param {Array<Object>} todos
 * @param {Date} [referenceDate=new Date()]
 * @returns {number}
 */
export function getCompletionStreak(todos = [], referenceDate = new Date()) {
  const doneDays = new Set();
  for (const item of todos) {
    if (!item || item.trashed || !item.completed || !item.completedAt) continue;
    const completedDate = new Date(item.completedAt);
    if (Number.isNaN(completedDate.getTime())) continue;
    doneDays.add(getLocalDateString(completedDate));
  }

  if (doneDays.size === 0) return 0;

  let streak = 0;
  let offset = 0;
  const todayStr = getLocalDateString(referenceDate);
  if (!doneDays.has(todayStr)) {
    // Allow keeping the streak alive if user finished a task yesterday
    const yesterdayStr = addDaysToLocalDate(-1, referenceDate);
    if (!doneDays.has(yesterdayStr)) return 0;
    offset = 1;
  }

  while (doneDays.has(addDaysToLocalDate(-offset, referenceDate))) {
    streak += 1;
    offset += 1;
  }
  return streak;
}

/**
 * Returns total estimated minutes for unfinished, non-trashed tasks.
 * @param {Array<Object>} todos
 * @returns {number}
 */
export function getRemainingMinutes(todos = []) {
  return todos.reduce((sum, item) => {
    if (!item || item.trashed || item.completed) return sum;
    return sum + Math.max(0, Number(item.estimatedMinutes) || 0);
  }, 0);
}

/**
 * Builds a quick snapshot of task health and counts.
 * @param {Array<Object>} todos
 * @param {Date} [referenceDate=new Date()]
 */
export function getTaskHealthSummary(todos = [], referenceDate = new Date()) {
  const activeList = (Array.isArray(todos) ? todos : []).filter((t) => t && !t.trashed);
  const todayStr = getLocalDateString(referenceDate);
  let completed = 0;
  let completedToday = 0;
  let overdue = 0;
  let dueToday = 0;

  for (const item of activeList) {
    if (item.completed) {
      completed += 1;
      if (item.completedAt) {
        const dt = new Date(item.completedAt);
        if (!Number.isNaN(dt.getTime()) && getLocalDateString(dt) === todayStr) {
          completedToday += 1;
        }
      }
    } else {
      const due = getDueDateStatus(item.dueDate, false, item.dueTime);
      if (due?.type === 'overdue') overdue += 1;
      if (due?.type === 'today') dueToday += 1;
    }
  }

  const total = activeList.length;
  return {
    total,
    completed,
    active: total - completed,
    completedToday,
    overdue,
    dueToday,
    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    remainingMinutes: getRemainingMinutes(activeList),
    streakDays: getCompletionStreak(activeList, referenceDate),
    recentDays: getRecentCompletions(activeList, 7, referenceDate),
  };
}
