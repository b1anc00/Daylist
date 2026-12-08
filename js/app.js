import { createTask, toggleTask, editTask, filterTasks, restoreTasks, reorderTasks } from './tasks.js';
import { setupReordering } from './reorder.js';
import { moveSummary } from './i18n.js';
import { loadState, saveState, loadTheme, saveTheme } from './storage.js';
import { elements, moveRowBefore, renderLanguage, renderTheme, renderTasks, renderUndo, showInputError, showStorageNotice, announce } from './ui.js';

const state = loadState();
let selectedTheme = loadTheme();
let themeSaveFailed = false;
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let filter = 'all';
let editing = null;
let hasInputError = false;
let pendingDeletions = [];
let undoTimer;
const reordering = setupReordering({
  list: elements.list,
  moveRowBefore,
  canStart: () => filter === 'all',
  onCommit: ids => {
    state.tasks = reorderTasks(state.tasks, ids);
    persist();
  },
  onAnnounce: (key, index, total) => {
    document.querySelector('#announcement').textContent = moveSummary(state.language, key, index, total);
  },
});

function persist() {
  state.notice = saveState(state) ? null : 'storageFailed';
  renderNotice();
}

function renderNotice() {
  showStorageNotice(state.language, state.notice ?? (themeSaveFailed ? 'themeStorageFailed' : null));
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  renderTheme(state.language);
}

elements.theme.addEventListener('click', () => {
  selectedTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(selectedTheme);
  themeSaveFailed = !saveTheme(selectedTheme);
  renderNotice();
});

systemTheme.addEventListener('change', event => {
  if (selectedTheme === null) applyTheme(event.matches ? 'dark' : 'light');
});

function renderList(addedId = null) {
  reordering.cancel();
  renderTasks(state.tasks, state.language, filter, editing, addedId);
}

function render() {
  renderLanguage(state.language);
  renderList();
  renderUndo(state.language, pendingDeletions.reduce((count, operation) => count + operation.removed.length, 0));
  showInputError(state.language, hasInputError);
  renderNotice();
}

function findRow(id) {
  return [...elements.list.children].find(row => row.dataset.id === id && !row.hidden);
}

function focusRow(id, selector = 'input') {
  (findRow(id)?.querySelector(selector) ?? elements.input).focus({ preventScroll: true });
}

function focusEditor() {
  focusRow(editing.id, '.edit-input');
}

function scheduleUndoExpiry() {
  clearTimeout(undoTimer);
  if (!pendingDeletions.length || elements.toast.matches(':hover') || elements.toast.contains(document.activeElement) || document.hidden) return;
  undoTimer = setTimeout(() => {
    pendingDeletions = [];
    renderUndo(state.language, 0);
  }, 6000);
}

function removeTasks(ids) {
  const visible = filterTasks(state.tasks, filter);
  const firstIndex = visible.findIndex(task => ids.includes(task.id));
  const removed = state.tasks.filter(task => ids.includes(task.id));
  if (!removed.length) return;
  pendingDeletions.push({ removed, order: state.tasks.map(task => task.id) });
  state.tasks = state.tasks.filter(task => !ids.includes(task.id));
  if (editing && ids.includes(editing.id)) editing = null;
  persist();
  render();
  const remaining = filterTasks(state.tasks, filter);
  const next = remaining[Math.min(Math.max(0, firstIndex), remaining.length - 1)];
  focusRow(next?.id, '.delete-button');
  scheduleUndoExpiry();
}

elements.form.addEventListener('submit', event => {
  event.preventDefault();
  if (event.isComposing) return;
  const task = createTask(elements.input.value);
  hasInputError = !task;
  showInputError(state.language, hasInputError);
  if (!task) {
    elements.input.focus();
    return;
  }
  state.tasks = [...state.tasks, task];
  if (filter === 'completed') filter = 'all';
  persist();
  renderList(task.id);
  elements.input.value = '';
  elements.input.focus();
  announce(state.language, 'added');
});

