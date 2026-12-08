import test from 'node:test';
import assert from 'node:assert/strict';
import { createTask, toggleTask, editTask, deleteTask, getTaskStats, filterTasks, reorderTasks, restoreTasks } from '../js/tasks.js';

const tasks = ['A', 'B', 'C', 'D', 'E'].map((id, index) => ({
  id, text: `Task ${id}`, completed: index % 2 === 0, createdAt: '2026-12-08T00:00:00.000Z',
}));
const ids = items => items.map(task => task.id);

test('creating a task trims text and sets its identity, active status and creation date', () => {
  const before = Date.now();
  const task = createTask('  Plan the week  ');
  const after = Date.now();
  assert.equal(task.text, 'Plan the week');
  assert.equal(task.completed, false);
  assert.equal(typeof task.id, 'string');
  assert.ok(task.id.length > 0);
  assert.equal(new Date(task.createdAt).toISOString(), task.createdAt);
  assert.ok(Date.parse(task.createdAt) >= before && Date.parse(task.createdAt) <= after);
});

test('creating identical task names produces independent identities', () => {
  const first = createTask('Same task');
  const second = createTask('Same task');
  assert.notEqual(first.id, second.id);
  assert.equal(first.text, second.text);
});

test('empty and whitespace-only task text is rejected', () => {
  for (const text of ['', ' ', '\t\n\r', '\u00a0\u2003']) assert.equal(createTask(text), null);
});

test('completion can be toggled and reversed without changing text, metadata or the source list', () => {
  const completed = toggleTask(tasks, 'B');
  assert.deepEqual(completed[1], { ...tasks[1], completed: true });
  assert.deepEqual(completed.filter(task => task.id !== 'B'), tasks.filter(task => task.id !== 'B'));
  assert.equal(tasks[1].completed, false);
  assert.deepEqual(toggleTask(completed, 'B'), tasks);
});

test('toggling an unknown ID leaves every task unchanged', () => {
  assert.deepEqual(toggleTask(tasks, 'unknown'), tasks);
});

test('editing active and completed tasks trims text and preserves their identity and status', () => {
  for (const id of ['A', 'B']) {
    const updated = editTask(tasks, id, '  Updated task  ');
    assert.deepEqual(updated.find(task => task.id === id), { ...tasks.find(task => task.id === id), text: 'Updated task' });
    assert.deepEqual(updated.filter(task => task.id !== id), tasks.filter(task => task.id !== id));
    assert.equal(tasks.find(task => task.id === id).text, `Task ${id}`);
  }
});

test('blank edits are rejected without changing the existing tasks', () => {
  const snapshot = structuredClone(tasks);
  for (const text of ['', ' ', '\t\n', '\u00a0']) assert.equal(editTask(tasks, 'A', text), null);
  assert.deepEqual(tasks, snapshot);
});

test('deletion removes only the requested ID even when names are identical', () => {
  const duplicates = tasks.map(task => ({ ...task, text: 'Same task' }));
  const remaining = deleteTask(duplicates, 'B');
  assert.deepEqual(ids(remaining), ['A', 'C', 'D', 'E']);
  assert.deepEqual(remaining, duplicates.filter(task => task.id !== 'B'));
  assert.equal(duplicates.length, 5);
});

test('deleting an unknown ID does not remove any task', () => {
  assert.deepEqual(deleteTask(tasks, 'unknown'), tasks);
});

test('empty-list statistics are finite zero values', () => {
  assert.deepEqual(getTaskStats([]), { total: 0, completed: 0, active: 0, percent: 0 });
});

test('mixed statistics count the full list and round ordinary fractions', () => {
  assert.deepEqual(getTaskStats(tasks), { total: 5, completed: 3, active: 2, percent: 60 });
  assert.equal(getTaskStats([{ completed: true }, { completed: false }, { completed: false }]).percent, 33);
  assert.equal(getTaskStats([{ completed: true }, { completed: true }, { completed: false }]).percent, 67);
});

