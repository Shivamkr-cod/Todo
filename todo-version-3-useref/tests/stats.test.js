import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getRecentCompletions,
  getCompletionStreak,
  getRemainingMinutes,
  getTaskHealthSummary,
} from '../src/utils/taskStats.js';

describe('taskStats', () => {
  const ref = new Date(2026, 11, 29, 12, 0);

  it('builds a 7-day completion history with today marked', () => {
    const todos = [
      { completed: true, completedAt: '2026-12-29T09:00:00' },
      { completed: true, completedAt: '2026-12-29T10:30:00' },
      { completed: true, completedAt: '2026-12-27T14:00:00' },
      { completed: true, completedAt: '2026-12-29T11:00:00', trashed: true },
    ];
    const recent = getRecentCompletions(todos, 7, ref);
    assert.equal(recent.length, 7);
    assert.equal(recent[6].dateStr, '2026-12-29');
    assert.equal(recent[6].isToday, true);
    assert.equal(recent[6].count, 2);
    assert.equal(recent[4].dateStr, '2026-12-27');
    assert.equal(recent[4].count, 1);
  });

  it('counts consecutive completion streaks and keeps yesterday alive', () => {
    const todayStreak = [
      { completed: true, completedAt: '2026-12-29T09:00:00' },
      { completed: true, completedAt: '2026-12-28T18:00:00' },
      { completed: true, completedAt: '2026-12-27T10:00:00' },
    ];
    assert.equal(getCompletionStreak(todayStreak, ref), 3);

    const yesterdayAlive = [
      { completed: true, completedAt: '2026-12-28T18:00:00' },
      { completed: true, completedAt: '2026-12-27T10:00:00' },
    ];
    assert.equal(getCompletionStreak(yesterdayAlive, ref), 2);

    const broken = [{ completed: true, completedAt: '2026-12-25T10:00:00' }];
    assert.equal(getCompletionStreak(broken, ref), 0);
  });

  it('sums remaining minutes and builds task health summary', () => {
    const todos = [
      { completed: false, estimatedMinutes: 30, dueDate: '2026-12-29' },
      { completed: false, estimatedMinutes: 45, dueDate: '2020-01-01' },
      { completed: true, estimatedMinutes: 60, completedAt: '2026-12-29T08:00:00' },
      { completed: false, estimatedMinutes: 90, trashed: true },
    ];
    assert.equal(getRemainingMinutes(todos), 75);
    const summary = getTaskHealthSummary(todos, ref);
    assert.equal(summary.total, 3);
    assert.equal(summary.completed, 1);
    assert.equal(summary.active, 2);
    assert.equal(summary.completedToday, 1);
    assert.equal(summary.overdue, 1);
    assert.equal(summary.dueToday, 1);
    assert.equal(summary.streakDays, 1);
  });
});
