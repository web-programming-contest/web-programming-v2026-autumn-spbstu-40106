export class Event {
  id: number;
  title: string;
  organizers: string[];
  location: string;

  constructor(
    id: number,
    title: string,
    organizers: readonly string[],
    location: string,
  ) {
    this.id = id;
    this.title = title;
    this.organizers = [...organizers];
    this.location = location;
  }

  addOrganizer(name: string): void {
    this.organizers.push(name);
  }

  removeOrganizer(name: string): void {
    this.organizers = this.organizers.filter((organizer) => organizer !== name);
  }

  get organizerCount(): number {
    return this.organizers.length;
  }
}

function groupEvents<Key>(
  events: readonly Event[],
  getKey: (event: Event) => Key,
): Map<Key, Event[]> {
  const groups = new Map<Key, Event[]>();

  for (const event of events) {
    const key = getKey(event);
    const group = groups.get(key) ?? [];
    group.push(event);
    groups.set(key, group);
  }

  return groups;
}

export function groupEventsByLocation(events: readonly Event[]) {
  return groupEvents(events, (event) => event.location);
}

export function getUniqueOrganizers(events: readonly Event[]): string[] {
  return [...new Set(events.flatMap((event) => event.organizers))];
}

export function findEventsByOrganizer(
  events: readonly Event[],
  name: string,
): Event[] {
  return events.filter((event) => event.organizers.includes(name));
}

export function groupEventsByOrganizerCount(events: readonly Event[]) {
  return groupEvents(events, (event) => event.organizerCount);
}

export function findEventsByCity(
  events: readonly Event[],
  city: string,
): Event[] {
  const normalizedCity = city.trim().toLowerCase();
  return events.filter((event) => {
    const eventCity = event.location.split(',')[0];
    return eventCity.trim().toLowerCase() === normalizedCity;
  });
}