test('all-active task statistics show zero progress', () => {
  assert.deepEqual(getTaskStats(tasks.map(task => ({ ...task, completed: false }))), { total: 5, completed: 0, active: 5, percent: 0 });
});

test('100 percent is shown for a nonempty list only when every task is complete', () => {
  for (const total of [1, 200, 1000]) {
    assert.deepEqual(getTaskStats(Array.from({ length: total }, () => ({ completed: true }))), { total, completed: total, active: 0, percent: 100 });
  }
});

test('one remaining task keeps rounded progress below 100 even for large lists', () => {
  for (const total of [2, 199, 200, 201, 1000, 10000]) {
    const stats = getTaskStats(Array.from({ length: total }, (_, index) => ({ completed: index !== total - 1 })));
    assert.equal(stats.total, total);
    assert.equal(stats.completed, total - 1);
    assert.equal(stats.active, 1);
    assert.ok(stats.percent < 100);
    assert.equal(stats.percent, Math.min(99, Math.round((total - 1) / total * 100)));
  }
});

test('moving tasks preserves every task object and leaves the input order untouched', () => {
  const reordered = reorderTasks(tasks, ['E', 'B', 'C', 'D', 'A']);
  assert.deepEqual(ids(reordered), ['E', 'B', 'C', 'D', 'A']);
  assert.deepEqual(ids(tasks), ['A', 'B', 'C', 'D', 'E']);
  for (const task of reordered) assert.equal(task, tasks.find(item => item.id === task.id));
});

test('incomplete, duplicate and foreign ID lists cannot discard or duplicate tasks', () => {
  for (const invalid of [['A'], ['A', 'B', 'C', 'D', 'D'], ['A', 'B', 'C', 'D', 'unknown']]) {
    assert.equal(reorderTasks(tasks, invalid), tasks);
  }
});

test('filtered views retain the manually selected order', () => {
  const reordered = reorderTasks(tasks, ['E', 'D', 'C', 'B', 'A']);
  assert.deepEqual(ids(filterTasks(reordered, 'active')), ['D', 'B']);
  assert.deepEqual(ids(filterTasks(reordered, 'completed')), ['E', 'C', 'A']);
});

test('Undo uses the next surviving neighbor without changing the order of survivors', () => {
  const survivors = reorderTasks(tasks.filter(task => task.id !== 'B'), ['E', 'A', 'C', 'D']);
  const restored = restoreTasks(survivors, [{ removed: [tasks[1]], order: ids(tasks) }]);
  assert.deepEqual(ids(restored), ['E', 'A', 'B', 'C', 'D']);
  assert.deepEqual(restored[2], tasks[1]);
  assert.deepEqual(ids(survivors), ['E', 'A', 'C', 'D']);
});

test('Undo several removals after a move restores metadata and preserves a newly added task', () => {
  const operations = [
    { removed: [tasks[1]], order: ids(tasks) },
    { removed: [tasks[0], tasks[2]], order: ['A', 'C', 'D', 'E'] },
  ];
  const added = { ...tasks[0], id: 'F', text: 'New task' };
  const restored = restoreTasks([tasks[4], tasks[3], added], operations);
  assert.deepEqual(ids(restored), ['E', 'A', 'B', 'C', 'D', 'F']);
  assert.deepEqual(restored.filter(task => task.id !== 'F').sort((a, b) => a.id.localeCompare(b.id)), tasks);
  assert.deepEqual(restoreTasks(restored, operations), restored);
});

test('Undo a full clear restores original relative order ahead of newly created tasks', () => {
  const added = { ...tasks[0], id: 'F' };
  const restored = restoreTasks([added], [{ removed: tasks, order: ids(tasks) }]);
  assert.deepEqual(ids(restored), ['A', 'B', 'C', 'D', 'E', 'F']);
});
