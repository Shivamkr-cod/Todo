/**
 * Export Utilities for Todo Items
 */

function escapeCsvCell(value) {
  const str = value == null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts an array of todo items into an RFC 4180 CSV string.
 * @param {Array<Object>} todos
 * @returns {string}
 */
export function convertTodosToCsv(todos = []) {
  const headers = [
    'Name',
    'Status',
    'Priority',
    'Category',
    'Due Date',
    'Due Time',
    'Recurrence',
    'Starred',
    'Tags',
    'Subtasks Done',
    'Subtasks Total',
    'Pomodoros',
    'Estimated Minutes',
    'Description',
    'Created At',
    'Completed At',
  ];

  const rows = (Array.isArray(todos) ? todos : []).map((item) => {
    const subtasks = Array.isArray(item?.subtasks) ? item.subtasks : [];
    const completedSubtasks = subtasks.filter((s) => s.completed).length;
    const tags = Array.isArray(item?.tags) ? item.tags.join('; ') : '';

    return [
      item?.name || '',
      item?.completed ? 'Completed' : 'Active',
      item?.priority || 'medium',
      item?.category || 'General',
      item?.dueDate || item?.duedate || '',
      item?.dueTime || '',
      item?.recurrence || 'none',
      item?.isPinned ? 'Yes' : 'No',
      tags,
      completedSubtasks,
      subtasks.length,
      Number(item?.pomodoros) || 0,
      Number(item?.estimatedMinutes) || 0,
      item?.description || '',
      item?.createdAt || '',
      item?.completedAt || '',
    ].map(escapeCsvCell).join(',');
  });

  return [headers.join(','), ...rows].join('\r\n');
}

/**
 * Converts a list of tasks into a clean Markdown checklist.
 * @param {Array<Object>} todos
 * @returns {string}
 */
export function convertTodosToMarkdown(todos = []) {
  const list = Array.isArray(todos) ? todos.filter((t) => !t?.trashed) : [];
  if (list.length === 0) return '# My To-Do List\n\n_No tasks yet._\n';

  const lines = ['# My To-Do List', ''];
  for (const item of list) {
    const box = item.completed ? 'x' : ' ';
    const meta = [];
    if (item.dueDate) meta.push(item.dueTime ? `due ${item.dueDate} ${item.dueTime}` : `due ${item.dueDate}`);
    if (item.category && item.category !== 'General') meta.push(item.category);
    if (item.priority && item.priority !== 'medium') meta.push(`${item.priority} priority`);
    if (Number(item.estimatedMinutes) > 0) meta.push(`~${item.estimatedMinutes}m`);
    const suffix = meta.length > 0 ? ` _(${meta.join(', ')})_` : '';
    lines.push(`- [${box}] ${item.name || ''}${suffix}`);

    if (item.description) {
      lines.push(`  - Note: ${item.description}`);
    }
    const subtasks = Array.isArray(item.subtasks) ? item.subtasks : [];
    for (const sub of subtasks) {
      lines.push(`  - [${sub.completed ? 'x' : ' '}] ${sub.title}`);
    }
  }

  return `${lines.join('\n')}\n`;
}

/**
 * Converts a list of tasks into plain text suitable for pasting into notes or chat.
 * @param {Array<Object>} todos
 * @returns {string}
 */
export function convertTodosToPlainText(todos = []) {
  const list = Array.isArray(todos) ? todos.filter((t) => !t?.trashed) : [];
  if (list.length === 0) return 'No tasks right now.';

  const lines = [];
  for (const item of list) {
    const mark = item.completed ? '[x]' : '[ ]';
    const due = item.dueDate ? ` (${item.dueDate})` : '';
    lines.push(`${mark} ${item.name || ''}${due}`);
    const subtasks = Array.isArray(item.subtasks) ? item.subtasks : [];
    for (const sub of subtasks) {
      lines.push(`  ${sub.completed ? '[x]' : '[ ]'} ${sub.title}`);
    }
  }
  return lines.join('\n');
}
