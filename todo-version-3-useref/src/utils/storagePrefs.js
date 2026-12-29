/**
 * Storage helpers for custom task groups and reusable task templates.
 */
import { DEFAULT_CATEGORIES, PRIORITY_LEVELS, RECURRENCE_OPTIONS } from '../models/todo.js';

export const CUSTOM_GROUPS_KEY = 'todo_custom_groups_v1';
export const TEMPLATES_KEY = 'todo_templates_v1';

export const STARTER_TEMPLATES = [
  {
    id: 'tpl-daily-plan',
    name: 'Morning daily check-in',
    category: 'Work',
    priority: PRIORITY_LEVELS.MEDIUM,
    estimatedMinutes: 15,
    recurrence: RECURRENCE_OPTIONS.DAILY,
    tags: ['routine'],
    description: 'Pick your top 3 tasks for today.',
    subtasks: [
      { title: 'Check what is overdue' },
      { title: 'Pick top 3 things to finish' },
      { title: 'Block focus time on calendar' },
    ],
    isBuiltIn: true,
  },
  {
    id: 'tpl-grocery-run',
    name: 'Weekly grocery run',
    category: 'Shopping',
    priority: PRIORITY_LEVELS.MEDIUM,
    estimatedMinutes: 45,
    recurrence: RECURRENCE_OPTIONS.WEEKLY,
    tags: ['home'],
    description: '',
    subtasks: [
      { title: 'Milk and eggs' },
      { title: 'Fruit and veggies' },
      { title: 'Check pantry basics' },
    ],
    isBuiltIn: true,
  },
  {
    id: 'tpl-weekly-review',
    name: 'Sunday weekly reset',
    category: 'Personal',
    priority: PRIORITY_LEVELS.LOW,
    estimatedMinutes: 30,
    recurrence: RECURRENCE_OPTIONS.WEEKLY,
    tags: ['review'],
    description: 'Wrap up loose ends and plan the week ahead.',
    subtasks: [
      { title: 'Clear finished tasks' },
      { title: 'Move overdue items to next week' },
      { title: 'Note one win from this week' },
    ],
    isBuiltIn: true,
  },
];

export function normalizeCustomGroups(groups = []) {
  if (!Array.isArray(groups)) return [];
  const builtInLower = new Set(DEFAULT_CATEGORIES.map((c) => c.toLowerCase()));
  const seen = new Set();
  const result = [];
  for (const raw of groups) {
    const clean = typeof raw === 'string' ? raw.trim().slice(0, 28) : '';
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (builtInLower.has(key) || seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

export function normalizeTemplate(input = {}) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) return null;
  const subtasks = Array.isArray(input.subtasks)
    ? input.subtasks
        .map((s) => (typeof s === 'string' ? s.trim() : typeof s?.title === 'string' ? s.title.trim() : ''))
        .filter(Boolean)
        .map((title) => ({ title }))
    : [];
  const tags = Array.isArray(input.tags)
    ? input.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];
  return {
    id: input.id || `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    category: typeof input.category === 'string' && input.category.trim() ? input.category.trim() : 'General',
    priority: Object.values(PRIORITY_LEVELS).includes(input.priority) ? input.priority : PRIORITY_LEVELS.MEDIUM,
    estimatedMinutes: Math.max(0, Math.round(Number(input.estimatedMinutes) || 0)),
    recurrence: Object.values(RECURRENCE_OPTIONS).includes(input.recurrence) ? input.recurrence : RECURRENCE_OPTIONS.NONE,
    description: typeof input.description === 'string' ? input.description.trim() : '',
    tags,
    subtasks,
    isBuiltIn: Boolean(input.isBuiltIn),
  };
}

export function loadCustomGroups() {
  try {
    const raw = localStorage.getItem(CUSTOM_GROUPS_KEY);
    return raw ? normalizeCustomGroups(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function saveCustomGroups(groups) {
  try {
    localStorage.setItem(CUSTOM_GROUPS_KEY, JSON.stringify(normalizeCustomGroups(groups)));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedTemplates() {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeTemplate).filter(Boolean);
  } catch {
    return [];
  }
}

export function saveTemplatesList(templates) {
  try {
    const cleaned = (Array.isArray(templates) ? templates : [])
      .filter((t) => t && !t.isBuiltIn)
      .map(normalizeTemplate)
      .filter(Boolean);
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(cleaned));
  } catch {
    // ignore storage quota errors
  }
}
