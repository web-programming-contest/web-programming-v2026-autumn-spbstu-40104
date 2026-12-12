import {
    Channel,
    groupChannelsBySubscribers,
    getUniqueSubscribers,
    getChannelsBySubscriber,
    groupSubscribersByChannels,
    getMostPopularChannels
} from "./model.js";


const STORAGE_KEY = "channel-manager.channels.v1";
const OPERATION_DELAY = 300;

let channels = [];

let isOperationInProgress = false;

function asyncOperation(callback, delay = OPERATION_DELAY) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                resolve(callback());
            } catch (error) {
                reject(error);
            }
        }, delay);
    });
}

function saveChannelsToStorage() {
    try {
        const data = channels.map(channel => ({
            id: channel.id,
            name: channel.name,
            subscribers: channel.subscribers
        }));

        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

        return true;
    } catch (error) {
        console.error("Не удалось сохранить каналы:", error);
        return false;
    }
}

function loadChannelsFromStorage() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (savedData === null) {
            return { channels: [], error: null };
        }

        const parsedData = JSON.parse(savedData);

        if (!Array.isArray(parsedData)) {
            throw new TypeError("Сохранённые данные имеют неверный формат.");
        }

        const usedIds = new Set();

        const restoredChannels = parsedData.map(item => {
            if (!item || typeof item !== "object" || Array.isArray(item)) {
                throw new TypeError("Обнаружена некорректная запись канала.");
            }

            if (usedIds.has(item.id)) {
                throw new TypeError(
                    `Обнаружен повторяющийся идентификатор: ${item.id}.`
                );
            }

            const channel = new Channel(
                item.id,
                item.name,
                item.subscribers
            );

            usedIds.add(channel.id);

            return channel;
        });

        return {
            channels: restoredChannels,
            error: null
        };

    } catch (error) {
        console.error("Не удалось загрузить каналы:", error);

        return {
            channels: [],
            error
        };
    }
}

function setOperationStatus(message, type = "info") {
    const statusElement = document.getElementById("operation-status");

    if (!statusElement) {
        return;
    }

    statusElement.textContent = message;
    statusElement.dataset.type = type;
    statusElement.hidden = message === "";
}

function setOperationInProgress(isBusy) {
    isOperationInProgress = isBusy;

    const createChannelForm =
        document.getElementById("create-channel-form");

    const subscriberForm =
        document.getElementById("subscriber-form");

    const channelsContainer =
        document.getElementById("channels-container");

    const channelSelect =
        document.getElementById("subscriber-channel");

    if (createChannelForm) {
        createChannelForm.querySelectorAll("input, button").forEach(element => {
            element.disabled = isBusy;
        });
    }

    if (subscriberForm) {
        subscriberForm.querySelectorAll("input, button").forEach(element => {
            element.disabled = isBusy;
        });
    }

    if (channelSelect) {
        channelSelect.disabled = isBusy || channels.length === 0;
    }

    if (channelsContainer) {
        channelsContainer.querySelectorAll("button").forEach(button => {
            button.disabled = isBusy;
        });
    }
}

function getChannelCountLabel(count) {
    const lastTwoDigits = count % 100;
    const lastDigit = count % 10;

    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
        return "каналов";
    }

    if (lastDigit === 1) {
        return "канал";
    }

    if (lastDigit >= 2 && lastDigit <= 4) {
        return "канала";
    }

    return "каналов";
}

function getSubscriberCountLabel(count) {
    const lastTwoDigits = count % 100;
    const lastDigit = count % 10;

    if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
        return "подписчиков";
    }

    if (lastDigit === 1) {
        return "подписчик";
    }

    if (lastDigit >= 2 && lastDigit <= 4) {
        return "подписчика";
    }

    return "подписчиков";
}

function createTextElement(tagName, className, text) {
    const element = document.createElement(tagName);

    element.className = className;
    element.textContent = text;

    return element;
}

function createChannelActionButton(text, buttonClass, action, channelId) {
    const button = document.createElement("button");

    button.type = "button";
    button.className = `button ${buttonClass} channel-action-button`;
    button.dataset.action = action;
    button.dataset.channelId = String(channelId);
    button.textContent = text;
    button.disabled = isOperationInProgress;

    return button;
}