elements.input.addEventListener('input', () => {
  if (hasInputError) {
    hasInputError = false;
    showInputError(state.language, false);
  }
});

elements.list.addEventListener('change', event => {
  if (!event.target.matches('input[type="checkbox"]')) return;
  const id = event.target.closest('.task-row').dataset.id;
  const visible = filterTasks(state.tasks, filter);
  const index = visible.findIndex(task => task.id === id);
  state.tasks = toggleTask(state.tasks, id);
  const task = state.tasks.find(item => item.id === id);
  persist();
  renderList();
  const remaining = filterTasks(state.tasks, filter);
  focusRow(findRow(id) ? id : remaining[Math.min(index, remaining.length - 1)]?.id);
  announce(state.language, task.completed ? 'completed' : 'activated');
});

elements.list.addEventListener('click', event => {
  const row = event.target.closest('.task-row');
  if (!row) return;
  const id = row.dataset.id;
  if (event.target.closest('.delete-button')) removeTasks([id]);
  if (event.target.closest('.edit-button')) {
    if (editing && editing.id !== id) {
      if (!findRow(editing.id)) filter = 'all';
      editing.notice = true;
      renderList();
      focusEditor();
      findRow(editing.id)?.scrollIntoView({ block: 'nearest' });
      announce(state.language, 'finishEditing');
      return;
    }
    editing = { id, text: state.tasks.find(task => task.id === id).text, error: false };
    renderList();
    focusEditor();
    findRow(id).querySelector('.edit-input').select();
  }
  if (event.target.closest('.edit-cancel')) cancelEditing();
});

function cancelEditing() {
  const id = editing.id;
  editing = null;
  renderList();
  focusRow(id, '.edit-button');
}

elements.list.addEventListener('input', event => {
  if (!event.target.matches('.edit-input') || !editing) return;
  editing.text = event.target.value;
  if (editing.error && editing.text.trim()) {
    editing.error = false;
    event.target.setAttribute('aria-invalid', 'false');
    if (editing.notice) event.target.setAttribute('aria-describedby', 'edit-notice');
    else event.target.removeAttribute('aria-describedby');
    event.target.closest('form').querySelector('.edit-error')?.remove();
  }
});

elements.list.addEventListener('submit', event => {
  event.preventDefault();
  if (!editing) return;
  const updated = editTask(state.tasks, editing.id, editing.text);
  if (!updated) {
    editing.error = true;
    renderList();
    focusEditor();
    return;
  }
  const id = editing.id;
  state.tasks = updated;
  editing = null;
  persist();
  renderList();
  focusRow(id, '.edit-button');
  announce(state.language, 'edited');
});

elements.list.addEventListener('keydown', event => {
  if (event.key === 'Escape' && event.target.closest('.edit-form')) {
    event.preventDefault();
    cancelEditing();
  }
});

elements.filters.addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  renderList();
});

elements.clear.addEventListener('click', () => {
  removeTasks(state.tasks.filter(task => task.completed).map(task => task.id));
});

elements.undo.addEventListener('click', () => {
  if (!pendingDeletions.length) return;
  state.tasks = restoreTasks(state.tasks, pendingDeletions);
  pendingDeletions = [];
  clearTimeout(undoTimer);
  persist();
  render();
  elements.input.focus();
  announce(state.language, 'restored');
});

elements.toast.addEventListener('mouseenter', () => {
  clearTimeout(undoTimer);
});

elements.toast.addEventListener('mouseleave', () => {
  scheduleUndoExpiry();
});
elements.toast.addEventListener('focusin', () => clearTimeout(undoTimer));
elements.toast.addEventListener('focusout', scheduleUndoExpiry);
document.addEventListener('visibilitychange', scheduleUndoExpiry);

elements.languages.addEventListener('click', event => {
  const button = event.target.closest('[data-language]');
  if (!button || button.dataset.language === state.language) return;
  state.language = button.dataset.language;
  persist();
  render();
});

render();
