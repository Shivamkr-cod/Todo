import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { filterTasks, sortTasks } from '../src/utils/taskFilter.js';

describe('taskFilter', () => {
  const ref = new Date(2026, 11, 29, 10, 0);
  const sample = [
    { id: '1', name: 'Buy apples', category: 'Shopping', priority: 'low', tags: ['food'], dueDate: '2026-12-30', completed: false, createdAt: '2026-12-28T10:00:00Z' },
    { id: '2', name: 'Fix login bug', category: 'Work', priority: 'urgent', tags: ['dev'], dueDate: '2020-01-01', completed: false, isPinned: true, createdAt: '2026-12-27T10:00:00Z' },
    { id: '3', name: 'Send invoice', category: 'Work', priority: 'high', tags: ['money'], dueDate: '2027-02-01', completed: true, createdAt: '2026-12-29T08:00:00Z' },
    { id: '4', name: 'Deleted item', category: 'Work', priority: 'high', completed: false, trashed: true },
  ];

  it('filters by tab, group, importance, label, and search query', () => {
    assert.equal(filterTasks(sample, { filter: 'all', referenceDate: ref }).length, 3);
    assert.deepEqual(
      filterTasks(sample, { filter: 'upcoming', referenceDate: ref }).map((t) => t.id),
      ['1']
    );
    assert.deepEqual(
      filterTasks(sample, { filter: 'overdue', referenceDate: ref }).map((t) => t.id),
      ['2']
    );
    assert.deepEqual(
      filterTasks(sample, { selectedCategory: 'Work', selectedPriority: 'urgent' }).map((t) => t.id),
      ['2']
    );
    assert.deepEqual(
      filterTasks(sample, { selectedTag: 'food' }).map((t) => t.id),
      ['1']
    );
    assert.deepEqual(
      filterTasks(sample, { searchQuery: 'invoice' }).map((t) => t.id),
      ['3']
    );
  });

  it('keeps starred items first while sorting by priority, due date, newest, or name', () => {
    const active = sample.filter((t) => !t.trashed);
    assert.equal(sortTasks(active, 'name')[0].id, '2');
    assert.deepEqual(sortTasks(active, 'name').slice(1).map((t) => t.id), ['1', '3']);
    assert.deepEqual(sortTasks(active, 'dueDate').map((t) => t.id), ['2', '1', '3']);
    assert.deepEqual(sortTasks(active, 'newest').map((t) => t.id), ['2', '3', '1']);
    assert.deepEqual(sortTasks(active, 'priority').map((t) => t.id), ['2', '3', '1']);
  });
});