function createChannelCard(channel) {
    const card = document.createElement("article");

    card.className = "channel-card";
    card.dataset.channelId = String(channel.id);

    const header = document.createElement("div");
    header.className = "channel-card-header";

    header.append(
        createTextElement(
            "h3",
            "channel-card-title",
            channel.name
        ),

        createTextElement(
            "span",
            "channel-subscriber-count",
            `${channel.subscriberCount} ${getSubscriberCountLabel(channel.subscriberCount)}`
        )
    );

    const subscribersTitle = createTextElement(
        "p",
        "channel-subscribers-title",
        "Подписчики"
    );

    const subscribersList = document.createElement("ul");
    subscribersList.className = "channel-subscriber-list";

    if (channel.subscribers.length === 0) {
        subscribersList.append(
            createTextElement(
                "li",
                "channel-no-subscribers",
                "Пока нет подписчиков"
            )
        );
    } else {
        for (const subscriber of channel.subscribers) {
            subscribersList.append(
                createTextElement(
                    "li",
                    "channel-subscriber-item",
                    subscriber
                )
            );
        }
    }

    const actions = document.createElement("div");
    actions.className = "channel-card-actions";

    actions.append(
        createChannelActionButton(
            "Добавить подписчика",
            "button-primary",
            "add-subscriber",
            channel.id
        ),

        createChannelActionButton(
            "Удалить канал",
            "button-secondary",
            "remove-channel",
            channel.id
        )
    );

    card.append(
        header,
        subscribersTitle,
        subscribersList,
        actions
    );

    return card;
}

function appendAnalyticsList(container, items) {
    const list = document.createElement("ul");
    list.className = "analytics-list";

    for (const item of items) {
        list.append(
            createTextElement("li", "analytics-list-item", item)
        );
    }

    container.append(list);
}


function showAnalyticsMessage(container, message) {
    container.append(
        createTextElement("p", "analytics-empty", message)
    );
}

function renderAnalytics() {
    const groupedChannelsElement =
        document.getElementById("grouped-channels-result");

    const uniqueSubscribersElement =
        document.getElementById("unique-subscribers-result");

    const subscriberChannelsElement =
        document.getElementById("subscriber-channels-result");

    const subscribersByChannelElement =
        document.getElementById("subscribers-by-channel-result");

    const mostPopularChannelsElement =
        document.getElementById("most-popular-channels-result");

    const subscriberSearchInput =
        document.getElementById("analytics-subscriber-name");

    if (
        !groupedChannelsElement ||
        !uniqueSubscribersElement ||
        !subscriberChannelsElement ||
        !subscribersByChannelElement ||
        !mostPopularChannelsElement
    ) {
        return;
    }

    groupedChannelsElement.replaceChildren();

    const channelGroups = groupChannelsBySubscribers(channels);

    const sortedGroups = Object.entries(channelGroups).sort(
        (first, second) => Number(first[0]) - Number(second[0])
    );

    if (sortedGroups.length === 0) {
        showAnalyticsMessage(
            groupedChannelsElement,
            "Пока нет каналов."
        );
    } else {
        for (const [count, groupedChannels] of sortedGroups) {
            const group = document.createElement("div");

            group.className = "analytics-group";

            group.append(
                createTextElement(
                    "strong",
                    "analytics-group-title",
                    `${count} ${getSubscriberCountLabel(Number(count))}`
                )
            );

            appendAnalyticsList(
                group,
                groupedChannels.map(channel => channel.name)
            );

            groupedChannelsElement.append(group);
        }
    }

    uniqueSubscribersElement.replaceChildren();

    const uniqueSubscribers = getUniqueSubscribers(channels);

    if (uniqueSubscribers.length === 0) {
        showAnalyticsMessage(
            uniqueSubscribersElement,
            "Подписчиков пока нет."
        );
    } else {
        appendAnalyticsList(
            uniqueSubscribersElement,
            uniqueSubscribers
        );
    }

    subscriberChannelsElement.replaceChildren();

    const searchName = subscriberSearchInput
        ? subscriberSearchInput.value.trim()
        : "";

    if (searchName === "") {
        showAnalyticsMessage(
            subscriberChannelsElement,
            "Введите имя подписчика, чтобы найти его каналы."
        );
    } else {
        const foundChannels =
            getChannelsBySubscriber(channels, searchName);

        if (foundChannels.length === 0) {
            showAnalyticsMessage(
                subscriberChannelsElement,
                `У подписчика «${searchName}» пока нет каналов.`
            );
        } else {
            appendAnalyticsList(
                subscriberChannelsElement,
                foundChannels.map(channel => channel.name)
            );
        }
    }

    subscribersByChannelElement.replaceChildren();

    const subscribersGroups =
        groupSubscribersByChannels(channels);

    const sortedSubscribers = Object.entries(subscribersGroups).sort(
        (first, second) => first[0].localeCompare(second[0], "ru")
    );

    if (sortedSubscribers.length === 0) {
        showAnalyticsMessage(
            subscribersByChannelElement,
            "Подписчиков пока нет."
        );
    } else {
        const rows = sortedSubscribers.map(
            ([subscriber, subscriberChannels]) =>
                `${subscriber} — ${subscriberChannels.map(channel => channel.name).join(", ")}`
        );

        appendAnalyticsList(
            subscribersByChannelElement,
            rows
        );
    }

    mostPopularChannelsElement.replaceChildren();

    const popularChannels =
        getMostPopularChannels(channels);

    if (popularChannels.length === 0) {
        showAnalyticsMessage(
            mostPopularChannelsElement,
            "Пока нет каналов."
        );
    } else {
        const maxCount =
            popularChannels[0].subscriberCount;

        mostPopularChannelsElement.append(
            createTextElement(
                "p",
                "analytics-popular-count",
                `Максимум: ${maxCount} ${getSubscriberCountLabel(maxCount)}`
            )
        );

        appendAnalyticsList(
            mostPopularChannelsElement,
            popularChannels.map(channel => channel.name)
        );
    }
}

