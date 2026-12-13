import {
  Channel,
  createId,
  groupChannelsBySubscriberCount,
  getUniqueSubscribers,
  findChannelsBySubscriber,
  findLargestChannels,
  groupSubscribersByChannels,
} from './model.js';

const STORAGE_KEY = 'channel-manager.channels.v1';
const ASYNC_DELAY = 300;
let channels = [];
let isBusy = false;

function save() {
  const data = {
    channels: channels.map(({id, name, subscribers}) => ({
      id,
      name,
      subscribers: [...subscribers],
    })),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error('Не удалось сохранить состояние:', error);
    return false;
  }
}

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return {channels: [], error: null};
    }

    const parsed = JSON.parse(saved);
    const records = Array.isArray(parsed) ? parsed : parsed.channels;
    if (!Array.isArray(records)) {
      throw new TypeError('Сохранённые данные имеют неверный формат.');
    }

    const ids = new Set();
    const restored = records.map((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new TypeError('Обнаружена некорректная запись канала.');
      }
      const id = Number(item.id);
      if (ids.has(id)) {
        throw new TypeError(`Повторяющийся идентификатор канала: ${id}.`);
      }
      const channel = new Channel(id, item.name, item.subscribers);
      ids.add(channel.id);
      return channel;
    });
    return {channels: restored, error: null};
  } catch (error) {
    console.error('Не удалось загрузить сохранённые каналы:', error);
    return {channels: [], error};
  }
}

function asyncOp(operation) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const result = operation();
        const saved = save();
        setBusy(false);
        renderAll();
        resolve({result, saved});
      } catch (error) {
        setBusy(false);
        renderAll();
        reject(error);
      }
    }, ASYNC_DELAY);
  });
}

function setBusy(value) {
  isBusy = value;
  document
    .querySelectorAll(
      '#create-channel-form input, #create-channel-form button, ' +
        '#subscriber-form input, #subscriber-form button, ' +
        '#subscriber-channel, [data-testid="delete-entity"], ' +
        '[data-testid="add-subscriber"]',
    )
    .forEach((element) => (element.disabled = value));
}

function setStatus(message, type = 'info') {
  const element = document.getElementById('operation-status');
  if (!element) {
    return;
  }
  element.textContent = message;
  element.dataset.type = type;
  element.hidden = message === '';
}

function plural(count, one, few, many) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) {
    return many;
  }
  if (last === 1) {
    return one;
  }
  if (last >= 2 && last <= 4) {
    return few;
  }
  return many;
}

