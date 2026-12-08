import { translate, progressSummary, remainingSummary, deletedSummary } from './i18n.js';
import { filterTasks, getTaskStats } from './tasks.js';

export const elements = {
  form: document.querySelector('#task-form'),
  input: document.querySelector('#task-input'),
  error: document.querySelector('#input-error'),
  list: document.querySelector('#task-list'),
  languages: document.querySelector('#language-switch'),
  notice: document.querySelector('#storage-notice'),
  filters: document.querySelector('#filters'),
  clear: document.querySelector('#clear-completed'),
  toast: document.querySelector('#undo-toast'),
  undo: document.querySelector('#undo-button'),
  theme: document.querySelector('#theme-toggle'),
};

function icon(path, size = 18) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [name, value] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) {
    svg.setAttribute(name, value);
  }
  const shape = document.createElementNS(svg.namespaceURI, 'path');
  shape.setAttribute('d', path);
  svg.append(shape);
  return svg;
}

function actionButton(className, title, path) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', title);
  button.title = title;
  button.append(icon(path));
  return button;
}

const taskRows = new Map();

function createTaskRow(task, addedId) {
  const row = document.createElement('li');
  row.className = 'task-row';
  row.dataset.id = task.id;
  const handle = actionButton('drag-handle', '', 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01');
  handle.querySelector('svg').setAttribute('stroke-width', '3.2');
  handle.setAttribute('aria-describedby', 'reorder-instructions');
  handle.setAttribute('aria-pressed', 'false');
  const body = document.createElement('div');
  body.className = 'task-body';
  row.append(handle, body);
  if (task.id === addedId && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    row.classList.add('is-new');
    row.addEventListener('animationend', () => row.classList.remove('is-new'), { once: true });
    row.addEventListener('animationcancel', () => row.classList.remove('is-new'), { once: true });
  }
  return row;
}

function updateEditor(body, editing, language) {
  if (!body.querySelector('.edit-form')) {
    const form = document.createElement('form');
    form.className = 'edit-form';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'edit-input';
    const save = actionButton('edit-save icon-button', '', 'm6 12 4 4 8-8');
    save.type = 'submit';
    form.append(input, save, actionButton('edit-cancel icon-button', '', 'm6 6 12 12M6 18 18 6'));
    body.replaceChildren(form);
  }
  const form = body.querySelector('form');
  const input = form.querySelector('input');
  if (input.value !== editing.text) input.value = editing.text;
  input.setAttribute('aria-label', translate(language, 'editLabel'));
  input.setAttribute('aria-invalid', String(editing.error));
  for (const [selector, key] of [['.edit-save', 'save'], ['.edit-cancel', 'cancel']]) {
    const button = form.querySelector(selector);
    button.setAttribute('aria-label', translate(language, key));
    button.title = translate(language, key);
  }
  let error = form.querySelector('.edit-error');
  if (editing.error) {
    if (!error) {
      error = document.createElement('p');
      error.id = 'edit-error';
      error.className = 'input-error edit-error';
      error.setAttribute('role', 'alert');
      form.append(error);
    }
    error.textContent = translate(language, 'emptyInput');
    input.setAttribute('aria-describedby', error.id);
  } else {
    error?.remove();
    input.removeAttribute('aria-describedby');
  }
  let notice = form.querySelector('.edit-notice');
  if (editing.notice) {
    if (!notice) {
      notice = document.createElement('p');
      notice.id = 'edit-notice';
      notice.className = 'edit-notice';
      form.append(notice);
    }
    notice.textContent = translate(language, 'finishEditing');
    input.setAttribute('aria-describedby', editing.error ? 'edit-error edit-notice' : 'edit-notice');
  } else {
    notice?.remove();
  }
}

function updateTaskBody(body, task, language) {
  if (!body.querySelector('.task-label')) {
    const label = document.createElement('label');
    label.className = 'task-label';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    const checkmark = document.createElement('span');
    checkmark.className = 'checkmark';
    checkmark.setAttribute('aria-hidden', 'true');
    checkmark.append(icon('m6 12 4 4 8-8', 14));
    const text = document.createElement('span');
    text.className = 'task-text';
    label.append(checkbox, checkmark, text);
    const edit = actionButton('edit-button icon-button', '', 'm14 5 5 5M4 20l5-1L21 7l-5-5L4 14v6Z');
    const remove = actionButton('delete-button', '', 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7');
    body.replaceChildren(label, edit, remove);
  }
  const checkbox = body.querySelector('input');
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', `${translate(language, task.completed ? 'activate' : 'complete')}: ${task.text}`);
  const text = body.querySelector('.task-text');
  if (text.textContent !== task.text) text.textContent = task.text;
  for (const [selector, key] of [['.edit-button', 'edit'], ['.delete-button', 'remove']]) {
    const button = body.querySelector(selector);
    button.setAttribute('aria-label', `${translate(language, key)}: ${task.text}`);
    button.title = translate(language, key);
  }
}

export function moveRowBefore(row, next) {
  if (row === next || (row.parentElement === elements.list && row.nextElementSibling === next)) return;
  const focused = document.activeElement;
  const ownsFocus = row.contains(focused);
  const selection = ownsFocus && focused.matches('input[type="text"]') ? [focused.selectionStart, focused.selectionEnd] : null;
  if (elements.list.moveBefore && row.parentElement === elements.list) elements.list.moveBefore(row, next);
  else elements.list.insertBefore(row, next);
  if (ownsFocus && document.activeElement !== focused) {
    focused.focus({ preventScroll: true });
    if (selection) focused.setSelectionRange(...selection);
  }
}

export function renderTasks(tasks, language, filter = 'all', editing = null, addedId = null) {
  const ids = new Set(tasks.map(task => task.id));
  for (const [id, row] of taskRows) {
    if (!ids.has(id)) {
      row.remove();
      taskRows.delete(id);
    }
  }
  let cursor = elements.list.firstElementChild;
  for (const task of tasks) {
    let row = taskRows.get(task.id);
    if (!row) {
      row = createTaskRow(task, addedId);
      taskRows.set(task.id, row);
    }
    row.classList.toggle('is-completed', task.completed);
    row.hidden = filter !== 'all' && (filter === 'completed' ? !task.completed : task.completed);
    if (row.hidden) row.classList.remove('is-new');
    const handle = row.querySelector('.drag-handle');
    handle.disabled = filter !== 'all';
    handle.setAttribute('aria-label', `${translate(language, 'reorder')}: ${task.text}`);
    handle.title = translate(language, 'reorderHint');
    const body = row.querySelector('.task-body');
    if (editing?.id === task.id) updateEditor(body, editing, language);
    else updateTaskBody(body, task, language);
    if (row !== cursor) moveRowBefore(row, cursor);
    cursor = row.nextElementSibling;
  }
  const visibleTasks = filterTasks(tasks, filter);
  document.querySelector('#empty-state').hidden = visibleTasks.length > 0;
  const emptyPrefix = tasks.length === 0 || filter === 'all' ? 'empty' : `${filter}Empty`;
  document.querySelector('#empty-state h3').textContent = translate(language, `${emptyPrefix}Title`);
  document.querySelector('#empty-state p').textContent = translate(language, emptyPrefix === 'empty' ? 'emptyHint' : `${emptyPrefix}Hint`);
  renderStats(tasks, language, filter);
}

let percentFrame;
let displayedPercent = 0;
let targetPercent = 0;

function animatePercent(percent) {
  const maximum = percent === 100 ? 100 : 99;
  if (displayedPercent > maximum) {
    displayedPercent = maximum;
    document.querySelector('#progress-percent').textContent = `${maximum}%`;
  }
  if (percent === targetPercent) return;
  targetPercent = percent;
  cancelAnimationFrame(percentFrame);
  const start = displayedPercent;
  const startedAt = performance.now();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function step(now) {
    const fraction = reducedMotion ? 1 : Math.min((now - startedAt) / 300, 1);
    displayedPercent = start + (percent - start) * (1 - (1 - fraction) ** 3);
    document.querySelector('#progress-percent').textContent = `${Math.min(maximum, Math.round(displayedPercent))}%`;
    if (fraction < 1) percentFrame = requestAnimationFrame(step);
  }
  percentFrame = requestAnimationFrame(step);
}

export function renderStats(tasks, language, filter) {
  const stats = getTaskStats(tasks);
  const key = !stats.total ? 'progressEmpty' : stats.completed === stats.total ? 'progressAll' : stats.completed ? 'progressSome' : 'progressStart';
  document.querySelector('#progress-title').textContent = translate(language, key);
  const summary = progressSummary(language, stats.completed, stats.total);
  document.querySelector('#progress-summary').textContent = summary;
  const ring = document.querySelector('#progress-ring');
  ring.setAttribute('aria-label', summary);
  ring.setAttribute('aria-valuenow', stats.percent);
  ring.querySelector('.ring-value').style.strokeDashoffset = 100 - stats.percent;
  document.querySelector('.progress-card').classList.toggle('is-all-done', stats.total > 0 && stats.completed === stats.total);
  animatePercent(stats.percent);
  elements.filters.setAttribute('aria-label', translate(language, 'filters'));
  for (const [value, key, count] of [['all', 'all', stats.total], ['active', 'active', stats.active], ['completed', 'completedFilter', stats.completed]]) {
    let button = elements.filters.querySelector(`[data-filter="${value}"]`);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.dataset.filter = value;
      elements.filters.append(button);
    }
    button.textContent = `${translate(language, key)} ${count}`;
    button.setAttribute('aria-pressed', String(filter === value));
  }
  document.querySelector('#remaining-count').textContent = remainingSummary(language, stats.active);
  elements.clear.disabled = stats.completed === 0;
}

export function renderUndo(language, count) {
  elements.toast.hidden = !count;
  document.querySelector('#undo-message').textContent = count ? deletedSummary(language, count) : '';
  elements.undo.textContent = translate(language, 'undo');
}

export function renderLanguage(language) {
  document.documentElement.lang = language;
  document.title = translate(language, 'pageTitle');
  document.querySelectorAll('[data-i18n]').forEach(element => {
    element.textContent = translate(language, element.dataset.i18n);
  });
  elements.input.placeholder = translate(language, 'placeholder');
  elements.languages.setAttribute('aria-label', translate(language, 'language'));
  elements.languages.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  });
  renderTheme(language);
}

export function renderTheme(language) {
  const dark = document.documentElement.dataset.theme === 'dark';
  const label = translate(language, dark ? 'switchToLight' : 'switchToDark');
  elements.theme.setAttribute('aria-label', label);
  elements.theme.title = label;
  document.querySelector('meta[name="theme-color"]').content = dark ? '#1B1B1A' : '#F3F2EB';
}

export function showInputError(language, visible) {
  elements.error.textContent = visible ? translate(language, 'emptyInput') : '';
  elements.error.hidden = !visible;
  elements.input.setAttribute('aria-invalid', String(visible));
}

export function showStorageNotice(language, notice) {
  elements.notice.textContent = notice ? translate(language, notice) : '';
  elements.notice.hidden = !notice;
  const unsaved = notice === 'storageFailed' || notice === 'storageUnavailable';
  document.querySelector('.local-note').textContent = translate(language, unsaved ? 'unsavedNote' : 'localNote');
}

export function announce(language, key) {
  document.querySelector('#announcement').textContent = translate(language, key);
}
