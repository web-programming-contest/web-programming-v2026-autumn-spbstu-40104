// Класс для представления одного канала.
class Channel {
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

        // Добавляем начальных подписчиков через метод класса,
        // чтобы не допустить пустых имён и повторений.
        for (const subscriber of subscribers) {
            if (typeof subscriber !== "string" || subscriber.trim() === "") {
                throw new TypeError("Имя подписчика должно быть непустой строкой.");
            }

            this.addSubscriber(subscriber);
        }
    }

    // Добавляет подписчика, если его ещё нет в канале.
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

    // Удаляет подписчика. Если подписчик не найден, ничего не меняет.
    removeSubscriber(name) {
        if (typeof name !== "string" || name.trim() === "") {
            return false;
        }

        const subscriberName = name.trim();
        const subscriberIndex = this.subscribers.indexOf(subscriberName);

        if (subscriberIndex === -1) {
            return false;
        }

        this.subscribers.splice(subscriberIndex, 1);
        return true;
    }

    // Возвращает текущее количество подписчиков.
    get subscriberCount() {
        return this.subscribers.length;
    }
}

// Группирует каналы по количеству подписчиков.
// Результат: объект, где ключ — количество подписчиков,
// а значение — массив каналов с таким количеством подписчиков.
function groupChannelsBySubscribers(channels) {
    const groups = {};

    for (const channel of channels) {
        const count = channel.subscriberCount;

        if (!groups[count]) {
            groups[count] = [];
        }

        groups[count].push(channel);
    }

    return groups;
}

// Возвращает массив уникальных имён подписчиков.
// Set автоматически не допускает повторения значений.
function getUniqueSubscribers(channels) {
    const subscribers = new Set();

    for (const channel of channels) {
        for (const subscriber of channel.subscribers) {
            subscribers.add(subscriber);
        }
    }

    return Array.from(subscribers);
}

// Возвращает все каналы, на которые подписан пользователь с указанным именем.
function getChannelsBySubscriber(channels, subscriberName) {
    if (typeof subscriberName !== "string" || subscriberName.trim() === "") {
        return [];
    }

    const name = subscriberName.trim();

    return channels.filter(channel => channel.subscribers.includes(name));
}

// Группирует каналы по подписчикам.
// Результат: объект, где ключ — имя подписчика,
// а значение — массив каналов, на которые он подписан.
function groupSubscribersByChannels(channels) {
    // Создаём объект без прототипа, чтобы имена вроде "constructor"
    // или "__proto__" могли безопасно использоваться как ключи.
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

// Возвращает все каналы с максимальным количеством подписчиков.
// Если каналов нет, возвращается пустой массив.
// Если максимум разделяют несколько каналов, вернутся все они.
function getMostPopularChannels(channels) {
    if (channels.length === 0) {
        return [];
    }

    let maxCount = channels[0].subscriberCount;

    for (const channel of channels) {
        if (channel.subscriberCount > maxCount) {
            maxCount = channel.subscriberCount;
        }
    }

    return channels.filter(channel => channel.subscriberCount === maxCount);
}
