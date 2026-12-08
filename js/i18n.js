const dictionaries = {
  en: {
    finishEditing: 'Save or cancel this edit before editing another task. Your draft is preserved.',
    reorder: 'Move task', reorderHint: 'Drag to move. Or press Space, use arrow keys, then Space to drop; Escape to cancel.',
    reorderInstructions: 'In All tasks: drag the six-dot handle, or press Space or Enter to pick up, Up/Down to move, Home/End for first/last, Space or Enter to drop, Escape to cancel.',
    moveStart: 'Task picked up.', movePreview: 'Task moved.', moveDone: 'Move finished.', moveCancel: 'Move cancelled.',
    switchToDark: 'Switch to Ink theme', switchToLight: 'Switch to Paper theme',
    themeStorageFailed: 'Your theme preference could not be saved. It will apply for this visit.',
    pageTitle: 'Daylist — Make today count.', skip: 'Skip to tasks', language: 'Language',
    eyebrow: 'A little better every day', title: 'Make today count.',
    subtitle: 'Clear your mind, one task at a time.', inputLabel: 'New task',
    placeholder: "What's on your mind?", add: 'Add task', tasks: 'My tasks',
    emptyTitle: 'A little room for a fresh start.', emptyHint: 'Add your first task. Small steps count.',
    footer: 'A little less on your mind.', localNote: 'Saved in this browser',
    unsavedNote: 'Changes are not saved', emptyInput: 'Give your task a name first.',
    complete: 'Mark as completed', activate: 'Mark as active', remove: 'Delete task',
    added: 'Task added.', completed: 'Task completed.', activated: 'Task marked as active.', deleted: 'Task deleted.',
    all: 'All', active: 'Active', completedFilter: 'Completed', filters: 'Filter tasks',
    edit: 'Edit task', editLabel: 'Task text', save: 'Save changes', cancel: 'Cancel editing', edited: 'Task updated.',
    undo: 'Undo', restored: 'Tasks restored.', clearCompleted: 'Clear completed',
    progressEmpty: 'A fresh start awaits.', progressStart: 'One small step is a good start.',
    progressSome: 'Every little step counts.', progressAll: 'All done. Take a little breath.',
    activeEmptyTitle: 'A clear page ahead.', activeEmptyHint: 'No active tasks. Enjoy a little breathing room.',
    completedEmptyTitle: 'Small steps start here.', completedEmptyHint: 'Completed tasks will appear here.',
    storageRecovered: 'Some saved data could not be read. Valid tasks are still available.',
    storageUnavailable: 'Browser storage is unavailable. Changes may be lost when you leave this page.',
    storageFailed: 'Your changes could not be saved. You can keep using this page, but changes may be lost on reload.',
  },
  ru: {
    finishEditing: 'Сохрани или отмени эту правку перед редактированием другой задачи. Черновик сохранён в редакторе.',
    reorder: 'Переместить задачу', reorderHint: 'Перетащи за точки. Или нажми Пробел, перемещай стрелками и снова нажми Пробел; Escape — отмена.',
    reorderInstructions: 'В списке «Все»: перетащи за шесть точек или нажми Пробел либо Enter для захвата. Стрелки вверх/вниз — перемещение, Home/End — в начало/конец, Пробел или Enter — завершение, Escape — отмена.',
    moveStart: 'Задача захвачена.', movePreview: 'Задача перемещена.', moveDone: 'Перемещение завершено.', moveCancel: 'Перемещение отменено.',
    switchToDark: 'Включить тёмную тему Ink', switchToLight: 'Включить светлую тему Paper',
    themeStorageFailed: 'Не удалось сохранить выбор темы. Он будет действовать до закрытия страницы.',
    pageTitle: 'Daylist — Пусть день будет твоим.', skip: 'Перейти к задачам', language: 'Язык',
    eyebrow: 'Каждый день немного лучше', title: 'Пусть день будет твоим.',
    subtitle: 'Освободи мысли — по одной задаче за раз.', inputLabel: 'Новая задача',
    placeholder: 'Что у тебя в планах?', add: 'Добавить', tasks: 'Мои задачи',
    emptyTitle: 'Место для нового начала.', emptyHint: 'Добавь первую задачу. Маленькие шаги важны.',
    footer: 'Чуть меньше забот в голове.', localNote: 'Сохранено в этом браузере',
    unsavedNote: 'Изменения не сохранены', emptyInput: 'Сначала напиши название задачи.',
    complete: 'Отметить выполненной', activate: 'Вернуть в активные', remove: 'Удалить задачу',
    added: 'Задача добавлена.', completed: 'Задача выполнена.', activated: 'Задача снова активна.', deleted: 'Задача удалена.',
    all: 'Все', active: 'Активные', completedFilter: 'Выполненные', filters: 'Фильтры задач',
    edit: 'Редактировать задачу', editLabel: 'Текст задачи', save: 'Сохранить изменения', cancel: 'Отменить редактирование', edited: 'Задача изменена.',
    undo: 'Отменить', restored: 'Задачи восстановлены.', clearCompleted: 'Удалить выполненные',
    progressEmpty: 'Впереди новое начало.', progressStart: 'Начни с маленького шага.',
    progressSome: 'Каждый маленький шаг важен.', progressAll: 'Всё готово. Можно выдохнуть.',
    activeEmptyTitle: 'Впереди чистая страница.', activeEmptyHint: 'Активных задач нет. Можно немного отдохнуть.',
    completedEmptyTitle: 'Всё начинается с малого.', completedEmptyHint: 'Здесь появятся выполненные задачи.',
    storageRecovered: 'Не удалось прочитать часть сохранённых данных. Корректные задачи доступны.',
    storageUnavailable: 'Хранилище браузера недоступно. После закрытия страницы изменения могут потеряться.',
    storageFailed: 'Не удалось сохранить изменения. Можно продолжить работу, но после перезагрузки изменения могут потеряться.',
  },
};

export function translate(language, key) {
  return dictionaries[language]?.[key] ?? dictionaries.en[key] ?? key;
}

export function taskCount(language, count) {
  if (language === 'en') return `${count} ${count === 1 ? 'task' : 'tasks'}`;
  const last = count % 10;
  const lastTwo = count % 100;
  const word = lastTwo >= 11 && lastTwo <= 14 ? 'задач'
    : last === 1 ? 'задача' : last >= 2 && last <= 4 ? 'задачи' : 'задач';
  return `${count} ${word}`;
}

export function progressSummary(language, completed, total) {
  return language === 'ru' ? `Выполнено ${completed} из ${total}` : `${completed} of ${total} tasks completed`;
}

export function remainingSummary(language, count) {
  return language === 'ru' ? `Осталось: ${taskCount(language, count)}` : `${taskCount(language, count)} remaining`;
}

export function deletedSummary(language, count) {
  return language === 'ru' ? `Удалено: ${taskCount(language, count)}` : `${taskCount(language, count)} deleted`;
}

export function moveSummary(language, key, index, total) {
  return `${translate(language, key)} ${language === 'ru' ? 'Позиция' : 'Position'} ${index + 1} ${language === 'ru' ? 'из' : 'of'} ${total}.`;
}
