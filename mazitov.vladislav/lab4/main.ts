import {
  Event,
  findEventsByCity,
  findEventsByOrganizer,
  getUniqueOrganizers,
  groupEventsByLocation,
  groupEventsByOrganizerCount,
} from './model.js';

const storageKey = 'mazitov.vladislav.lab4.events';

const samples = [
  new Event(
    1,
    'Открытая лекция',
    ['Анна Смирнова', 'Илья Волков'],
    'Санкт-Петербург, Политех',
  ),
  new Event(
    2,
    'Встреча веб-разработчиков',
    ['Илья Волков'],
    'Санкт-Петербург, Политех',
  ),
  new Event(3, 'Мастер-класс по дизайну', ['Мария Ким'], 'Москва, Технопарк'),
];

const eventForm = document.querySelector<HTMLFormElement>(
  '[data-testid="entity-form"]',
)!;
const eventList = document.querySelector<HTMLElement>(
  '[data-testid="entity-list"]',
)!;
const cardTemplate =
  document.querySelector<HTMLTemplateElement>('.card-template')!;
const organizerTemplate = document.querySelector<HTMLTemplateElement>(
  '.organizer-template',
)!;
const cityInput = document.querySelector<HTMLInputElement>('[name="city"]')!;
const organizerFilter = document.querySelector<HTMLSelectElement>(
  '[name="organizer-filter"]',
)!;
const grouping =
  document.querySelector<HTMLSelectElement>('[name="grouping"]')!;
const status = document.querySelector<HTMLElement>('.status')!;

function loadEvents(): Event[] {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === null) {
      return samples;
    }

    const entries: Array<
      Pick<Event, 'id' | 'title' | 'organizers' | 'location'>
    > = JSON.parse(saved);
    return entries.map(
      ({id, title, organizers, location}) =>
        new Event(id, title, organizers, location),
    );
  } catch {
    status.textContent = 'Не удалось восстановить сохранённые события.';
    return samples;
  }
}

let events = loadEvents();
let saving = false;

async function updateEvents(
  nextEvents: Event[],
  message: string,
): Promise<boolean> {
  if (saving) {
    return false;
  }

  saving = true;
  status.textContent = 'Сохранение…';

  try {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 180);
    });

    localStorage.setItem(storageKey, JSON.stringify(nextEvents));
    events = nextEvents;
    render();
    status.textContent = message;
    return true;
  } catch {
    status.textContent = 'Не удалось сохранить изменения.';
    return false;
  } finally {
    saving = false;
  }
}

function updateOrganizers(
  event: Event,
  change: (copy: Event) => void,
  message: string,
): void {
  const copy = new Event(
    event.id,
    event.title,
    event.organizers,
    event.location,
  );
  change(copy);
  const nextEvents = events.map((item) => (item.id === event.id ? copy : item));
  void updateEvents(nextEvents, message);
}

function renderCard(event: Event, titleLevel: 'h3' | 'h4'): HTMLElement {
  const card = cardTemplate.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const title = document.createElement(titleLevel);
  title.textContent = event.title;
  card.querySelector('.event-title')!.replaceWith(title);
  card.querySelector('.event-id')!.textContent = `ID ${event.id}`;
  card.querySelector('.location')!.textContent = event.location;
  card.querySelector('.organizer-count')!.textContent =
    `Организаторы: ${event.organizerCount}`;

  const names = card.querySelector('.organizers')!;
  for (const name of event.organizers) {
    const item = organizerTemplate.content.cloneNode(true) as DocumentFragment;
    item.querySelector('span')!.textContent = name;
    const remove = item.querySelector('button')!;
    remove.setAttribute('aria-label', `Удалить организатора: ${name}`);
    remove.addEventListener('click', () => {
      updateOrganizers(
        event,
        (copy) => copy.removeOrganizer(name),
        'Организатор удалён.',
      );
    });

    names.append(item);
  }

  const organizerForm = card.querySelector<HTMLFormElement>('.organizer-form')!;
  organizerForm.addEventListener('submit', (submission) => {
    submission.preventDefault();
    const name = String(new FormData(organizerForm).get('organizer')).trim();
    if (!name) {
      status.textContent = 'Введите имя организатора.';
      return;
    }
    if (event.organizers.includes(name)) {
      status.textContent = 'Этот организатор уже добавлен.';
      return;
    }

    updateOrganizers(
      event,
      (copy) => copy.addOrganizer(name),
      'Организатор добавлен.',
    );
  });

  card
    .querySelector('[data-testid="delete-entity"]')!
    .addEventListener('click', () => {
      void updateEvents(
        events.filter((item) => item.id !== event.id),
        'Событие удалено.',
      );
    });

  return card;
}

function render() {
  const selectedOrganizer = organizerFilter.value;
  const organizers = getUniqueOrganizers(events);
  organizerFilter.replaceChildren(
    new Option('Все организаторы', ''),
    ...organizers.map((name) => new Option(name, name)),
  );
  organizerFilter.value = organizers.includes(selectedOrganizer)
    ? selectedOrganizer
    : '';

  const city = cityInput.value.trim();
  let visibleEvents = city ? findEventsByCity(events, city) : events;
  if (organizerFilter.value) {
    visibleEvents = findEventsByOrganizer(visibleEvents, organizerFilter.value);
  }

  eventList.replaceChildren();
  if (visibleEvents.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'panel';
    empty.textContent = events.length
      ? 'События по заданным фильтрам не найдены.'
      : 'В списке пока нет событий.';
    eventList.append(empty);
    return;
  }

  const groupBy = grouping.value;
  if (groupBy !== 'location' && groupBy !== 'count') {
    eventList.append(...visibleEvents.map((event) => renderCard(event, 'h3')));
    return;
  }

  const groups =
    groupBy === 'location'
      ? groupEventsByLocation(visibleEvents)
      : groupEventsByOrganizerCount(visibleEvents);

  for (const [key, members] of groups) {
    const group = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent =
      typeof key === 'number' ? `Организаторов: ${key}` : key;
    group.append(heading, ...members.map((event) => renderCard(event, 'h4')));
    eventList.append(group);
  }
}

eventForm.addEventListener('submit', async (submission) => {
  submission.preventDefault();
  const data = new FormData(eventForm);
  const id = Number(data.get('id'));
  const title = String(data.get('title')).trim();
  const location = String(data.get('location')).trim();
  if (!title || !location) {
    status.textContent = 'Введите название и место проведения.';
    return;
  }
  if (events.some((event) => event.id === id)) {
    status.textContent = 'Событие с таким ID уже существует.';
    return;
  }

  const added = await updateEvents(
    [...events, new Event(id, title, [], location)],
    'Событие добавлено.',
  );
  if (added) {
    eventForm.reset();
  }
});

cityInput.addEventListener('input', render);
organizerFilter.addEventListener('change', render);
grouping.addEventListener('change', render);

render();
