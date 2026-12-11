import {Car} from './model.js';

const carsContainer = document.querySelector('.cars-grid');
const addCarForm = document.querySelector('.add-car-form');
const carCardTemplate = document.getElementById('car-card-template');
const ownerLiTemplate = document.getElementById('owner-li-template');

const localItemName = 'myCars';

let cars = JSON.parse(localStorage.getItem(localItemName)) || [];

addCarForm.addEventListener('submit', (event) => addCar(event));

carsContainer.addEventListener('click', (event) => {
  if (event.target.classList.contains('delete-car-btn')) {
    deleteCar(event);
  }
  if (event.target.classList.contains('delete-owner-btn')) {
    deleteOwner(event);
  }
});

carsContainer.addEventListener('submit', (event) => {
  if (event.target.classList.contains('add-owner-form')) {
    addOwner(event);
  }
});

function saveToLocalStorage() {
  localStorage.setItem(localItemName, JSON.stringify(cars));
}

function renderCars() {
  carsContainer.innerHTML = '';

  cars.forEach((car) => {
    let card = renderCarCard(car);
    carsContainer.appendChild(card);
  });
}

function renderCarCard(car) {
  const clone = carCardTemplate.content.cloneNode(true);

  const card = clone.querySelector('.car-card');
  card.dataset.id = car.id;

  clone.querySelector('.car-make').textContent = car.make;
  clone.querySelector('.car-model').textContent = car.model;
  clone.querySelector('h3').textContent += car.ownerCount;

  const ownersList = clone.querySelector('.owners-list');
  car.owners.forEach((owner) => {
    let li = addOwnerInList(owner);
    ownersList.appendChild(li);
  });

  return clone;
}

function addOwnerInList(owner) {
  const clone = ownerLiTemplate.content.cloneNode(true);
  clone.querySelector('.owner-name').textContent = owner;

  return clone;
}

function addCar(event) {
  event.preventDefault();

  const make = document.getElementById('car-make-input').value.trim();
  const model = document.getElementById('car-model-input').value.trim();

  if (make && model) {
    const newCar = new Car(make, model);
    cars.push(newCar);

    saveToLocalStorage();
    renderCars();
    addCarForm.reset();
  }
}

function deleteCar(event) {
  event.preventDefault();

  const card = event.target.closest('.car-card');
  const carId = card.dataset.id;
  console.log(carId);

  cars = cars.filter((car) => car.id !== carId);

  saveToLocalStorage();
  renderCars();
}

function addOwner(event) {
  event.preventDefault();

  const card = event.target.closest('.car-card');
  const carId = card.dataset.id;
  const ownerName = card.querySelector('.owner-name-input').value.trim();

  if (ownerName) {
    const car = cars.find((c) => c.id === carId);
    console.log(carId);
    car.addOwner(ownerName);
  }

  saveToLocalStorage();
  renderCars();
}

function deleteOwner(event) {
  event.preventDefault();

  const card = event.target.closest('.car-card');
  const carId = card.dataset.id;
  const li = event.target.closest('li');
  const ownerName = li.querySelector('.owner-name').textContent;

  const car = cars.find((c) => c.id === carId);
  car.removeOwner(ownerName);

  saveToLocalStorage();
  renderCars();
}

renderCars();
