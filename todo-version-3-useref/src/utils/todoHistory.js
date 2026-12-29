/**
 * Pure Undo/Redo History Stack Helper
 * Keeps snapshots of the task array with a capped length so memory stays small.
 */

export const DEFAULT_HISTORY_LIMIT = 30;

export function createHistoryState(initialPresent = []) {
  return {
    past: [],
    present: initialPresent,
    future: [],
  };
}

export function pushHistoryState(history, nextPresent, limit = DEFAULT_HISTORY_LIMIT) {
  if (!history || nextPresent === history.present) return history;
  const maxPast = Math.max(1, Number(limit) || DEFAULT_HISTORY_LIMIT);
  const nextPast = [...history.past, history.present];
  if (nextPast.length > maxPast) {
    nextPast.splice(0, nextPast.length - maxPast);
  }
  return {
    past: nextPast,
    present: nextPresent,
    future: [],
  };
}

export function undoHistory(history) {
  if (!history || history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  const nextPast = history.past.slice(0, -1);
  return {
    past: nextPast,
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoHistory(history) {
  if (!history || history.future.length === 0) return history;
  const next = history.future[0];
  const nextFuture = history.future.slice(1);
  return {
    past: [...history.past, history.present],
    present: next,
    future: nextFuture,
  };
}