function renderChannels() {
    const channelsContainer =
        document.getElementById("channels-container");

    const channelCountElement =
        document.getElementById("channel-count");

    const subscriberCountElement =
        document.getElementById("subscriber-count");

    const subscriptionCountElement =
        document.getElementById("subscription-count");

    const channelsBadge =
        document.getElementById("channels-badge");

    const channelSelect =
        document.getElementById("subscriber-channel");

    if (
        !channelsContainer ||
        !channelCountElement ||
        !subscriberCountElement ||
        !subscriptionCountElement ||
        !channelsBadge ||
        !channelSelect
    ) {
        console.error("Не найдены необходимые элементы HTML.");
        return;
    }

    const selectedChannelId = channelSelect.value;

    channelsContainer.replaceChildren();

    if (channels.length === 0) {
        const emptyState = document.createElement("div");

        emptyState.className = "empty-state";

        const icon = createTextElement(
            "div",
            "empty-state-icon",
            "▤"
        );

        icon.setAttribute("aria-hidden", "true");

        emptyState.append(
            icon,
            createTextElement("h3", "", "Пока нет каналов"),
            createTextElement(
                "p",
                "",
                "Создайте первый канал с помощью формы справа."
            )
        );

        channelsContainer.append(emptyState);
    } else {
        for (const channel of channels) {
            channelsContainer.append(
                createChannelCard(channel)
            );
        }
    }

    const totalSubscriptions = channels.reduce(
        (total, channel) => total + channel.subscriberCount,
        0
    );

    channelCountElement.textContent = channels.length;

    subscriberCountElement.textContent =
        getUniqueSubscribers(channels).length;

    subscriptionCountElement.textContent =
        totalSubscriptions;

    channelsBadge.textContent =
        `${channels.length} ${getChannelCountLabel(channels.length)}`;

    renderAnalytics();

    channelSelect.replaceChildren();

    if (channels.length === 0) {
        const option = document.createElement("option");

        option.value = "";
        option.textContent = "Сначала создайте канал";

        channelSelect.append(option);
        channelSelect.disabled = true;

        return;
    }

    for (const channel of channels) {
        const option = document.createElement("option");

        option.value = String(channel.id);
        option.textContent = channel.name;

        channelSelect.append(option);
    }

    channelSelect.disabled = isOperationInProgress;

    const selectedChannelExists = channels.some(
        channel => String(channel.id) === selectedChannelId
    );

    channelSelect.value = selectedChannelExists
        ? selectedChannelId
        : String(channels[0].id);
}

function findChannelById(channelId) {
    return channels.find(
        channel => String(channel.id) === String(channelId)
    );
}

