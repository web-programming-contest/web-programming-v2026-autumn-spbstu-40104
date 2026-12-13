import {Game} from './model.js';

const gameForm = document.querySelector('[data-testid="entity-form"]');
const gameList = document.querySelector('[data-testid="entity-list"]');

const STORAGE_KEY = 'games';

let games = loadGames();
let isAddingGame = false;

function loadGames() {
  const savedGames = localStorage.getItem(STORAGE_KEY);

  if (!savedGames) {
    return [];
  }

  try {
    const parsedGames = JSON.parse(savedGames);

    return parsedGames.map(
      (game) => new Game(game.title, game.platforms, game.releaseYear),
    );
  } catch {
    return [];
  }
}

function saveGames() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
}

function renderGames() {
  gameList.replaceChildren();

  games.forEach((game) => {
    const card = document.createElement('article');
    card.setAttribute('data-testid', 'entity-card');

    const title = document.createElement('h3');
    title.textContent = game.title;

    const year = document.createElement('p');
    year.textContent = `Год выпуска: ${game.releaseYear}`;

    const platforms = document.createElement('p');
    platforms.textContent = `Платформы: ${game.platforms.join(', ') || 'Нет'}`;

    const platformInput = document.createElement('input');
    platformInput.type = 'text';
    platformInput.placeholder = 'Название платформы';

    const actions = document.createElement('div');
    actions.classList.add('card-actions');

    const addPlatformButton = document.createElement('button');
    addPlatformButton.textContent = 'Добавить платформу';

    addPlatformButton.addEventListener('click', async () => {
      const platform = platformInput.value.trim();

      if (!platform) {
        return;
      }

      if (game.platforms.includes(platform)) {
        alert('Такая платформа уже добавлена.');
        return;
      }

      addPlatformButton.disabled = true;

      try {
        await addPlatformAsync(game, platform);
      } finally {
        addPlatformButton.disabled = false;
      }
    });

    const removePlatformButton = document.createElement('button');
    removePlatformButton.textContent = 'Удалить платформу';
    removePlatformButton.classList.add('delete-button');

    removePlatformButton.addEventListener('click', async () => {
      const platform = platformInput.value.trim();

      if (!platform) {
        return;
      }

      if (!game.platforms.includes(platform)) {
        alert('Такая платформа не найдена.');
        return;
      }

      await removePlatformAsync(game, platform);
    });

    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Удалить игру';
    deleteButton.classList.add('delete-button');
    deleteButton.setAttribute('data-testid', 'delete-entity');

    deleteButton.addEventListener('click', async () => {
      await deleteGameAsync(game);
    });

    actions.append(addPlatformButton, removePlatformButton, deleteButton);

    card.append(title, year, platforms, platformInput, actions);

    gameList.append(card);
  });
}

function addGameAsync(game) {
  return new Promise((resolve) => {
    setTimeout(() => {
      games.push(game);
      saveGames();
      renderGames();

      resolve();
    }, 300);
  });
}

function deleteGameAsync(game) {
  return new Promise((resolve) => {
    setTimeout(() => {
      games = games.filter((item) => item !== game);
      saveGames();
      renderGames();

      resolve();
    }, 300);
  });
}

function addPlatformAsync(game, platform) {
  return new Promise((resolve) => {
    setTimeout(() => {
      game.addPlatform(platform);
      saveGames();
      renderGames();

      resolve();
    }, 300);
  });
}

function removePlatformAsync(game, platform) {
  return new Promise((resolve) => {
    setTimeout(() => {
      game.removePlatform(platform);
      saveGames();
      renderGames();

      resolve();
    }, 300);
  });
}

gameForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (isAddingGame) {
    return;
  }

  const formData = new FormData(gameForm);

  const title = formData.get('title').trim();
  const releaseYear = Number(formData.get('releaseYear'));

  if (!title || !Number.isInteger(releaseYear) || releaseYear <= 0) {
    return;
  }

  const game = new Game(title, [], releaseYear);

  isAddingGame = true;

  try {
    await addGameAsync(game);
    gameForm.reset();
  } finally {
    isAddingGame = false;
  }
});

renderGames();
