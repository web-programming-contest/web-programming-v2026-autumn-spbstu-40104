export class Channel {
    constructor(id, name, subscribers = []) {
        if (!Number.isFinite(id)) {
            throw new TypeError("Идентификатор канала должен быть числом.");
        }

        if (typeof name !== "string" || name.trim() === "") {
            throw new TypeError("Название канала не должно быть пустым.");
        }

        if (!Array.isArray(subscribers)) {
            throw new TypeError("Подписчики должны быть переданы в виде массива.");
        }

        this.id = id;
        this.name = name.trim();
        this.subscribers = [];

        for (const subscriber of subscribers) {
            if (typeof subscriber !== "string" || subscriber.trim() === "") {
                throw new TypeError("Имя подписчика должно быть непустой строкой.");
            }

            this.addSubscriber(subscriber);
        }
    }

    addSubscriber(name) {
        if (typeof name !== "string" || name.trim() === "") {
            return false;
        }

        const subscriberName = name.trim();

        if (this.subscribers.includes(subscriberName)) {
            return false;
        }

        this.subscribers.push(subscriberName);
        return true;
    }

    removeSubscriber(name) {
        if (typeof name !== "string" || name.trim() === "") {
            return false;
        }

        const subscriberIndex = this.subscribers.indexOf(name.trim());

        if (subscriberIndex === -1) {
            return false;
        }

        this.subscribers.splice(subscriberIndex, 1);
        return true;
    }

    // Возвращает количество подписчиков.
    get subscriberCount() {
        return this.subscribers.length;
    }
}

export function groupChannelsBySubscribers(channels) {
    const groups = Object.create(null);

    for (const channel of channels) {
        const count = channel.subscriberCount;

        if (!groups[count]) {
            groups[count] = [];
        }

        groups[count].push(channel);
    }

    return groups;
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

export function getChannelsBySubscriber(channels, subscriberName) {
    if (typeof subscriberName !== "string" || subscriberName.trim() === "") {
        return [];
    }

    const name = subscriberName.trim();

    return channels.filter(channel =>
        channel.subscribers.includes(name)
    );
}

export function groupSubscribersByChannels(channels) {
    const groups = Object.create(null);

    for (const channel of channels) {
        for (const subscriber of channel.subscribers) {
            if (!groups[subscriber]) {
                groups[subscriber] = [];
            }

            groups[subscriber].push(channel);
        }
    }

    return groups;
}

export function getMostPopularChannels(channels) {
    if (channels.length === 0) {
        return [];
    }

    let maxCount = channels[0].subscriberCount;

    for (const channel of channels) {
        if (channel.subscriberCount > maxCount) {
            maxCount = channel.subscriberCount;
        }
    }

    return channels.filter(channel =>
        channel.subscriberCount === maxCount
    );
}
