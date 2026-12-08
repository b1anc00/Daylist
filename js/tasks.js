export function createTask(text) {
  const trimmedText = text.trim();
  if (!trimmedText) return null;
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`,
    text: trimmedText,
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

export function toggleTask(tasks, id) {
  return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
}

export function deleteTask(tasks, id) {
  return tasks.filter(task => task.id !== id);
}

export function editTask(tasks, id, text) {
  const trimmedText = text.trim();
  if (!trimmedText) return null;
  return tasks.map(task => task.id === id ? { ...task, text: trimmedText } : task);
}

export function filterTasks(tasks, filter) {
  return tasks.filter(task => filter === 'all' || (filter === 'completed' ? task.completed : !task.completed));
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const percent = total === 0 ? 0 : completed === total ? 100 : Math.min(99, Math.round(completed / total * 100));
  return { total, completed, active: total - completed, percent };
}

export function reorderTasks(tasks, ids) {
  if (ids.length !== tasks.length || new Set(ids).size !== tasks.length) return tasks;
  const byId = new Map(tasks.map(task => [task.id, task]));
  if (ids.some(id => !byId.has(id))) return tasks;
  return ids.map(id => byId.get(id));
}

export function restoreTasks(tasks, operations) {
  const restored = [...tasks];
  for (const { removed, order } of [...operations].reverse()) {
    for (const task of removed) {
      if (restored.some(item => item.id === task.id)) continue;
      const position = order.indexOf(task.id);
      const nextId = order.slice(position + 1).find(id => restored.some(item => item.id === id));
      const previousId = order.slice(0, position).reverse().find(id => restored.some(item => item.id === id));
      const index = nextId ? restored.findIndex(item => item.id === nextId)
        : previousId ? restored.findIndex(item => item.id === previousId) + 1 : 0;
      restored.splice(index, 0, task);
    }
  }
  return restored;
}
