import {Recipe} from './model.js';

const STORAGE_KEY = 'lab4-recipes';
const DELAY = 300;

function delay(fn) {
  return new Promise((resolve) => {
    setTimeout(() => {
      fn();
      resolve();
    }, DELAY);
  });
}

function save(recipes) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(
      recipes.map((r) => ({
        id: r.id,
        title: r.title,
        ingredients: r.ingredients,
        steps: r.steps,
      })),
    ),
  );
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) {
      return [];
    }
    return data.map((item) => {
      const r = new Recipe(item.title, item.ingredients, item.steps);
      if (item.id) {
        r.id = item.id;
      }
      return r;
    });
  } catch {
    return [];
  }
}

function parseList(text) {
  return String(text || '')
    .split(/\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const recipes = load();
const form = document.querySelector('form[data-testid="entity-form"]');
const list = document.querySelector('[data-testid="entity-list"]');

function render() {
  list.innerHTML = '';

  recipes.forEach((recipe) => {
    const card = document.createElement('article');
    card.setAttribute('data-testid', 'entity-card');

    const title = document.createElement('h3');
    title.textContent = recipe.title;

    const meta = document.createElement('p');
    meta.textContent = `Ингредиентов: ${recipe.ingredientCount} · Шагов: ${recipe.steps.length}`;

    const ingredients = document.createElement('p');
    ingredients.textContent = `Ингредиенты: ${recipe.ingredients.join(', ') || 'нет'}`;

    const steps = document.createElement('p');
    steps.textContent = `Шаги: ${recipe.steps.join(' → ') || 'нет'}`;

    const actions = document.createElement('div');

    const addIng = document.createElement('button');
    addIng.type = 'button';
    addIng.textContent = 'Добавить ингредиент';
    addIng.dataset.action = 'add-ingredient';
    addIng.dataset.id = recipe.id;

    const removeIng = document.createElement('button');
    removeIng.type = 'button';
    removeIng.textContent = 'Удалить ингредиент';
    removeIng.dataset.action = 'remove-ingredient';
    removeIng.dataset.id = recipe.id;

    const addStep = document.createElement('button');
    addStep.type = 'button';
    addStep.textContent = 'Добавить шаг';
    addStep.dataset.action = 'add-step';
    addStep.dataset.id = recipe.id;

    const removeStep = document.createElement('button');
    removeStep.type = 'button';
    removeStep.textContent = 'Удалить шаг';
    removeStep.dataset.action = 'remove-step';
    removeStep.dataset.id = recipe.id;

    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = 'Удалить рецепт';
    del.setAttribute('data-testid', 'delete-entity');
    del.dataset.id = recipe.id;

    actions.append(addIng, removeIng, addStep, removeStep, del);
    card.append(title, meta, ingredients, steps, actions);
    list.appendChild(card);
  });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const title = form.querySelector('[name="title"]').value.trim();
  if (!title) {
    return;
  }

  const ingredients = parseList(
    form.querySelector('[name="ingredients"]').value,
  );
  const steps = parseList(form.querySelector('[name="steps"]').value);

  delay(() => {
    recipes.push(new Recipe(title, ingredients, steps));
    form.reset();
    save(recipes);
    render();
  });
});

list.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) {
    return;
  }

  const id = btn.dataset.id;
  const recipe = recipes.find((r) => r.id === id);
  if (!recipe) {
    return;
  }

  if (btn.matches('[data-testid="delete-entity"]')) {
    delay(() => {
      const i = recipes.findIndex((r) => r.id === id);
      if (i === -1) {
        return;
      }
      recipes.splice(i, 1);
      save(recipes);
      render();
    });
    return;
  }

  const action = btn.dataset.action;

  if (action === 'add-ingredient') {
    const value = prompt('Новый ингредиент:');
    if (!value || !value.trim()) {
      return;
    }
    delay(() => {
      const current = recipes.find((r) => r.id === id);
      if (!current) {
        return;
      }
      current.addIngredient(value.trim());
      save(recipes);
      render();
    });
    return;
  }

  if (action === 'remove-ingredient') {
    const value = prompt(
      'Какой ингредиент удалить?',
      recipe.ingredients[0] || '',
    );
    if (!value || !value.trim()) {
      return;
    }
    delay(() => {
      const current = recipes.find((r) => r.id === id);
      if (!current) {
        return;
      }
      current.removeIngredient(value.trim());
      save(recipes);
      render();
    });
    return;
  }

  if (action === 'add-step') {
    const value = prompt('Новый шаг:');
    if (!value || !value.trim()) {
      return;
    }
    delay(() => {
      const current = recipes.find((r) => r.id === id);
      if (!current) {
        return;
      }
      current.addStep(value.trim());
      save(recipes);
      render();
    });
    return;
  }

  if (action === 'remove-step') {
    const value = prompt('Какой шаг удалить?', recipe.steps[0] || '');
    if (!value || !value.trim()) {
      return;
    }
    delay(() => {
      const current = recipes.find((r) => r.id === id);
      if (!current) {
        return;
      }
      current.removeStep(value.trim());
      save(recipes);
      render();
    });
  }
});

render();
