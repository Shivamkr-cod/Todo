import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STARTER_TEMPLATES,
  normalizeCustomGroups,
  normalizeTemplate,
} from '../src/utils/storagePrefs.js';

describe('storagePrefs', () => {
  it('deduplicates custom groups and ignores built-in names', () => {
    const cleaned = normalizeCustomGroups([
      '  Reading  ',
      'work',
      'reading',
      '',
      'Finance',
      'General',
      '  ',
    ]);
    assert.deepEqual(cleaned, ['Reading', 'Finance']);
  });

  it('normalizes saved templates and ships built-in starters', () => {
    assert.ok(STARTER_TEMPLATES.length >= 3);
    assert.equal(normalizeTemplate({ name: '   ' }), null);

    const tpl = normalizeTemplate({
      name: '  Bug triage  ',
      category: 'Work',
      priority: 'high',
      estimatedMinutes: 30,
      tags: ['dev', '  '],
      subtasks: ['Check inbox', { title: 'Tag issues' }, ''],
    });
    assert.equal(tpl.name, 'Bug triage');
    assert.equal(tpl.estimatedMinutes, 30);
    assert.deepEqual(tpl.tags, ['dev']);
    assert.deepEqual(tpl.subtasks, [{ title: 'Check inbox' }, { title: 'Tag issues' }]);
    assert.equal(tpl.isBuiltIn, false);
  });
});
