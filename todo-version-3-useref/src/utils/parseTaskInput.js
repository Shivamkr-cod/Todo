/**
 * Smart Quick-Add Parser
 * Extracts dates from natural everyday phrases inside a task title.
 */
import { addDaysToLocalDate, getLocalDateString } from './dateUtils.js';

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
  return text.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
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
 * Parses a natural-language task line into structured task fields.
 * @param {string} rawInput
 * @param {Object} [options]
 * @param {Date} [options.referenceDate=new Date()]
 */
export function parseTaskInput(rawInput = '', options = {}) {
  const referenceDate = options.referenceDate || new Date();
  const original = String(rawInput || '').trim();
  if (!original) {
    return { name: '', dueDate: '', hasMatches: false };
  }

  const { text: withoutDate, dueDate } = extractDueDate(original, referenceDate);
  const name = withoutDate || original;
  return {
    name,
    dueDate,
    hasMatches: Boolean(dueDate),
  };
}