async function handleCreateChannel(event) {
    event.preventDefault();

    if (isOperationInProgress) {
        return;
    }

    const channelNameInput =
        document.getElementById("channel-name");

    const channelName = channelNameInput.value.trim();

    if (channelName === "") {
        channelNameInput.setCustomValidity(
            "Введите название канала."
        );

        channelNameInput.reportValidity();
        return;
    }

    channelNameInput.setCustomValidity("");

    setOperationInProgress(true);
    setOperationStatus("Создание канала...", "pending");

    try {
        const newChannel = await asyncOperation(() => {
            const nextId = channels.reduce(
                (maxId, channel) => Math.max(maxId, channel.id),
                0
            ) + 1;

            const channel = new Channel(nextId, channelName);

            channels.push(channel);

            return channel;
        });

        const saved = saveChannelsToStorage();

        channelNameInput.value = "";

        renderChannels();

        setOperationInProgress(false);

        setOperationStatus(
            saved
                ? `Канал «${newChannel.name}» создан и сохранён.`
                : `Канал «${newChannel.name}» создан, но не удалось сохранить его в браузере.`,
            saved ? "success" : "warning"
        );

        channelNameInput.focus();

    } catch (error) {
        setOperationInProgress(false);

        setOperationStatus(
            `Не удалось создать канал: ${error.message}`,
            "error"
        );
    }
}

async function handleChannelListClick(event) {
    const button = event.target.closest("button[data-action]");

    if (!button || isOperationInProgress) {
        return;
    }

    const channel = findChannelById(
        button.dataset.channelId
    );

    if (!channel) {
        setOperationStatus(
            "Канал не найден. Обновите страницу.",
            "error"
        );

        return;
    }

    if (button.dataset.action === "add-subscriber") {
        const channelSelect =
            document.getElementById("subscriber-channel");

        const subscriberNameInput =
            document.getElementById("subscriber-name");

        const subscriberForm =
            document.getElementById("subscriber-form");

        channelSelect.value = String(channel.id);

        setOperationStatus(
            `Выбран канал «${channel.name}». Введите имя подписчика в форме.`,
            "info"
        );

        subscriberForm.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        subscriberNameInput.focus();

        return;
    }

    if (button.dataset.action !== "remove-channel") {
        return;
    }

    if (!window.confirm(`Удалить канал «${channel.name}»?`)) {
        return;
    }

    setOperationInProgress(true);

    setOperationStatus(
        `Удаление канала «${channel.name}»...`,
        "pending"
    );

    try {
        const removed = await asyncOperation(() => {
            const index = channels.findIndex(
                item => item.id === channel.id
            );

            if (index === -1) {
                return false;
            }

            channels.splice(index, 1);

            return true;
        });

        const saved = removed
            ? saveChannelsToStorage()
            : true;

        renderChannels();

        setOperationInProgress(false);

        if (!removed) {
            setOperationStatus(
                "Канал уже был удалён.",
                "info"
            );
        } else if (saved) {
            setOperationStatus(
                `Канал «${channel.name}» удалён и изменения сохранены.`,
                "success"
            );
        } else {
            setOperationStatus(
                "Канал удалён, но не удалось сохранить изменения.",
                "warning"
            );
        }

    } catch (error) {
        setOperationInProgress(false);

        setOperationStatus(
            `Не удалось удалить канал: ${error.message}`,
            "error"
        );
    }
}

async function handleAddSubscriber(event) {
    event.preventDefault();

    if (isOperationInProgress) {
        return;
    }

    const channelSelect =
        document.getElementById("subscriber-channel");

    const subscriberNameInput =
        document.getElementById("subscriber-name");

    const channel = findChannelById(
        channelSelect.value
    );

    const subscriberName =
        subscriberNameInput.value.trim();

    if (!channel) {
        setOperationStatus(
            "Сначала выберите канал.",
            "error"
        );

        return;
    }

    if (subscriberName === "") {
        subscriberNameInput.setCustomValidity(
            "Введите имя подписчика."
        );

        subscriberNameInput.reportValidity();

        return;
    }

    subscriberNameInput.setCustomValidity("");

    setOperationInProgress(true);

    setOperationStatus(
        `Добавление подписчика «${subscriberName}»...`,
        "pending"
    );

    try {
        const added = await asyncOperation(
            () => channel.addSubscriber(subscriberName)
        );

        if (!added) {
            setOperationInProgress(false);

            setOperationStatus(
                `Подписчик «${subscriberName}» уже есть в канале «${channel.name}».`,
                "info"
            );

            return;
        }

        const saved = saveChannelsToStorage();

        subscriberNameInput.value = "";

        renderChannels();

        setOperationInProgress(false);

        setOperationStatus(
            saved
                ? `Подписчик «${subscriberName}» добавлен в канал «${channel.name}» и сохранён.`
                : "Подписчик добавлен, но не удалось сохранить изменения.",
            saved ? "success" : "warning"
        );

        subscriberNameInput.focus();

    } catch (error) {
        setOperationInProgress(false);

        setOperationStatus(
            `Не удалось добавить подписчика: ${error.message}`,
            "error"
        );
    }
}