function el(tag, className = '', text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function actionButton(text, action, id) {
  const button = el(
    'button',
    `button ${
      action === 'remove-channel' ? 'button-secondary' : 'button-primary'
    } channel-action-button`,
    text,
  );
  button.type = 'button';
  button.dataset.action = action;
  button.dataset.channelId = String(id);
  button.dataset.testid =
    action === 'remove-channel' ? 'delete-entity' : 'add-subscriber';
  button.disabled = isBusy;
  return button;
}

function renderChannel(channel) {
  const card = el('article', 'channel-card');
  card.dataset.testid = 'entity-card';
  card.dataset.entityId = String(channel.id);
  card.dataset.channelId = String(channel.id);

  const title = el('h3', 'channel-card-title', channel.name);
  title.dataset.testid = 'entity-name';
  const count = el(
    'span',
    'channel-subscriber-count',
    `${channel.subscriberCount} ${plural(
      channel.subscriberCount,
      'подписчик',
      'подписчика',
      'подписчиков',
    )}`,
  );
  count.dataset.testid = 'entity-count';
  const header = el('div', 'channel-card-header');
  header.append(title, count);

  const subscribersTitle = el('p', 'channel-subscribers-title', 'Подписчики');
  const list = el('ul', 'channel-subscriber-list');
  list.dataset.testid = 'subscriber-list';
  if (channel.subscriberCount === 0) {
    list.append(el('li', 'channel-no-subscribers', 'Пока нет подписчиков'));
  } else {
    channel.subscribers.forEach((name) => {
      list.append(el('li', 'channel-subscriber-item', name));
    });
  }

  const actions = el('div', 'channel-card-actions');
  actions.append(
    actionButton('Добавить подписчика', 'add-subscriber', channel.id),
    actionButton('Удалить канал', 'remove-channel', channel.id),
  );
  card.append(header, subscribersTitle, list, actions);
  return card;
}

function appendList(container, values) {
  const list = el('ul', 'analytics-list');
  values.forEach((value) =>
    list.append(el('li', 'analytics-list-item', value)),
  );
  container.append(list);
}

function showEmpty(container, message) {
  container.append(el('p', 'analytics-empty', message));
}

function renderAnalytics() {
  const grouped = document.getElementById('grouped-channels-result');
  const unique = document.getElementById('unique-subscribers-result');
  const found = document.getElementById('subscriber-channels-result');
  const bySubscriber = document.getElementById('subscribers-by-channel-result');
  const popular = document.getElementById('most-popular-channels-result');
  const search = document.getElementById('analytics-subscriber-name');
  if (!grouped || !unique || !found || !bySubscriber || !popular) {
    return;
  }

  grouped.replaceChildren();
  const countGroups = Array.from(
    groupChannelsBySubscriberCount(channels).entries(),
  ).sort((a, b) => a[0] - b[0]);
  if (countGroups.length === 0) {
    showEmpty(grouped, 'Пока нет каналов.');
  } else {
    countGroups.forEach(([count, group]) => {
      const block = el('div', 'analytics-group');
      block.append(
        el(
          'strong',
          'analytics-group-title',
          `${count} ${plural(count, 'подписчик', 'подписчика', 'подписчиков')}`,
        ),
      );
      appendList(
        block,
        group.map((channel) => channel.name),
      );
      grouped.append(block);
    });
  }

  unique.replaceChildren();
  const uniqueNames = getUniqueSubscribers(channels);
  if (uniqueNames.length) {
    appendList(unique, uniqueNames);
  } else {
    showEmpty(unique, 'Подписчиков пока нет.');
  }

  found.replaceChildren();
  const searchName = search ? search.value.trim() : '';
  if (!searchName) {
    showEmpty(found, 'Введите имя подписчика, чтобы найти его каналы.');
  } else {
    const result = findChannelsBySubscriber(channels, searchName);
    if (result.length) {
      appendList(
        found,
        result.map((channel) => channel.name),
      );
    } else {
      showEmpty(found, `У подписчика «${searchName}» пока нет каналов.`);
    }
  }

  bySubscriber.replaceChildren();
  const subscriberGroups = Array.from(
    groupSubscribersByChannels(channels).entries(),
  ).sort((a, b) => a[0].localeCompare(b[0], 'ru'));
  if (subscriberGroups.length === 0) {
    showEmpty(bySubscriber, 'Подписчиков пока нет.');
  } else {
    appendList(
      bySubscriber,
      subscriberGroups.map(
        ([name, group]) =>
          `${name} — ${group.map((channel) => channel.name).join(', ')}`,
      ),
    );
  }

  popular.replaceChildren();
  const top = findLargestChannels(channels);
  if (top.length === 0) {
    showEmpty(popular, 'Пока нет каналов.');
  } else {
    const max = top[0].subscriberCount;
    popular.append(
      el(
        'p',
        'analytics-popular-count',
        `Максимум: ${max} ${plural(
          max,
          'подписчик',
          'подписчика',
          'подписчиков',
        )}`,
      ),
    );
    appendList(
      popular,
      top.map((channel) => channel.name),
    );
  }
}

function renderChannels() {
  const list = document.querySelector('[data-testid="entity-list"]');
  const select = document.getElementById('subscriber-channel');
  if (!list) {
    return;
  }
  const selectedId = select ? select.value : '';
  list.replaceChildren();

  if (channels.length === 0) {
    const empty = el('div', 'empty-state');
    const icon = el('div', 'empty-state-icon', '▤');
    icon.setAttribute('aria-hidden', 'true');
    empty.append(
      icon,
      el('h3', '', 'Пока нет каналов'),
      el('p', '', 'Создайте первый канал с помощью формы справа.'),
    );
    list.append(empty);
  } else {
    channels.forEach((channel) => list.append(renderChannel(channel)));
  }

  const total = channels.reduce(
    (sum, channel) => sum + channel.subscriberCount,
    0,
  );
  const channelCount = document.getElementById('channel-count');
  const subscriberCount = document.getElementById('subscriber-count');
  const subscriptionCount = document.getElementById('subscription-count');
  const badge = document.getElementById('channels-badge');
  if (channelCount) {
    channelCount.textContent = channels.length;
  }
  if (subscriberCount) {
    subscriberCount.textContent = getUniqueSubscribers(channels).length;
  }
  if (subscriptionCount) {
    subscriptionCount.textContent = total;
  }
  if (badge) {
    badge.textContent = `${channels.length} ${plural(
      channels.length,
      'канал',
      'канала',
      'каналов',
    )}`;
  }

  if (select) {
    select.replaceChildren();
    if (channels.length === 0) {
      const option = el('option', '', 'Сначала создайте канал');
      option.value = '';
      select.append(option);
      select.disabled = true;
    } else {
      channels.forEach((channel) => {
        const option = el('option', '', channel.name);
        option.value = String(channel.id);
        select.append(option);
      });
      select.value = channels.some(
        (channel) => String(channel.id) === selectedId,
      )
        ? selectedId
        : String(channels[0].id);
      select.disabled = isBusy;
    }
  }
  renderAnalytics();
}

function renderAll() {
  renderChannels();
}

function findChannel(id) {
  return channels.find((channel) => String(channel.id) === String(id));
}

async function handleCreateChannel(event) {
  event.preventDefault();
  if (isBusy) {
    return;
  }

  const form = event.currentTarget;
  const data = new FormData(form);
  const idInput = form.querySelector('[name="id"]');
  const nameInput = form.querySelector('[name="name"]');
  const rawId = String(data.get('id') ?? '').trim();
  const id = Number(rawId);
  const name = String(data.get('name') ?? '').trim();
  idInput.setCustomValidity('');
  nameInput.setCustomValidity('');

  if (!rawId || !Number.isSafeInteger(id) || id < 1) {
    idInput.setCustomValidity('Введите положительный целый номер канала.');
    idInput.reportValidity();
    return;
  }
  if (channels.some((channel) => channel.id === id)) {
    idInput.setCustomValidity('Канал с таким номером уже существует.');
    idInput.reportValidity();
    return;
  }
  if (!name) {
    nameInput.setCustomValidity('Введите название канала.');
    nameInput.reportValidity();
    return;
  }

  setBusy(true);
  setStatus('Создание канала...', 'pending');
  try {
    const {result: channel, saved} = await asyncOp(() => {
      const item = new Channel(id, name);
      channels.push(item);
      return item;
    });
    form.reset();
    idInput.value = String(createId(channels));
    setStatus(
      saved
        ? `Канал «${channel.name}» создан и сохранён.`
        : `Канал «${channel.name}» создан, но не удалось сохранить его.`,
      saved ? 'success' : 'warning',
    );
    nameInput.focus();
  } catch (error) {
    setStatus(`Не удалось создать канал: ${error.message}`, 'error');
  }
}

async function handleAddSubscriber(event) {
  event.preventDefault();
  if (isBusy) {
    return;
  }

  const data = new FormData(event.currentTarget);
  const channel = findChannel(data.get('channelId'));
  const input = document.getElementById('subscriber-name');
  const name = String(data.get('subscriberName') ?? '').trim();
  input.setCustomValidity('');
  if (!channel) {
    setStatus('Сначала выберите канал.', 'error');
    return;
  }
  if (!name) {
    input.setCustomValidity('Введите имя подписчика.');
    input.reportValidity();
    return;
  }

  setBusy(true);
  setStatus(`Добавление подписчика «${name}»...`, 'pending');
  try {
    const {result: added, saved} = await asyncOp(() =>
      channel.addSubscriber(name),
    );
    if (!added) {
      setStatus(`Подписчик «${name}» уже есть в этом канале.`, 'info');
      return;
    }
    input.value = '';
    setStatus(
      saved
        ? `Подписчик «${name}» добавлен в канал «${channel.name}».`
        : 'Подписчик добавлен, но не удалось сохранить изменения.',
      saved ? 'success' : 'warning',
    );
    input.focus();
  } catch (error) {
    setStatus(`Не удалось добавить подписчика: ${error.message}`, 'error');
  }
}

async function handleRemoveSubscriber() {
  if (isBusy) {
    return;
  }
  const channel = findChannel(
    document.getElementById('subscriber-channel').value,
  );
  const input = document.getElementById('subscriber-name');
  const name = input.value.trim();
  input.setCustomValidity('');
  if (!channel) {
    setStatus('Сначала выберите канал.', 'error');
    return;
  }
  if (!name) {
    input.setCustomValidity('Введите имя подписчика.');
    input.reportValidity();
    return;
  }

  setBusy(true);
  setStatus(`Удаление подписчика «${name}»...`, 'pending');
  try {
    const {result: removed, saved} = await asyncOp(() =>
      channel.removeSubscriber(name),
    );
    if (!removed) {
      setStatus(`Подписчик «${name}» не найден в этом канале.`, 'info');
      return;
    }
    input.value = '';
    setStatus(
      saved
        ? `Подписчик «${name}» удалён из канала «${channel.name}».`
        : 'Подписчик удалён, но не удалось сохранить изменения.',
      saved ? 'success' : 'warning',
    );
  } catch (error) {
    setStatus(`Не удалось удалить подписчика: ${error.message}`, 'error');
  }
}

async function handleEntityClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button || isBusy) {
    return;
  }
  const channel = findChannel(button.dataset.channelId);
  if (!channel) {
    return;
  }

  if (button.dataset.action === 'add-subscriber') {
    document.getElementById('subscriber-channel').value = String(channel.id);
    document.getElementById('subscriber-name').focus();
    setStatus(`Выбран канал «${channel.name}».`, 'info');
    return;
  }
  if (button.dataset.action !== 'remove-channel') {
    return;
  }

  setBusy(true);
  setStatus(`Удаление канала «${channel.name}»...`, 'pending');
  try {
    const {result: removed, saved} = await asyncOp(() => {
      const index = channels.findIndex((item) => item.id === channel.id);
      if (index === -1) {
        return false;
      }
      channels.splice(index, 1);
      return true;
    });
    if (!removed) {
      setStatus('Канал уже удалён.', 'info');
    } else if (saved) {
      setStatus(
        `Канал «${channel.name}» удалён и изменения сохранены.`,
        'success',
      );
    } else {
      setStatus('Канал удалён, но не удалось сохранить изменения.', 'warning');
    }
  } catch (error) {
    setStatus(`Не удалось удалить канал: ${error.message}`, 'error');
  }
}

