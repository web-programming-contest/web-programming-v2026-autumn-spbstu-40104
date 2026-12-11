export class Car {
  #id;
  #make;
  #model;
  #owners;

  constructor(make, model) {
    this.#id = Date.now().toString();
    this.#make = make;
    this.#model = model.replace('Model', ' ').trim();
    this.#owners = [];
  }

  addOwner(owner) {
    if (this.hasOwner(owner)) {
      throw new {name: 'CarError', message: 'Car already has such owner'}();
    }
    this.#owners.push(owner);
  }

  removeOwner(owner) {
    if (!this.hasOwner(owner)) {
      throw new {name: 'CarError', message: 'Car has no such owner'}();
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
      make: this.#make,
      model: this.#model,
      owners: this.#owners,
    };
  }
}

export function groupCarsByMake(cars) {
  const part = new Map();
  for (const car in cars) {
    if (!part.has(car.make)) {
      part[car.make] = [];
    }
    part[car.make].push(car);
  }
  return part;
}

export function getUniqueOwners(car) {
  return [...new Set(car.owners)];
}

export function groupCarsByOwnerCount(cars) {
  const part = new Map();
  for (const car in cars) {
    if (!part.has(car.ownerCount)) {
      part[car.ownerCount] = [];
    }
    part[car.ownerCount].push(car);
  }
  return part;
}

export function findCarsByOwner(cars, owner) {
  const res = [];
  for (const car in cars) {
    if (car.hasOwner(owner)) {
      res.push(car);
    }
  }
  return res;
}

export function findModelsByMake(cars, make) {
  const res = new Set();
  for (const car in cars) {
    if (car.make === make) {
      res.push(car.model);
    }
  }
  return [...res];
}
