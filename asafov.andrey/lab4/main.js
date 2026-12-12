import {
  ClothingItem,
  groupItemsBySize,
  getUniqueColors,
  findItemsByColor,
  groupItemsByColorCount,
  findItemsAboveColorCount,
} from './model.js';

const STORAGE_KEY = 'asafov-andrey-lab4';

const list = document.querySelector('[data-testid="entity-list"]');
const form = document.querySelector('[data-testid="entity-form"]');
const status = document.querySelector('.status');
const queryForm = document.querySelector('.query-form');
const queryResult = document.querySelector('.query-result');

let items = [];
let busy = false;

try {
  const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  if (Array.isArray(raw)) {
    items = raw.map(
      (entry) =>
        new ClothingItem(entry.id, entry.name, entry.size, entry.colors ?? []),
    );
  }
} catch {
  status.textContent = 'Не удалось прочитать данные из localStorage.';
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) {
    node.textContent = text;
  }
  if (className) {
    node.className = className;
  }
  return node;
}

function renderQuery() {
  const data = new FormData(queryForm);
  const query = String(data.get('query'));
  const color = String(data.get('color') ?? '').trim();
  const count = Number(data.get('count') ?? 0);

  queryResult.replaceChildren();

  function renderItems(collection, titleText) {
    queryResult.append(el('h3', titleText));
    if (collection.length === 0) {
      queryResult.append(el('p', 'Ничего не найдено.'));
      return;
    }
    const ul = el('ul');
    for (const item of collection) {
      ul.append(
        el(
          'li',
          `${item.name} (ID: ${item.id}, размер: ${item.size}, цветов: ${item.colorsCount})`,
        ),
      );
    }
    queryResult.append(ul);
  }

  if (query === 'size' || query === 'count') {
    const groups =
      query === 'size'
        ? groupItemsBySize(items)
        : groupItemsByColorCount(items);
    if (groups.size === 0) {
      queryResult.append(el('p', 'Список пуст.'));
      return;
    }
    for (const [key, group] of groups) {
      renderItems(
        group,
        query === 'size' ? `Размер ${key}` : `Количество цветов: ${key}`,
      );
    }
  } else if (query === 'colors') {
    const colors = getUniqueColors(items);
    queryResult.append(el('h3', 'Уникальные цвета'));
    queryResult.append(el('p', colors.join(', ') || 'Нет цветов.'));
  } else if (query === 'color') {
    renderItems(findItemsByColor(items, color), `Цвет: ${color}`);
  } else {
    renderItems(
      findItemsAboveColorCount(items, count),
      `Цветов больше ${count}`,
    );
  }
}

function render() {
  list.replaceChildren();

  for (const item of items) {
    const card = el('article', undefined, 'card');
    card.dataset.testid = 'entity-card';

    card.append(
      el('h3', item.name),
      el('p', `ID: ${item.id}`),
      el('p', `Размер: ${item.size}`),
      el('p', `Количество цветов: ${item.colorsCount}`),
    );

    const colorsList = el('ul', undefined, 'colors');
    for (const color of item.colors) {
      const row = el('li');
      const removeColorBtn = el('button', 'Удалить цвет');
      removeColorBtn.type = 'button';
      removeColorBtn.addEventListener('click', () => {
        runAction(() => item.removeColor(color));
      });
      row.append(el('span', color), removeColorBtn);
      colorsList.append(row);
    }

    const colorForm = el('form', undefined, 'color-form');
    const colorInput = el('input');
    colorInput.type = 'text';
    colorInput.name = 'color';
    colorInput.placeholder = 'Новый цвет';
    colorInput.required = true;

    const addColorBtn = el('button', 'Добавить цвет');
    addColorBtn.type = 'submit';

    colorForm.append(colorInput, addColorBtn);
    colorForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = colorInput.value.trim();
      if (!value) {
        return;
      }
      runAction(() => {
        item.addColor(value);
        colorInput.value = '';
      });
    });

    const deleteBtn = el('button', 'Удалить товар');
    deleteBtn.type = 'button';
    deleteBtn.dataset.testid = 'delete-entity';
    deleteBtn.addEventListener('click', () => {
      runAction(() => {
        items = items.filter((entry) => entry.id !== item.id);
      });
    });

    card.append(colorsList, colorForm, deleteBtn);
    list.append(card);
  }

  renderQuery();
}

async function runAction(action) {
  if (busy) {
    return;
  }
  busy = true;
  status.textContent = 'Выполнение...';
  try {
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    action();
    render();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    status.textContent = 'Сохранено.';
  } finally {
    busy = false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const id = Number(data.get('id'));
  const name = String(data.get('name') ?? '').trim();
  const size = String(data.get('size') ?? '');
  if (!name || Number.isNaN(id)) {
    return;
  }
  runAction(() => {
    items.push(new ClothingItem(id, name, size));
    form.reset();
  });
});

queryForm.addEventListener('submit', (event) => {
  event.preventDefault();
  renderQuery();
});

render();
