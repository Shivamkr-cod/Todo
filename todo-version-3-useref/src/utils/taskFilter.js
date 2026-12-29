/**
 * Pure filtering and sorting helpers for the task list.
 */
import { getDueDateStatus, isWithinNextDays } from './dateUtils.js';

const PRIORITY_WEIGHT = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

/**
 * Filters non-trashed tasks by active tab, group, importance, label, and search query.
 * @param {Array<Object>} items
 * @param {Object} criteria
 */
export function filterTasks(
  items = [],
  {
    filter = 'all',
    selectedCategory = null,
    selectedPriority = 'all',
    selectedTag = null,
    searchQuery = '',
    referenceDate = new Date(),
  } = {}
) {
  const query = String(searchQuery || '').toLowerCase().trim();

  return (Array.isArray(items) ? items : []).filter((item) => {
    if (!item || item.trashed) return false;
    if (filter === 'active' && item.completed) return false;
    if (filter === 'completed' && !item.completed) return false;
    if (filter === 'starred' && !item.isPinned) return false;
    if (filter === 'today' && getDueDateStatus(item.dueDate, item.completed, item.dueTime)?.type !== 'today') {
      return false;
    }
    if (filter === 'upcoming' && (item.completed || !isWithinNextDays(item.dueDate, 7, referenceDate))) {
      return false;
    }
    if (filter === 'overdue' && getDueDateStatus(item.dueDate, item.completed, item.dueTime)?.type !== 'overdue') {
      return false;
    }
    if (selectedCategory && item.category !== selectedCategory) return false;
    if (selectedPriority !== 'all' && (item.priority || 'medium').toLowerCase() !== selectedPriority) {
      return false;
    }
    if (selectedTag && (!Array.isArray(item.tags) || !item.tags.includes(selectedTag))) {
      return false;
    }

    if (query) {
      const nameMatch = (item.name || '').toLowerCase().includes(query);
      const descMatch = (item.description || '').toLowerCase().includes(query);
      const categoryMatch = (item.category || '').toLowerCase().includes(query);
      const tagsMatch = Array.isArray(item.tags) && item.tags.some((t) => t.toLowerCase().includes(query));
      return nameMatch || descMatch || categoryMatch || tagsMatch;
    }

    return true;
  });
}

/**
 * Sorts tasks while always keeping starred items pinned at the top.
 * @param {Array<Object>} items
 * @param {string} sortBy
 */
export function sortTasks(items = [], sortBy = 'default') {
  return [...(Array.isArray(items) ? items : [])].sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
      return a.isPinned ? -1 : 1;
    }
    if (sortBy === 'newest') {
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    }
    if (sortBy === 'dueDate') {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      const dateA = `${a.dueDate}T${a.dueTime || '23:59'}`;
      const dateB = `${b.dueDate}T${b.dueTime || '23:59'}`;
      return dateA.localeCompare(dateB);
    }
    if (sortBy === 'priority') {
      const weightA = PRIORITY_WEIGHT[a.priority?.toLowerCase()] || 0;
      const weightB = PRIORITY_WEIGHT[b.priority?.toLowerCase()] || 0;
      return weightB - weightA;
    }
    if (sortBy === 'name') {
      return (a.name || '').localeCompare(b.name || '');
    }
    return 0;
  });
}
