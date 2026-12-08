export const STORAGE_KEY = 'daylist:v1';
const THEME_KEY = 'daylist:theme';

export function loadTheme() {
  try {
    const theme = localStorage.getItem(THEME_KEY);
    return theme === 'light' || theme === 'dark' ? theme : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

function isValidTask(task) {
  return task !== null && typeof task === 'object'
    && typeof task.id === 'string' && task.id.trim().length > 0
    && typeof task.text === 'string' && task.text.trim().length > 0
    && typeof task.completed === 'boolean'
    && typeof task.createdAt === 'string' && Number.isFinite(Date.parse(task.createdAt));
}

export function loadState() {
  const fallback = { tasks: [], language: 'en', notice: null };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return fallback;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !Array.isArray(data.tasks)) {
      return { ...fallback, notice: 'storageRecovered' };
    }
    const seenIds = new Set();
    const tasks = data.tasks.filter(task => {
      if (!isValidTask(task) || seenIds.has(task.id)) return false;
      seenIds.add(task.id);
      return true;
    }).map(({ id, text, completed, createdAt }) => ({ id, text, completed, createdAt }));
    const validLanguage = data.language === 'en' || data.language === 'ru';
    return {
      tasks,
      language: validLanguage ? data.language : 'en',
      notice: tasks.length !== data.tasks.length || !validLanguage ? 'storageRecovered' : null,
    };
  } catch (error) {
    return { ...fallback, notice: error instanceof SyntaxError ? 'storageRecovered' : 'storageUnavailable' };
  }
}

export function saveState({ tasks, language }) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, tasks, language }));
    return true;
  } catch {
    return false;
  }
}
