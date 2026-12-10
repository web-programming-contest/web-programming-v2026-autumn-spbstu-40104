import {
  Car,
  findCarsByOwner,
  findModelsByMake,
  getUniqueOwners,
  groupCarsByMake,
  groupCarsByOwnerCount,
} from './model.js';

const STORAGE_KEY = 'lab4-cars';
const DELAY_MS = 300;

const listElement = document.querySelector('[data-testid="entity-list"]');
const formElement = document.querySelector('[data-testid="entity-form"]');
const statusElement = document.getElementById('status');
const analyticsElement = document.getElementById('analytics');
const ownerQueryElement = document.getElementById('owner-query');
const makeQueryElement = document.getElementById('make-query');

let entries = [];
let nextId = 1;

function save() {
  const plain = entries.map(({id, car}) => ({
    id,
    make: car.make,
    model: car.model,
    owners: car.owners,
  }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plain));
}

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(parsed)) {
      return;
    }
    entries = parsed.map((item) => ({
      id: item.id,
      car: new Car(item.make, item.model, item.owners),
    }));
    nextId = Math.max(0, ...entries.map((entry) => entry.id)) + 1;
  } catch {
    entries = [];
  }
}

function runAsync(action) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(action());
      } catch (error) {
        reject(error);
      }
    }, DELAY_MS);
  });
}

function findEntry(id) {
  const entry = entries.find((item) => item.id === id);
  if (!entry) {
    throw new Error('Автомобиль не найден');
  }
  return entry;
}

const operations = {
  addCar: (make, model) =>
    runAsync(() => {
      const exists = entries.some(
        ({car}) =>
          car.make.toLowerCase() === make.toLowerCase() &&
          car.model.toLowerCase() === model.toLowerCase(),
      );
      if (exists) {
        throw new Error(`Автомобиль «${make} ${model}» уже есть в списке`);
      }
      entries.push({id: nextId, car: new Car(make, model)});
      nextId += 1;
      save();
    }),
  removeCar: (id) =>
    runAsync(() => {
      findEntry(id);
      entries = entries.filter((item) => item.id !== id);
      save();
    }),
  addOwner: (id, name) =>
    runAsync(() => {
      const {car} = findEntry(id);
      if (car.owners.includes(name)) {
        throw new Error(`Владелец «${name}» уже есть у автомобиля`);
      }
      car.addOwner(name);
      save();
    }),
  removeOwner: (id, name) =>
    runAsync(() => {
      const {car} = findEntry(id);
      if (!car.removeOwner(name)) {
        throw new Error(`Владелец «${name}» не найден`);
      }
      save();
    }),
};

let statusTimer;

function setStatus(text, isError = false, autoHide = true) {
  clearTimeout(statusTimer);
  statusElement.textContent = text;
  statusElement.classList.toggle('status-error', isError);
  statusElement.classList.add('is-visible');
  if (autoHide) {
    statusTimer = setTimeout(() => {
      statusElement.classList.remove('is-visible');
    }, 3000);
  }
}

async function perform(operation, successText) {
  setStatus('Выполняется…', false, false);
  try {
    await operation();
    setStatus(successText);
  } catch (error) {
    setStatus(error.message, true);
  }
  render();
}

function createElement(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  Object.assign(element, props);
  element.append(...children);
  return element;
}

function createCard({id, car}) {
  const owners = createElement('ul', {className: 'owner-list'});
  if (car.ownerCount === 0) {
    owners.append(createElement('li', {textContent: 'Владельцев нет'}));
  }
  for (const owner of car.owners) {
    owners.append(createElement('li', {textContent: owner}));
  }

  const input = createElement('input', {
    type: 'text',
    name: 'owner',
    placeholder: 'Имя владельца',
    required: true,
  });
  input.setAttribute('aria-label', `Имя владельца: ${car.make} ${car.model}`);

  const removeButton = createElement('button', {
    type: 'button',
    className: 'button button-secondary',
    textContent: 'Удалить владельца',
  });
  const ownerForm = createElement(
    'form',
    {className: 'owner-form'},
    input,
    createElement('button', {
      type: 'submit',
      className: 'button',
      textContent: 'Добавить владельца',
    }),
    removeButton,
  );

  ownerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = input.value.trim();
    if (name) {
      perform(() => operations.addOwner(id, name), 'Владелец добавлен');
    }
  });
  removeButton.addEventListener('click', () => {
    const name = input.value.trim();
    if (name) {
      perform(() => operations.removeOwner(id, name), 'Владелец удалён');
    } else {
      setStatus('Введите имя владельца для удаления', true);
    }
  });

  const deleteButton = createElement('button', {
    type: 'button',
    className: 'button button-danger',
    textContent: 'Удалить автомобиль',
  });
  deleteButton.dataset.testid = 'delete-entity';
  deleteButton.addEventListener('click', () =>
    perform(() => operations.removeCar(id), 'Автомобиль удалён'),
  );

  const card = createElement(
    'article',
    {className: 'car-card'},
    createElement('h3', {textContent: `${car.make} ${car.model}`}),
    createElement('p', {textContent: `Владельцев: ${car.ownerCount}`}),
    owners,
    ownerForm,
    deleteButton,
  );
  card.dataset.testid = 'entity-card';
  return card;
}

function formatGroups(groups) {
  return Object.entries(groups).map(
    ([key, cars]) =>
      `${key}: ${cars.map((car) => `${car.make} ${car.model}`).join(', ')}`,
  );
}

function renderLines(title, lines) {
  const list = createElement('ul');
  const items = lines.length > 0 ? lines : ['—'];
  for (const line of items) {
    list.append(createElement('li', {textContent: line}));
  }
  return createElement(
    'div',
    {className: 'analytics-block'},
    createElement('h3', {textContent: title}),
    list,
  );
}

function renderAnalytics() {
  const cars = entries.map((entry) => entry.car);
  const owner = ownerQueryElement.value.trim();
  const make = makeQueryElement.value.trim();
  analyticsElement.replaceChildren(
    renderLines('По марке', formatGroups(groupCarsByMake(cars))),
    renderLines(
      'По числу владельцев',
      formatGroups(groupCarsByOwnerCount(cars)),
    ),
    renderLines('Уникальные владельцы', getUniqueOwners(cars)),
    renderLines(
      'Автомобили владельца',
      owner
        ? findCarsByOwner(cars, owner).map((car) => `${car.make} ${car.model}`)
        : [],
    ),
    renderLines('Модели марки', make ? findModelsByMake(cars, make) : []),
  );
}

function render() {
  listElement.replaceChildren(...entries.map(createCard));
  renderAnalytics();
}

formElement.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(formElement);
  const make = String(data.get('make')).trim();
  const model = String(data.get('model')).trim();
  if (make && model) {
    formElement.reset();
    perform(() => operations.addCar(make, model), 'Автомобиль добавлен');
  }
});

ownerQueryElement.addEventListener('input', renderAnalytics);
makeQueryElement.addEventListener('input', renderAnalytics);

load();
render();
