export class Car {
  #id;
  #make;
  #model;
  #owners;

  constructor(make, model, owners = [], id = Date.now().toString()) {
    this.#id = id;
    this.#make = make;
    this.#model = model;
    this.#owners = [...new Set(owners)];
  }

  addOwner(owner) {
    if (this.hasOwner(owner)) {
      throw new Error('Car already has such owner');
    }
    this.#owners.push(owner);
  }

  removeOwner(owner) {
    if (!this.hasOwner(owner)) {
      throw new Error('Car has no such owner');
    }
    this.#owners = this.#owners.filter((ow) => ow !== owner);
  }

  hasOwner(owner) {
    return this.#owners.some((ow) => ow === owner);
  }

  get id() {
    return this.#id;
  }

  get make() {
    return this.#make;
  }

  get model() {
    return this.#model;
  }

  get owners() {
    return this.#owners;
  }

  get ownerCount() {
    return this.#owners.length;
  }

  toJSON() {
    return {
      id: this.#id,
      make: this.#make,
      model: this.#model,
      owners: this.#owners,
    };
  }
}

export function groupCarsByMake(cars) {
  const part = new Map();
  for (const car of cars) {
    if (!part.has(car.make)) {
      part.set(car.make, []);
    }
    part.get(car.make).push(car);
  }
  return part;
}

export function getUniqueOwners(cars) {
  const allOwners = cars.flatMap((car) => car.owners);
  return [...new Set(allOwners)];
}

export function groupCarsByOwnerCount(cars) {
  const part = new Map();
  for (const car of cars) {
    if (!part.has(car.ownerCount)) {
      part.set(car.ownerCount, []);
    }
    part.get(car.ownerCount).push(car);
  }
  return part;
}

export function findCarsByOwner(cars, owner) {
  const filteredCars = cars.filter((car) => car.hasOwner(owner));
  const models = filteredCars.map((car) => car.model);
  return [...new Set(models)];
}

export function findModelsByMake(cars, make) {
  const filteredCars = cars.filter((car) => car.make === make);
  const models = filteredCars.map((car) => car.model);
  return [...new Set(models)];
}