async function handleRemoveSubscriber() {
    if (isOperationInProgress) {
        return;
    }

    const channelSelect =
        document.getElementById("subscriber-channel");

    const subscriberNameInput =
        document.getElementById("subscriber-name");

    const channel = findChannelById(
        channelSelect.value
    );

    const subscriberName =
        subscriberNameInput.value.trim();

    if (!channel) {
        setOperationStatus(
            "Сначала выберите канал.",
            "error"
        );

        return;
    }

    if (subscriberName === "") {
        subscriberNameInput.setCustomValidity(
            "Введите имя подписчика."
        );

        subscriberNameInput.reportValidity();

        return;
    }

    subscriberNameInput.setCustomValidity("");

    setOperationInProgress(true);

    setOperationStatus(
        `Удаление подписчика «${subscriberName}»...`,
        "pending"
    );

    try {
        const removed = await asyncOperation(
            () => channel.removeSubscriber(subscriberName)
        );

        if (!removed) {
            setOperationInProgress(false);

            setOperationStatus(
                `Подписчик «${subscriberName}» не найден в канале «${channel.name}».`,
                "info"
            );

            return;
        }

        const saved = saveChannelsToStorage();

        subscriberNameInput.value = "";

        renderChannels();

        setOperationInProgress(false);

        setOperationStatus(
            saved
                ? `Подписчик «${subscriberName}» удалён из канала «${channel.name}» и изменения сохранены.`
                : "Подписчик удалён, но не удалось сохранить изменения.",
            saved ? "success" : "warning"
        );

        subscriberNameInput.focus();

    } catch (error) {
        setOperationInProgress(false);

        setOperationStatus(
            `Не удалось удалить подписчика: ${error.message}`,
            "error"
        );
    }
}

function initializeChannelManagement() {
    const createChannelForm =
        document.getElementById("create-channel-form");

    const channelNameInput =
        document.getElementById("channel-name");

    const subscriberForm =
        document.getElementById("subscriber-form");

    const subscriberNameInput =
        document.getElementById("subscriber-name");

    const removeSubscriberButton =
        document.getElementById("remove-subscriber-button");

    const channelsContainer =
        document.getElementById("channels-container");

    if (
        !createChannelForm ||
        !channelNameInput ||
        !subscriberForm ||
        !subscriberNameInput ||
        !removeSubscriberButton ||
        !channelsContainer
    ) {
        console.error(
            "Не найдены необходимые элементы HTML для подключения обработчиков."
        );

        return;
    }

    createChannelForm.addEventListener(
        "submit",
        handleCreateChannel
    );

    subscriberForm.addEventListener(
        "submit",
        handleAddSubscriber
    );

    removeSubscriberButton.addEventListener(
        "click",
        handleRemoveSubscriber
    );

    channelsContainer.addEventListener(
        "click",
        handleChannelListClick
    );

    channelNameInput.addEventListener("input", () => {
        channelNameInput.setCustomValidity("");
    });

    subscriberNameInput.addEventListener("input", () => {
        subscriberNameInput.setCustomValidity("");
    });
}

function initializeAnalytics() {
    const subscriberSearchInput =
        document.getElementById("analytics-subscriber-name");

    if (subscriberSearchInput) {
        subscriberSearchInput.addEventListener(
            "input",
            renderAnalytics
        );
    }
}

function initializeApplication() {
    const storageResult = loadChannelsFromStorage();

    channels = storageResult.channels;

    initializeChannelManagement();
    initializeAnalytics();

    renderChannels();

    if (storageResult.error) {
        setOperationStatus(
            "Не удалось прочитать сохранённые данные. Начато с пустого списка каналов.",
            "warning"
        );
    } else if (channels.length > 0) {
        setOperationStatus(
            "Сохранённые каналы успешно восстановлены.",
            "success"
        );
    }
}

initializeApplication();
