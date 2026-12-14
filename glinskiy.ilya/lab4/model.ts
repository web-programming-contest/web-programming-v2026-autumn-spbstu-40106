class Car {
  id: string;
  make: string;
  model: string;
  #owners: string[];

  constructor(make: string, model: string, owners: string[]) {
    this.make = make;
    this.model = model;
    this.#owners = [...owners];
    this.id = make + model + Math.random().toString();
  }

  addOwner(newOwner: string): void {
    this.#owners.push(newOwner);
  }

  removeOwner(owner: string): void {
    this.#owners = this.#owners.filter((curOwner) => curOwner !== owner);
  }

  get owners(): string[] {
    return [...this.#owners];
  }

  get ownerCount(): number {
    return this.#owners.length;
  }

  toJSON(): string {
    const formatted = {
      id: this.id,
      make: this.make,
      model: this.model,
      owners: this.#owners,
    };
    return JSON.stringify(formatted);
  }
}

class CarList {
  #cars: Car[];

  constructor(cars: Car[]) {
    this.#cars = [...cars];
  }

  add(car: Car): void {
    this.#cars.push(car);
  }

  remove(id: string) {
    this.#cars = this.#cars.filter((car) => car.id !== id);
  }

  addOwner(id: string, owner: string) {
    this.#cars.find((car) => car.id === id)?.addOwner(owner);
  }

  removeOwner(id: string, owner: string) {
    this.#cars.find((car) => car.id === id)?.removeOwner(owner);
  }

  get cars(): Car[] {
    return [...this.#cars];
  }
}

export function groupCarsByMake(cars: Car[]): Record<string, Car[]> {
  return cars.reduce(
    (tally, cur) => {
      if (!tally[cur.make]) {
        tally[cur.make] = [cur];
      } else {
        tally[cur.make].push(cur);
      }

      return tally;
    },
    {} as Record<string, Car[]>,
  );
}

export function getUniqueOwners(cars: Car[]): string[] {
  const allOwners = cars.map((car) => car.owners).flat();
  return [...new Set(allOwners)];
}

export function groupCarsByOwnerCount(cars: Car[]): Record<string, Car[]> {
  return cars.reduce(
    (tally, cur) => {
      if (!tally[cur.ownerCount]) {
        tally[cur.ownerCount] = [cur];
      } else {
        tally[cur.ownerCount].push(cur);
      }

      return tally;
    },
    {} as Record<string, Car[]>,
  );
}

export function findCarsByOwner(cars: Car[], owner: string): Car | undefined {
  return cars.find((car) => car.owners.includes(owner));
}

export function findModelsByMake(cars: Car[], make: string): string[] {
  return cars.filter((car) => car.make === make).map((car) => car.model);
}

export {Car, CarList};
