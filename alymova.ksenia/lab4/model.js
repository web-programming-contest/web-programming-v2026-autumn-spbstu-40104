export class Car {
  #id;
  #make;
  #model;
  #owners;

  constructor(make, model) {
    this.#id = Date.now().toString();
    this.#make = make;
    this.#model = model;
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
    this.#owners = this.#owners.filter((ow) => ow != owner);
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

export function sortCarsByMake(cars) {
  cars.sortCarsByMake((car1, car2) => car1.make.localCompare(car2.make));
}

export function getUniqueOwners(car) {
  return [...new Set(car.owners)];
}

export function partCarsByOwnersCount(cars) {
  part = new Map();
  for (let car in cars) {
    if (!part.has(car.ownerCount)) {
      part[car.ownerCount] = [];
    }
    part[car.ownerCount].push(car);
  }
  return part;
}

export function getCarsWithOwner(cars, owner) {
  res = [];
  for (let car in cars) {
    if (car.hasOwner(owner)) {
      res.push(car);
    }
  }
  return res;
}

export function getModelWithMake(cars, make) {
  res = new Set();
  for (let car in cars) {
    if (car.make === make) {
      res.push(car.model);
    }
  }
  return [...res];
}
