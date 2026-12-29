import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseTaskInput } from '../src/utils/parseTaskInput.js';

describe('parseTaskInput', () => {
  // Tuesday, Dec 29, 2026
  const ref = new Date(2026, 11, 29, 10, 0);

  it('returns plain task text when no shortcuts are present', () => {
    const res = parseTaskInput('Water the plants', { referenceDate: ref });
    assert.equal(res.name, 'Water the plants');
    assert.equal(res.hasMatches, false);
    assert.equal(res.dueDate, '');
  });

  it('reads relative dates, weekdays, and month names', () => {
    assert.equal(parseTaskInput('Pay rent today', { referenceDate: ref }).dueDate, '2026-12-29');
    assert.equal(parseTaskInput('Call mom tomorrow', { referenceDate: ref }).dueDate, '2026-12-30');
    assert.equal(parseTaskInput('Plan trip in 3 days', { referenceDate: ref }).dueDate, '2027-01-01');
    assert.equal(parseTaskInput('Team sync friday', { referenceDate: ref }).dueDate, '2027-01-01');
    assert.equal(parseTaskInput('Dentist jan 5', { referenceDate: ref }).dueDate, '2027-01-05');
    assert.equal(parseTaskInput('Submit form 2027-02-10', { referenceDate: ref }).dueDate, '2027-02-10');
  });

  it('extracts time, priority, recurrence, labels, group, and estimate together', () => {
    const res = parseTaskInput(
      'Buy milk tomorrow at 5:30pm !high @shopping #errands #home ~30m weekly',
      { referenceDate: ref, categories: ['General', 'Work', 'Shopping'] }
    );
    assert.equal(res.name, 'Buy milk');
    assert.equal(res.dueDate, '2026-12-30');
    assert.equal(res.dueTime, '17:30');
    assert.equal(res.priority, 'high');
    assert.equal(res.category, 'Shopping');
    assert.equal(res.recurrence, 'weekly');
    assert.deepEqual(res.tags, ['errands', 'home']);
    assert.equal(res.estimatedMinutes, 30);
    assert.equal(res.hasMatches, true);
  });

  it('supports p1-p4 priority shortcuts and keeps title if everything was tokens', () => {
    assert.equal(parseTaskInput('Fix outage p1', { referenceDate: ref }).priority, 'urgent');
    assert.equal(parseTaskInput('Read book ~1.5h', { referenceDate: ref }).estimatedMinutes, 90);
    const onlyToken = parseTaskInput('tomorrow', { referenceDate: ref });
    assert.equal(onlyToken.dueDate, '2026-12-30');
    assert.equal(onlyToken.name, 'tomorrow');
  });
});