function setup() {
  const createForm = document.getElementById('create-channel-form');
  const subscriberForm = document.getElementById('subscriber-form');
  const removeButton = document.getElementById('remove-subscriber-button');
  const entityList = document.querySelector('[data-testid="entity-list"]');
  const idInput = document.getElementById('channel-id');
  const nameInput = document.getElementById('channel-name');
  const subscriberInput = document.getElementById('subscriber-name');
  const searchInput = document.getElementById('analytics-subscriber-name');
  if (
    !createForm ||
    !subscriberForm ||
    !removeButton ||
    !entityList ||
    !idInput ||
    !nameInput ||
    !subscriberInput
  ) {
    console.error('Не найдены необходимые элементы интерфейса.');
    return;
  }

  idInput.value = String(createId(channels));
  createForm.addEventListener('submit', handleCreateChannel);
  subscriberForm.addEventListener('submit', handleAddSubscriber);
  removeButton.addEventListener('click', handleRemoveSubscriber);
  entityList.addEventListener('click', handleEntityClick);
  [idInput, nameInput, subscriberInput].forEach((input) => {
    input.addEventListener('input', () => input.setCustomValidity(''));
  });
  if (searchInput) {
    searchInput.addEventListener('input', renderAnalytics);
  }
}

function init() {
  const result = load();
  channels = result.channels;
  setup();
  renderAll();
  if (result.error) {
    setStatus(
      'Не удалось прочитать сохранённые данные. Список каналов пуст.',
      'warning',
    );
  } else if (channels.length) {
    setStatus('Сохранённые каналы успешно восстановлены.', 'success');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, {once: true});
} else {
  init();
}
