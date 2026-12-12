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
