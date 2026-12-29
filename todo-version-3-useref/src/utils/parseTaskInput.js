/**
 * Smart Quick-Add Parser
 * Extracts dates from natural everyday phrases inside a task title.
 */
import { addDaysToLocalDate, getLocalDateString } from './dateUtils.js';
import { DEFAULT_CATEGORIES, PRIORITY_LEVELS, RECURRENCE_OPTIONS } from '../models/todo.js';

const WEEKDAYS = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const MONTHS = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function cleanSpacing(text) {
  return text.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?])(?!\w)/g, '$1').trim();
}

function getNextWeekdayDate(targetDay, referenceDate, forceNextWeek = false) {
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  let diff = (targetDay - base.getDay() + 7) % 7;
  if (diff === 0) diff = 7;
  if (forceNextWeek && diff < 7) diff += 7;
  base.setDate(base.getDate() + diff);
  return getLocalDateString(base);
}

/**
 * Extracts a due date phrase from task text.
 * @param {string} rawText
 * @param {Date} [referenceDate=new Date()]
 * @returns {{ text: string, dueDate: string }}
 */
export function extractDueDate(rawText, referenceDate = new Date()) {
  let text = rawText;
  let dueDate = '';

  const patterns = [
    {
      regex: /\b(today|tod)\b/i,
      resolve: () => addDaysToLocalDate(0, referenceDate),
    },
    {
      regex: /\b(tomorrow|tmr|tmrw)\b/i,
      resolve: () => addDaysToLocalDate(1, referenceDate),
    },
    {
      regex: /\bnext\s+week\b/i,
      resolve: () => addDaysToLocalDate(7, referenceDate),
    },
    {
      regex: /\bin\s+(\d{1,3})\s+days?\b/i,
      resolve: (m) => addDaysToLocalDate(Number(m[1]), referenceDate),
    },
    {
      regex: /\b(\d{4}-\d{2}-\d{2})\b/,
      resolve: (m) => {
        const [y, mo, d] = m[1].split('-').map(Number);
        const dt = new Date(y, mo - 1, d);
        if (dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d) {
          return m[1];
        }
        return '';
      },
    },
    {
      regex: /\b(next\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues|tue|wed|thurs|thur|thu|fri|sat)\b/i,
      resolve: (m) => {
        const dayIdx = WEEKDAYS[m[2].toLowerCase()];
        return getNextWeekdayDate(dayIdx, referenceDate, Boolean(m[1]));
      },
    },
    {
      regex: /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/i,
      resolve: (m) => {
        const month = MONTHS[m[1].toLowerCase()];
        const day = Number(m[2]);
        let year = referenceDate.getFullYear();
        const candidate = new Date(year, month, day);
        const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
        if (candidate < today) year += 1;
        const verified = new Date(year, month, day);
        if (verified.getMonth() !== month || verified.getDate() !== day) return '';
        return getLocalDateString(verified);
      },
    },
  ];

  for (const { regex, resolve } of patterns) {
    const match = text.match(regex);
    if (!match) continue;
    const resolved = resolve(match);
    if (resolved) {
      dueDate = resolved;
      text = text.replace(match[0], ' ');
      break;
    }
  }

  return { text: cleanSpacing(text), dueDate };
}

/**
 * Extracts a due time like "at 5pm", "at 9:30am", or "at 14:30".
 */
export function extractDueTime(rawText) {
  let text = rawText;
  let dueTime = '';

  const match12 = text.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (match12) {
    let hour = Number(match12[1]);
    const minute = Number(match12[2] || '0');
    const period = match12[3].toLowerCase();
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute <= 59) {
      if (period === 'pm' && hour < 12) hour += 12;
      if (period === 'am' && hour === 12) hour = 0;
      dueTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      text = text.replace(match12[0], ' ');
      return { text: cleanSpacing(text), dueTime };
    }
  }

  const match24 = text.match(/\bat\s+(\d{1,2}):(\d{2})\b/i);
  if (match24) {
    const hour = Number(match24[1]);
    const minute = Number(match24[2]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      dueTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      text = text.replace(match24[0], ' ');
    }
  }

  return { text: cleanSpacing(text), dueTime };
}

/**
 * Extracts priority tokens like !high, !urgent, !low, !normal, or p1-p4.
 */
export function extractPriority(rawText) {
  let text = rawText;
  let priority = '';

  const priorityMap = {
    '!urgent': PRIORITY_LEVELS.URGENT,
    '!p1': PRIORITY_LEVELS.URGENT,
    'p1': PRIORITY_LEVELS.URGENT,
    '!high': PRIORITY_LEVELS.HIGH,
    '!important': PRIORITY_LEVELS.HIGH,
    '!p2': PRIORITY_LEVELS.HIGH,
    'p2': PRIORITY_LEVELS.HIGH,
    '!medium': PRIORITY_LEVELS.MEDIUM,
    '!normal': PRIORITY_LEVELS.MEDIUM,
    '!p3': PRIORITY_LEVELS.MEDIUM,
    'p3': PRIORITY_LEVELS.MEDIUM,
    '!low': PRIORITY_LEVELS.LOW,
    '!p4': PRIORITY_LEVELS.LOW,
    'p4': PRIORITY_LEVELS.LOW,
  };

  const match = text.match(/(?:^|\s)(!(?:urgent|high|important|medium|normal|low|p[1-4])|p[1-4])\b/i);
  if (match) {
    const key = match[1].toLowerCase();
    if (priorityMap[key]) {
      priority = priorityMap[key];
      text = text.replace(match[1], ' ');
    }
  }

  return { text: cleanSpacing(text), priority };
}

