import {Car} from './model.js';

const carsContainer = document.querySelector('.cars-grid');
const addCarForm = document.querySelector('.add-car-form');
const carCardTemplate = document.getElementById('car-card-template');
const ownerLiTemplate = document.getElementById('owner-li-template');

const localItemName = 'myCars';

let cars = [];
const initPromise = init();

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

async function init() {
  try {
    await new Promise((resolve) => setTimeout(resolve, 800));

    const savedData = JSON.parse(localStorage.getItem(localItemName)) || [];

    cars = savedData.map((data) => {
      return new Car(data.make, data.model, data.owners || []);
    });

    renderCars();
  } catch (error) {
    console.error('Init fault: ', error);
  }
}

function saveToLocalStorage() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        localStorage.setItem(localItemName, JSON.stringify(cars));
        resolve();
      } catch (error) {
        reject(error);
      }
    }, 400);
  });
}

function renderCars() {
  carsContainer.innerHTML = '';

  cars.forEach((car) => {
    const card = renderCarCard(car);
    carsContainer.appendChild(card);
  });
}

function renderCarCard(car) {
  const clone = carCardTemplate.content.cloneNode(true);

  const card = clone.querySelector('.car-card');
  card.dataset.id = car.id;

  clone.querySelector('.car-make').textContent = car.make;
  clone.querySelector('.car-model').textContent = car.model;
  clone.querySelector('h3').textContent += `: ${car.ownerCount}`;

  const ownersList = clone.querySelector('.owners-list');
  car.owners.forEach((owner) => {
    const li = addOwnerInList(owner);
    ownersList.appendChild(li);
  });

  return clone;
}

function addOwnerInList(owner) {
  const clone = ownerLiTemplate.content.cloneNode(true);
  clone.querySelector('.owner-name').textContent = owner;

  return clone;
}

async function addCar(event) {
  event.preventDefault();

  const submitBtn = event.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    await initPromise;

    const make = document.getElementById('car-make-input').value.trim();
    const model = document.getElementById('car-model-input').value.trim();
    if (!make || !model) {
      return;
    }

    const newCar = new Car(make, model, []);
    cars.push(newCar);

    await saveToLocalStorage();

    renderCars();
    addCarForm.reset();
  } catch (error) {
    console.error('Add car fault: ', error);
    cars.pop();
  } finally {
    submitBtn.disabled = false;
  }
}

async function deleteCar(event) {
  event.preventDefault();

  const deleteBtn = event.target;
  deleteBtn.disabled = true;

  try {
    await initPromise;

    const card = event.target.closest('.car-card');
    const carId = card.dataset.id;
    cars = cars.filter((car) => car.id !== carId);

    await saveToLocalStorage();
    renderCars();
  } catch (error) {
    console.error('Delete car fault: ', error);
  } finally {
    deleteBtn.disabled = false;
  }
}

async function addOwner(event) {
  event.preventDefault();

  const submitBtn = event.target.querySelector('button[type="submit"]');

  submitBtn.disabled = true;

  if (ownerName) {
    const car = cars.find((c) => c.id === carId);
    car.addOwner(ownerName);

    try {
      await initPromise;

      const card = event.target.closest('.car-card');
      const carId = card.dataset.id;
      const ownerName = card.querySelector('.owner-name-input').value.trim();
      if (!ownerName) {
        return;
      }
      const car = cars.find((c) => c.id === carId);
      car.addOwner(ownerName);

      await saveToLocalStorage();
      renderCars();
    } catch (error) {
      console.error('Add owner fault: ', error);
    } finally {
      submitBtn.disabled = false;
    }
  }
}

async function deleteOwner(event) {
  event.preventDefault();

  const deleteBtn = event.target;
  deleteBtn.disabled = true;

  try {
    await initPromise;

    const card = event.target.closest('.car-card');
    const carId = card.dataset.id;
    const li = event.target.closest('li');
    const ownerName = li.querySelector('.owner-name').textContent;

    const car = cars.find((c) => c.id === carId);
    car.removeOwner(ownerName);

    await saveToLocalStorage();
    renderCars();
  } catch (error) {
    console.error('Delete owner fault: ', error);
  } finally {
    deleteBtn.disabled = false;
  }
}
