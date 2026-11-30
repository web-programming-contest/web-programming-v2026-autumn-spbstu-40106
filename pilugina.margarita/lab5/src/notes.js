export const storageKey = 'lab5.variant15.notes.v1';
export const normalize = (value) => value.trim().toLocaleLowerCase('ru-RU');
export const compareNames = (first, second) =>
  first.localeCompare(second, 'ru');
export const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
});

export function localDate(value) {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function getTagNames(notes) {
  const tags = new Map();
  for (const note of notes) {
    for (const tag of note.tags) {
      tags.set(normalize(tag), tag);
    }
  }
  return tags;
}

export function getGroupNames(notes) {
  const groups = new Map();
  for (const note of notes) {
    const key = normalize(note.group);
    const group = groups.get(key);
    if (group) {
      group.count += 1;
    } else {
      groups.set(key, {label: note.group || 'Без группы', count: 1});
    }
  }
  return groups;
}

export function splitTags(input, knownTags) {
  const entries = input
    .split(',')
    .map((value) => value.trim().replace(/^#+\s*/, ''));
  const tags = new Map();
  for (const tag of entries) {
    const key = normalize(tag);
    if (key && !tags.has(key)) {
      tags.set(key, knownTags.get(key) ?? tag);
    }
  }
  return [...tags.values()];
}

export function filterNotes(notes, {query, group, tag, date}) {
  const search = normalize(query);
  return notes
    .filter(
      (note) =>
        (group === null || normalize(note.group) === group) &&
        (!tag || note.tags.some((value) => normalize(value) === tag)) &&
        (!date || localDate(note.createdAt) === date) &&
        (normalize(note.title).includes(search) ||
          normalize(note.body).includes(search)),
    )
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}

export function groupByTag(notes, tagNames, selectedTag) {
  const buckets = new Map();
  for (const note of notes) {
    const keys = selectedTag ? [selectedTag] : note.tags.map(normalize);
    for (const key of keys.length ? keys : ['']) {
      if (!buckets.has(key)) {
        buckets.set(key, []);
      }
      buckets.get(key).push(note);
    }
  }
  return [...buckets.entries()].sort(([first], [second]) => {
    if (!first || !second) {
      return Number(Boolean(second)) - Number(Boolean(first));
    }
    return compareNames(tagNames.get(first), tagNames.get(second));
  });
}

export function loadNotes() {
  try {
    const value = localStorage.getItem(storageKey);
    if (value !== null) {
      const saved = JSON.parse(value);
      if (Array.isArray(saved)) {
        return {notes: saved, error: ''};
      }
    }
  } catch {
    return {
      notes: [],
      error: 'Хранилище браузера недоступно.',
    };
  }

  const examples = [
    [
      'Подготовка к защите',
      'Повторить работу с DOM и событиями формы. Проверить совместную работу поиска и фильтров.',
      'Учёба',
      ['веб', 'важное'],
    ],
    [
      'Идеи для портфолио',
      'Собрать проекты и добавить к каждому описание, скриншот и ссылку на код.',
      'Проекты',
      ['идеи', 'веб'],
    ],
    [
      'Список книг',
      'Выбрать следующую книгу и записывать короткие мысли после каждой главы.',
      'Личное',
      ['чтение'],
    ],
    [
      'План лабораторной',
      'Сверить функциональность с заданием и проверить сохранение после обновления.',
      'Учёба',
      ['веб', 'план'],
    ],
    [
      'Настроить окружение',
      'Проверить запуск проекта в браузере и собрать архив с исходниками.',
      'Проекты',
      ['план'],
    ],
    [
      'Идеи на выходные',
      'Погулять по набережной и выбрать новый маршрут на следующий раз.',
      'Личное',
      ['идеи'],
    ],
  ];

  const notes = examples.map(([title, body, group, tags], index) => {
    const date = new Date();
    date.setDate(date.getDate() - index);
    return {
      id: `example-${index + 1}`,
      title,
      body,
      group,
      tags,
      createdAt: date.toISOString(),
    };
  });

  return {notes, error: ''};
}
