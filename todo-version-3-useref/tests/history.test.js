import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createHistoryState,
  pushHistoryState,
  undoHistory,
  redoHistory,
} from '../src/utils/todoHistory.js';

describe('todoHistory', () => {
  it('supports pushing, undoing, and redoing snapshots', () => {
    let history = createHistoryState(['a']);
    history = pushHistoryState(history, ['a', 'b']);
    history = pushHistoryState(history, ['a', 'b', 'c']);

    assert.equal(history.past.length, 2);
    assert.deepEqual(history.present, ['a', 'b', 'c']);

    history = undoHistory(history);
    assert.deepEqual(history.present, ['a', 'b']);
    assert.equal(history.future.length, 1);

    history = redoHistory(history);
    assert.deepEqual(history.present, ['a', 'b', 'c']);
    assert.equal(history.future.length, 0);
  });

  it('clears redo history when branching and enforces the snapshot limit', () => {
    let history = createHistoryState([0]);
    history = pushHistoryState(history, [1], 3);
    history = pushHistoryState(history, [2], 3);
    history = undoHistory(history);
    assert.equal(history.future.length, 1);

    history = pushHistoryState(history, [9], 3);
    assert.equal(history.future.length, 0);

    history = pushHistoryState(history, [10], 3);
    history = pushHistoryState(history, [11], 3);
    assert.equal(history.past.length, 3);
    assert.deepEqual(history.past[0], [1]);
  });

  it('leaves history unchanged at boundaries', () => {
    const empty = createHistoryState([]);
    assert.equal(undoHistory(empty), empty);
    assert.equal(redoHistory(empty), empty);
    assert.equal(pushHistoryState(empty, empty.present), empty);
  });
});
