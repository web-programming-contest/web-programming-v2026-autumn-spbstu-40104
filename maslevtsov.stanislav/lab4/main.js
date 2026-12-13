'use strict';

import {User} from './model.js';

const LOCAL_STORAGE_USERS_KEY = 'users';

function loadUsers() {
  try {
    const data = JSON.parse(
      localStorage.getItem(LOCAL_STORAGE_USERS_KEY) || '[]',
    );
    return data.map((item) => new User(item.id, item.name, item.friends || []));
  } catch {
    alert('Ошибка загрузки пользователей');
    return [];
  }
}

let users = loadUsers();

function saveUsers() {
  const data = users.map((user) => ({
    id: user.id,
    name: user.name,
    friends: user.friends,
  }));

  localStorage.setItem(LOCAL_STORAGE_USERS_KEY, JSON.stringify(data));
}

async function performAsync(action) {
  try {
    await new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          action();
          saveUsers();
          renderUsers();
          resolve();
        } catch (error) {
          reject(error);
        }
      }, 0);
    });

    return true;
  } catch (error) {
    alert(error.message);
    return false;
  }
}

function renderUsers() {
  const userList = document.querySelector('[data-testid="entity-list"]');
  userList.innerHTML = '';

  if (users.length === 0) {
    userList.textContent = 'Пользователей пока нет';
    return;
  }

  users.forEach((user) => {
    const card = document.createElement('article');
    card.dataset.testid = 'entity-card';
    card.classList.add('user-card');

    const name = document.createElement('h2');
    name.textContent = user.name;

    const id = document.createElement('p');
    id.textContent = `ID: ${user.id}`;

    const friends = document.createElement('p');
    friends.textContent = `Друзья: ${
      user.friends.length ? user.friends.join(', ') : 'нет'
    }`;

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.dataset.testid = 'delete-entity';
    deleteButton.textContent = 'Удалить пользователя';
    deleteButton.classList.add('delete-user');

    deleteButton.addEventListener('click', () => {
      performAsync(() => {
        users = users.filter((item) => item.id !== user.id);
        users.forEach((item) => item.removeFriend(user.id));
      });
    });

    card.append(name, id, friends, deleteButton);
    userList.append(card);
  });
}

document
  .querySelector('[data-testid="entity-form"]')
  .addEventListener('submit', (event) => {
    event.preventDefault();

    const id = Number(event.target.elements.namedItem('id').value);
    const name = event.target.elements.namedItem('name').value.trim();

    performAsync(() => {
      if (users.some((user) => user.id === id)) {
        throw new Error('Пользователь с таким ID уже существует');
      }

      users.push(new User(id, name));
    }).then((success) => {
      if (success) {
        event.target.reset();
      }
    });
  });

document.querySelector('#friend-form').addEventListener('submit', (event) => {
  event.preventDefault();

  const ownerId = Number(event.target.elements.namedItem('ownerId').value);
  const friendId = Number(event.target.elements.namedItem('friendId').value);

  performAsync(() => {
    const user = users.find((item) => item.id === ownerId);
    const friend = users.find((item) => item.id === friendId);

    if (!user || !friend) {
      throw new Error('Пользователь или друг не найден');
    }

    user.addFriend(friendId);
  });
});

document.querySelector('.remove-friend').addEventListener('click', () => {
  const form = document.querySelector('#friend-form');
  const ownerId = Number(form.elements.namedItem('ownerId').value);
  const friendId = Number(form.elements.namedItem('friendId').value);

  performAsync(() => {
    const user = users.find((item) => item.id === ownerId);

    if (!user) {
      throw new Error('Пользователь не найден');
    }

    if (!user.friends.includes(friendId)) {
      throw new Error('У пользователя нет такого друга');
    }

    user.removeFriend(friendId);
  });
});

renderUsers();
