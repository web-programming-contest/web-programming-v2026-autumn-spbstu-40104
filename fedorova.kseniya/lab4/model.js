export class Car {
  constructor(make, model, owners = []) {
    this.make = make;
    this.model = model;
    this.owners = [...owners];
  }

  addOwner(name) {
    this.owners.push(name);
  }

  removeOwner(name) {
    const index = this.owners.indexOf(name);
    if (index === -1) {
      return false;
    }
    this.owners.splice(index, 1);
    return true;
  }

  get ownerCount() {
    return this.owners.length;
  }
}

export function groupCarsByMake(cars) {
  const groups = {};
  for (const car of cars) {
    if (!groups[car.make]) {
      groups[car.make] = [];
    }
    groups[car.make].push(car);
  }
  return groups;
}

export function getUniqueOwners(cars) {
  return [...new Set(cars.flatMap((car) => car.owners))];
}

export function groupCarsByOwnerCount(cars) {
  const groups = {};
  for (const car of cars) {
    if (!groups[car.ownerCount]) {
      groups[car.ownerCount] = [];
    }
    groups[car.ownerCount].push(car);
  }
  return groups;
}

export function findCarsByOwner(cars, name) {
  return cars.filter((car) => car.owners.includes(name));
}

export function findModelsByMake(cars, make) {
  return cars.filter((car) => car.make === make).map((car) => car.model);
}
