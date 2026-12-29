import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { groupTasks, GROUP_MODES } from '../src/utils/groupTasks.js';

describe('groupTasks', () => {
  const ref = new Date(2026, 11, 29, 12, 0);

  it('returns one unnamed bucket when grouping is off', () => {
    const items = [{ name: 'A' }, { name: 'B' }];
    const grouped = groupTasks(items, GROUP_MODES.NONE, ref);
    assert.equal(grouped.length, 1);
    assert.equal(grouped[0].items.length, 2);
  });

  it('groups tasks by due date buckets in a sensible order', () => {
    const items = [
      { name: 'No date', completed: false, dueDate: '' },
      { name: 'Later', completed: false, dueDate: '2027-02-01' },
      { name: 'This week', completed: false, dueDate: '2027-01-03' },
      { name: 'Tomorrow', completed: false, dueDate: '2026-12-30' },
      { name: 'Today', completed: false, dueDate: '2026-12-29' },
      { name: 'Late', completed: false, dueDate: '2026-12-20' },
    ];
    const grouped = groupTasks(items, GROUP_MODES.DUE_DATE, ref);
    assert.deepEqual(
      grouped.map((g) => g.title),
      ['Overdue', 'Today', 'Tomorrow', 'This week', 'Later', 'No due date']
    );
  });

  it('groups tasks by importance and by group name', () => {
    const items = [
      { name: 'A', priority: 'low', category: 'Work' },
      { name: 'B', priority: 'urgent', category: 'Personal' },
      { name: 'C', priority: 'high', category: 'Work' },
    ];
    const byPriority = groupTasks(items, GROUP_MODES.PRIORITY, ref);
    assert.deepEqual(byPriority.map((g) => g.title), ['Urgent', 'Important', 'Low']);

    const byCat = groupTasks(items, GROUP_MODES.CATEGORY, ref);
    assert.deepEqual(byCat.map((g) => g.title), ['Personal', 'Work']);
    assert.equal(byCat[1].items.length, 2);
  });
});
