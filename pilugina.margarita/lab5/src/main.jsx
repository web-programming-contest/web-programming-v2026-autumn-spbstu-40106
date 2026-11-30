import React, {useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {
  compareNames,
  dateFormatter,
  filterNotes,
  getGroupNames,
  getTagNames,
  groupByTag,
  loadNotes,
  localDate,
  normalize,
  splitTags,
  storageKey,
} from './notes.js';
import './styles.css';

const emptyFilters = {query: '', group: null, tag: '', date: ''};
const emptyDraft = {title: '', body: '', group: '', tags: ''};
const pluralRules = new Intl.PluralRules('ru-RU');
const noteWords = {
  one: 'заметка',
  few: 'заметки',
  many: 'заметок',
  other: 'заметки',
};

function NoteCard({note, activeTag, onTag, onEdit, onDelete}) {
  return (
    <article className="note-card" data-testid="note-item">
      <div className="note-top">
        <span className="note-group">{note.group || 'Без группы'}</span>
        <div className="note-actions">
          <button
            className="card-button"
            type="button"
            data-testid="note-edit"
            aria-label={`Редактировать: ${note.title}`}
            onClick={() => onEdit(note)}
          >
            Изменить
          </button>
          <button
            className="card-button delete-note"
            type="button"
            data-testid="note-delete"
            aria-label={`Удалить: ${note.title}`}
            onClick={() => onDelete(note)}
          >
            Удалить
          </button>
        </div>
      </div>
      <h3 className="note-title">{note.title}</h3>
      {note.body && <p className="note-body">{note.body}</p>}
      {note.tags.length > 0 && (
        <ul className="tags" aria-label="Теги">
          {note.tags.map((value) => (
            <li key={normalize(value)}>
              <button
                className="tag-chip"
                type="button"
                aria-pressed={activeTag === normalize(value)}
                onClick={() => onTag(normalize(value))}
              >
                #{value}
              </button>
            </li>
          ))}
        </ul>
      )}
      <footer className="note-footer">
        <time dateTime={localDate(note.createdAt)}>
          {dateFormatter.format(new Date(note.createdAt))}
        </time>
      </footer>
    </article>
  );
}

function NoteForm({
  draft,
  editing,
  groupOptions,
  titleRef,
  onChange,
  onSubmit,
  onCancel,
}) {
  return (
    <form
      className="composer"
      aria-labelledby="composer-title"
      onSubmit={onSubmit}
    >
      <h2 id="composer-title">
        {editing ? 'Редактировать заметку' : 'Новая заметка'}
      </h2>
      <div className="form-fields">
        <label className="wide-field">
          Заголовок
          <input
            type="text"
            data-testid="note-title"
            name="title"
            ref={titleRef}
            maxLength={100}
            required
            value={draft.title}
            onChange={onChange}
          />
        </label>
        <label className="wide-field">
          Текст заметки
          <textarea
            data-testid="note-content"
            name="body"
            rows={3}
            value={draft.body}
            onChange={onChange}
          />
        </label>
        <label>
          Группа
          <input
            type="text"
            name="group"
            list="group-options"
            maxLength={40}
            placeholder="Например, Учёба"
            value={draft.group}
            onChange={onChange}
          />
          <datalist id="group-options">
            {groupOptions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
        <label>
          Теги
          <input
            type="text"
            name="tags"
            placeholder="Через запятую"
            value={draft.tags}
            onChange={onChange}
          />
        </label>
      </div>
      <div className="dialog-actions">
        {editing && (
          <button className="button secondary" type="button" onClick={onCancel}>
            Отмена
          </button>
        )}
        <button className="button primary" type="submit" data-testid="note-add">
          {editing ? 'Сохранить изменения' : 'Добавить заметку'}
        </button>
      </div>
    </form>
  );
}

function App() {
  const [saved, setSaved] = useState(loadNotes);
  const [filters, setFilters] = useState(emptyFilters);
  const [byTags, setByTags] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const titleRef = useRef(null);
  const deleteDialogRef = useRef(null);
  const {notes, error} = saved;
  const groupNames = getGroupNames(notes);
  const tagNames = getTagNames(notes);
  const visible = filterNotes(notes, filters);
  const hasFilters = Boolean(
    filters.query.trim() ||
    filters.group !== null ||
    filters.tag ||
    filters.date,
  );
  const sortedGroups = [...groupNames].sort(([, first], [, second]) =>
    compareNames(first.label, second.label),
  );
  const visibleGroups = byTags
    ? groupByTag(visible, tagNames, filters.tag)
    : [];

  function changeFilter(name, value) {
    setFilters({...filters, [name]: value});
  }

  function saveNotes(nextNotes) {
    let storageError = '';
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextNotes));
    } catch {
      storageError =
        'Браузер не сохранил изменения. Они доступны до обновления страницы.';
    }
    setSaved({notes: nextNotes, error: storageError});
  }

  function changeDraft(event) {
    const {name, value} = event.target;
    if (name === 'title') {
      titleRef.current.setCustomValidity('');
    }
    setDraft({...draft, [name]: value});
  }

  function clearDraft() {
    setEditingId(null);
    setDraft(emptyDraft);
    titleRef.current.setCustomValidity('');
  }

  function editNote(note) {
    setEditingId(note.id);
    setDraft({
      title: note.title,
      body: note.body,
      group: note.group,
      tags: note.tags.join(', '),
    });
    titleRef.current.setCustomValidity('');
    titleRef.current.focus();
  }

  function submitNote(event) {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) {
      titleRef.current.setCustomValidity('Введите заголовок заметки.');
      titleRef.current.reportValidity();
      return;
    }

    const previous = notes.find((note) => note.id === editingId);
    const group = draft.group.trim();
    const groupKey = normalize(group);
    const note = {
      id: previous?.id ?? crypto.randomUUID(),
      title,
      body: draft.body.trim(),
      group: groupKey ? (groupNames.get(groupKey)?.label ?? group) : '',
      tags: splitTags(draft.tags, tagNames),
      createdAt: previous?.createdAt ?? new Date().toISOString(),
    };
    const nextNotes = previous
      ? notes.map((item) => (item.id === note.id ? note : item))
      : [note, ...notes];

    saveNotes(nextNotes);
    if (!filterNotes([note], filters).length) {
      setFilters(emptyFilters);
    }
    clearDraft();
  }

  function askToDelete(note) {
    setPendingDelete(note);
    deleteDialogRef.current.returnValue = '';
    deleteDialogRef.current.showModal();
  }

  function confirmDelete(event) {
    if (event.currentTarget.returnValue === 'delete' && pendingDelete) {
      const nextNotes = notes.filter((note) => note.id !== pendingDelete.id);
      saveNotes(nextNotes);
      if (pendingDelete.id === editingId) {
        clearDraft();
      }
      setFilters({
        ...filters,
        group: getGroupNames(nextNotes).has(filters.group)
          ? filters.group
          : null,
        tag: getTagNames(nextNotes).has(filters.tag) ? filters.tag : '',
      });
      titleRef.current.focus();
    }
    setPendingDelete(null);
  }

  function renderCards(items) {
    return (
      <div className="notes-grid">
        {items.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            activeTag={filters.tag}
            onTag={(tag) => changeFilter('tag', filters.tag === tag ? '' : tag)}
            onEdit={editNote}
            onDelete={askToDelete}
          />
        ))}
      </div>
    );
  }

  return (
    <main className="layout" data-testid="app">
      <aside className="sidebar">
        <p className="brand">Заметки</p>
        <nav aria-label="Группы заметок">
          <p className="sidebar-label">Группы</p>
          <div className="group-list">
            <button
              className="group-button"
              type="button"
              aria-pressed={filters.group === null}
              onClick={() => changeFilter('group', null)}
            >
              <span className="group-name">Все заметки</span>
              <span className="group-count">{notes.length}</span>
            </button>
            {sortedGroups.map(([key, group]) => (
              <button
                className="group-button"
                type="button"
                key={key}
                aria-pressed={filters.group === key}
                onClick={() => changeFilter('group', key)}
              >
                <span className="group-name">{group.label}</span>
                <span className="group-count">{group.count}</span>
              </button>
            ))}
          </div>
        </nav>
      </aside>
      <section className="workspace" aria-labelledby="page-title">
        <header className="page-header">
          <h1 id="page-title">
            {groupNames.get(filters.group)?.label ?? 'Все заметки'}
          </h1>
        </header>

        {error && (
          <p className="storage-warning" role="status">
            {error}
          </p>
        )}

        <NoteForm
          draft={draft}
          editing={editingId !== null}
          groupOptions={sortedGroups
            .filter(([key]) => key)
            .map(([, group]) => group.label)}
          titleRef={titleRef}
          onChange={changeDraft}
          onSubmit={submitNote}
          onCancel={clearDraft}
        />

        <section className="filters" aria-label="Поиск и фильтры">
          <label className="search-field">
            <input
              type="search"
              data-testid="note-search"
              placeholder="Поиск по заметкам"
              aria-label="Поиск по заметкам"
              value={filters.query}
              onChange={(event) => changeFilter('query', event.target.value)}
            />
          </label>
          <label className="filter-field">
            Тег
            <select
              data-testid="note-tag-filter"
              value={filters.tag}
              onChange={(event) => changeFilter('tag', event.target.value)}
            >
              <option value="">Все теги</option>
              {[...tagNames]
                .sort(([, first], [, second]) => compareNames(first, second))
                .map(([key, tag]) => (
                  <option key={key} value={key}>
                    #{tag}
                  </option>
                ))}
            </select>
          </label>
          <label className="filter-field">
            Дата создания
            <input
              type="date"
              data-testid="note-date-filter"
              value={filters.date}
              onChange={(event) => changeFilter('date', event.target.value)}
            />
          </label>
          {hasFilters && (
            <button
              className="button text-button"
              type="button"
              onClick={() => setFilters(emptyFilters)}
            >
              Сбросить
            </button>
          )}
        </section>

        <div className="results-bar">
          <p className="note-count" aria-live="polite">
            {visible.length} {noteWords[pluralRules.select(visible.length)]}
          </p>
          <div
            className="view-switch"
            role="group"
            aria-label="Отображение заметок"
          >
            <button
              type="button"
              aria-pressed={!byTags}
              onClick={() => setByTags(false)}
            >
              Списком
            </button>
            <button
              type="button"
              aria-pressed={byTags}
              onClick={() => setByTags(true)}
            >
              По тегам
            </button>
          </div>
        </div>

        <div data-testid="note-list">
          {visible.length === 0 && (
            <p className="empty-state">
              {hasFilters ? 'Заметки не найдены' : 'Заметок пока нет'}
            </p>
          )}
          {!byTags && visible.length > 0 && renderCards(visible)}
          {visibleGroups.map(([key, items]) => (
            <section className="tag-section" key={key}>
              <h2 className="tag-heading">
                {key ? `#${tagNames.get(key)}` : 'Без тегов'}
              </h2>
              {renderCards(items)}
            </section>
          ))}
        </div>
      </section>

      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
        onClose={confirmDelete}
      >
        <form method="dialog" aria-labelledby="delete-title">
          <h2 id="delete-title">Удалить заметку?</h2>
          <p id="delete-description" className="delete-description">
            {pendingDelete && `«${pendingDelete.title}» будет удалена.`}
          </p>
          <div className="dialog-actions">
            <button type="submit" className="button secondary" value="cancel">
              Отмена
            </button>
            <button type="submit" className="button danger" value="delete">
              Удалить
            </button>
          </div>
        </form>
      </dialog>
    </main>
  );
}

createRoot(document.querySelector('#root')).render(<App />);
