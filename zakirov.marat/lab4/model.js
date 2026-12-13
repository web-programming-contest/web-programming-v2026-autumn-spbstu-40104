export function createId(channels = []) {
  return (
    channels.reduce(
      (maxId, channel) => Math.max(maxId, Number(channel.id) || 0),
      0,
    ) + 1
  );
}

export class Channel {
  constructor(id, name, subscribers = []) {
    if (typeof id !== 'number' || !Number.isFinite(id)) {
      throw new TypeError('Идентификатор канала должен быть числом.');
    }
    if (typeof name !== 'string' || name.trim() === '') {
      throw new TypeError('Название канала не должно быть пустым.');
    }
    if (!Array.isArray(subscribers)) {
      throw new TypeError('Подписчики должны быть переданы в виде массива.');
    }

    this.id = id;
    this.name = name.trim();
    this.subscribers = [];

    for (const subscriber of subscribers) {
      if (typeof subscriber !== 'string' || subscriber.trim() === '') {
        throw new TypeError('Имя подписчика должно быть непустой строкой.');
      }
      this.addSubscriber(subscriber);
    }
  }

  addSubscriber(name) {
    if (typeof name !== 'string' || name.trim() === '') {
      return false;
    }

    const subscriber = name.trim();
    if (this.subscribers.includes(subscriber)) {
      return false;
    }

    this.subscribers.push(subscriber);
    return true;
  }

  removeSubscriber(name) {
    if (typeof name !== 'string' || name.trim() === '') {
      return false;
    }

    const index = this.subscribers.indexOf(name.trim());
    if (index === -1) {
      return false;
    }

    this.subscribers.splice(index, 1);
    return true;
  }

  get subscriberCount() {
    return this.subscribers.length;
  }
}

function copyChannel(channel) {
  return {
    id: channel.id,
    name: channel.name,
    subscribers: [...channel.subscribers],
    subscriberCount: channel.subscriberCount ?? channel.subscribers.length,
  };
}

export function groupChannelsBySubscriberCount(channels) {
  const countMap = new Map();

  for (const channel of channels) {
    const count = channel.subscriberCount ?? channel.subscribers.length;
    if (!countMap.has(count)) {
      countMap.set(count, []);
    }
    countMap.get(count).push(copyChannel(channel));
  }

  return countMap;
}

export function getUniqueSubscribers(channels) {
  const subscribers = new Set();

  for (const channel of channels) {
    for (const subscriber of channel.subscribers) {
      subscribers.add(subscriber);
    }
  }

  return Array.from(subscribers);
}

export function findChannelsBySubscriber(channels, subscriberName) {
  if (typeof subscriberName !== 'string' || subscriberName.trim() === '') {
    return [];
  }

  const result = [];
  const name = subscriberName.trim();

  for (const channel of channels) {
    if (channel.subscribers.includes(name)) {
      result.push(copyChannel(channel));
    }
  }

  return result;
}

export function findLargestChannels(channels) {
  if (!Array.isArray(channels) || channels.length === 0) {
    return [];
  }

  let maxCount = 0;
  for (const channel of channels) {
    const count = channel.subscriberCount ?? channel.subscribers.length;
    maxCount = Math.max(maxCount, count);
  }

  return channels
    .filter(
      (channel) =>
        (channel.subscriberCount ?? channel.subscribers.length) === maxCount,
    )
    .map(copyChannel);
}

export function groupSubscribersByChannel(channels) {
  const subscriberMap = new Map();

  for (const channel of channels) {
    for (const subscriber of channel.subscribers) {
      if (!subscriberMap.has(subscriber)) {
        subscriberMap.set(subscriber, []);
      }
      subscriberMap.get(subscriber).push(copyChannel(channel));
    }
  }

  return subscriberMap;
}

export function groupSubscribersByChannels(channels) {
  return groupSubscribersByChannel(channels);
}

export const groupChannelsBySubscribers = groupChannelsBySubscriberCount;
export const getChannelsBySubscriber = findChannelsBySubscriber;
