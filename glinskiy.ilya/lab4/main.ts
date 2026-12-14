import {Car, CarList} from './model.js';

const STORAGE_ID = 'LAB4-CARS';

const getElement = <T extends Element>(select: string): T => {
  const element = document.querySelector<T>(select);
  if (!element) {
    throw new Error('Broken querySelector!!!');
  }

  return element;
};

const dialog = getElement<HTMLDialogElement>('dialog');
dialog.addEventListener('click', () => {
  dialog.close();
});

const dialogForm = dialog.querySelector<HTMLFormElement>('form');
dialogForm?.addEventListener('click', (e: Event) => {
  e.stopPropagation();
});

class Render {
  private carList: CarList;

  constructor() {
    const data = localStorage.getItem(STORAGE_ID);

    if (!data) {
      this.carList = new CarList([]);
    } else {
      try {
        const cars = [];
        const parsed = JSON.parse(data);

        for (const car of parsed) {
          cars.push(new Car(car.make, car.model, car.owners || []));
        }

        this.carList = new CarList(cars);
      } catch {
        this.carList = new CarList([]);
      }
    }

    this.render();
  }

  async delay() {
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  render() {
    const list = getElement<HTMLElement>('[data-testid="entity-list"]');
    list.replaceChildren();

    for (const car of this.carList.cars) {
      list.appendChild(this.createCard(car));
    }

    this.save();
  }

  private createCardOwner(id: string, owner: string): DocumentFragment {
    const cardOwnersTemplate = getElement<HTMLTemplateElement>(
      '[data-template="car-card-owners"]',
    );
    const newCardOwners = cardOwnersTemplate?.content.cloneNode(
      true,
    ) as DocumentFragment;

    const cardOwnerName = newCardOwners.querySelector('[data-owner]');
    const cardOwnerDelete = newCardOwners.querySelector<HTMLButtonElement>(
      'button[data-owner-delete]',
    );

    if (!cardOwnerName || !cardOwnerDelete) {
      throw new Error('Broken card owners template');
    }

    cardOwnerName.textContent = owner;

    cardOwnerDelete.addEventListener('click', () => {
      this.handleRemoveOwner(id, owner);
    });

    return newCardOwners;
  }

  private createCard(car: Car): DocumentFragment {
    const cardTemplate = getElement<HTMLTemplateElement>(
      'template[data-template="car-card"]',
    );
    const newCard = cardTemplate?.content.cloneNode(true) as DocumentFragment;

    const cardMake = newCard.querySelector('[data-make]');
    const cardModel = newCard.querySelector('[data-model]');
    const cardOwners = newCard.querySelector('[data-owners]');
    const cardDelete = newCard.querySelector<HTMLButtonElement>(
      'button[data-delete]',
    );
    const cardAddOwner = newCard.querySelector<HTMLButtonElement>(
      'button[data-add-owner]',
    );

    if (
      !cardMake ||
      !cardModel ||
      !cardOwners ||
      !cardDelete ||
      !cardAddOwner
    ) {
      throw new Error('Broken card template');
    }

    cardMake.textContent = car.make;
    cardModel.textContent = car.model;

    for (const owner of car.owners) {
      cardOwners.appendChild(this.createCardOwner(car.id, owner));
    }

    cardDelete.addEventListener('click', () => {
      this.handleDeleteCar(car.id);
    });

    cardAddOwner.addEventListener('click', () => {
      dialog.dataset.carId = car.id;
      dialog.showModal();
    });

    return newCard;
  }

  async handleAddCar(car: Car) {
    this.carList.add(car);
    await this.delay();

    this.render();
  }

  async handleDeleteCar(id: string) {
    this.carList.remove(id);
    await this.delay();

    this.render();
  }

  async handleRemoveOwner(id: string, owner: string) {
    this.carList.removeOwner(id, owner);
    await this.delay();

    this.render();
  }

  async handleAddOwner(id: string | undefined, owner: string) {
    if (!id) {
      alert('Что-то пошло не так! Неправильный id');
      return;
    }

    await this.delay();
    this.carList.addOwner(id, owner);
    this.render();
  }

  save() {
    const jsonCars = this.carList.cars.map((car) => car.toJSON());
    localStorage.setItem(STORAGE_ID, `[${jsonCars.join(',')}]`);
  }
}

const render = new Render();

dialogForm?.addEventListener('submit', (e: SubmitEvent) => {
  const formData = new FormData(e.currentTarget as HTMLFormElement);
  const owner = (formData.get('owner') as string).trim();

  render.handleAddOwner(dialog.dataset.carId, owner);
  (e.currentTarget as HTMLFormElement).reset();
});

const newCarForm = getElement<HTMLFormElement>('[data-testid="entity-form"]');
newCarForm?.addEventListener('submit', (e: SubmitEvent) => {
  e.preventDefault();
  const formData = new FormData(e.currentTarget as HTMLFormElement);

  const formOwners = (formData.get('owners') as string)
    .split(',')
    .map((owner) => owner.trim());
  const owners = formData.get('owners') ? formOwners : [];

  const newCar = new Car(
    (formData.get('make') as string).trim(),
    (formData.get('model') as string).trim(),
    owners,
  );
  render.handleAddCar(newCar);

  (e.currentTarget as HTMLFormElement).reset();
});