/**
 * Extracts recurrence keywords like "every day", "daily", "every week", "monthly".
 */
export function extractRecurrence(rawText) {
  let text = rawText;
  let recurrence = '';

  const rules = [
    { regex: /\b(every\s+day|daily)\b/i, value: RECURRENCE_OPTIONS.DAILY },
    { regex: /\b(every\s+week|weekly)\b/i, value: RECURRENCE_OPTIONS.WEEKLY },
    { regex: /\b(every\s+month|monthly)\b/i, value: RECURRENCE_OPTIONS.MONTHLY },
  ];

  for (const rule of rules) {
    const match = text.match(rule.regex);
    if (match) {
      recurrence = rule.value;
      text = text.replace(match[0], ' ');
      break;
    }
  }

  return { text: cleanSpacing(text), recurrence };
}

/**
 * Extracts a time estimate like "~30m", "~1h", or "~1.5h".
 */
export function extractEstimate(rawText) {
  let text = rawText;
  let estimatedMinutes = 0;

  const match = text.match(/(?:^|\s)~(\d+(?:\.\d+)?)\s*(h|hr|hrs|m|min|mins)\b/i);
  if (match) {
    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    if (Number.isFinite(amount) && amount > 0) {
      estimatedMinutes = unit.startsWith('h') ? Math.round(amount * 60) : Math.round(amount);
      if (estimatedMinutes > 0 && estimatedMinutes <= 1440) {
        text = text.replace(match[0], ' ');
      } else {
        estimatedMinutes = 0;
      }
    }
  }

  return { text: cleanSpacing(text), estimatedMinutes };
}

/**
 * Extracts #labels and @group tokens.
 */
export function extractTagsAndCategory(rawText, availableCategories = DEFAULT_CATEGORIES) {
  let text = rawText;
  const tags = [];
  let category = '';

  const tagRegex = /(?:^|\s)#([a-z0-9_-]+)/gi;
  const foundTags = [];
  let tagMatch;
  while ((tagMatch = tagRegex.exec(text)) !== null) {
    const label = tagMatch[1].trim();
    if (label && !foundTags.includes(label)) {
      foundTags.push(label);
    }
  }
  if (foundTags.length > 0) {
    tags.push(...foundTags);
    text = text.replace(/(?:^|\s)#[a-z0-9_-]+/gi, ' ');
  }

  const catLookup = new Map(
    (Array.isArray(availableCategories) ? availableCategories : DEFAULT_CATEGORIES)
      .filter(Boolean)
      .map((cat) => [cat.toLowerCase(), cat])
  );

  const catMatch = text.match(/(?:^|\s)@([a-z0-9_-]+)/i);
  if (catMatch) {
    const token = catMatch[1].toLowerCase();
    if (catLookup.has(token)) {
      category = catLookup.get(token);
      text = text.replace(catMatch[0], ' ');
    }
  }

  return { text: cleanSpacing(text), tags, category };
}

/**
 * Parses a natural-language task line into structured task fields.
 * @param {string} rawInput
 * @param {Object} [options]
 * @param {Date} [options.referenceDate=new Date()]
 * @param {Array<string>} [options.categories]
 */
export function parseTaskInput(rawInput = '', options = {}) {
  const referenceDate = options.referenceDate || new Date();
  const categories = options.categories || DEFAULT_CATEGORIES;
  const original = String(rawInput || '').trim();
  if (!original) {
    return {
      name: '',
      dueDate: '',
      dueTime: '',
      priority: '',
      category: '',
      recurrence: '',
      tags: [],
      estimatedMinutes: 0,
      hasMatches: false,
    };
  }

  let working = original;
  const tagResult = extractTagsAndCategory(working, categories);
  working = tagResult.text;

  const estResult = extractEstimate(working);
  working = estResult.text;

  const priResult = extractPriority(working);
  working = priResult.text;

  const recResult = extractRecurrence(working);
  working = recResult.text;

  const timeResult = extractDueTime(working);
  working = timeResult.text;

  const dateResult = extractDueDate(working, referenceDate);
  working = dateResult.text;

  const name = working || original;
  const hasMatches = Boolean(
    dateResult.dueDate ||
      timeResult.dueTime ||
      priResult.priority ||
      tagResult.category ||
      recResult.recurrence ||
      tagResult.tags.length > 0 ||
      estResult.estimatedMinutes > 0
  );

  return {
    name,
    dueDate: dateResult.dueDate,
    dueTime: timeResult.dueTime,
    priority: priResult.priority,
    category: tagResult.category,
    recurrence: recResult.recurrence,
    tags: tagResult.tags,
    estimatedMinutes: estResult.estimatedMinutes,
    hasMatches,
  };
}
