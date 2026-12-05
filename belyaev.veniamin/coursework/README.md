# Gadget Hub

Курсовой проект интернет-магазина электроники.

Исходные материалы задания находятся в `task/` и не изменялись. Экспортированные
из макета ассеты и шрифт Rubik лежат в `frontend/public/`.

## Возможности

- Главная страница с баннером, хитами продаж, новинками, преимуществами и
  контактами.
- Вход по логину и паролю, серверные сессии в HttpOnly cookie.
- Защищённый каталог из 32 товаров.
- Фильтрация по категории, цвету и диапазону цен.
- Сортировка по новизне, популярности и цене.
- Пагинация по 9 товаров (сетка 3 × 3), все операции выполняются на backend.
- Карточка товара в модальном окне.
- Корзина в `localStorage`, отдельная для каждого пользователя.
- Изменение количества, удаление одной или нескольких позиций с подтверждением.
- Оформление заказа с валидацией телефона (10–15 цифр), e-mail, адреса и способа
  оплаты.
- Идемпотентное создание заказа по заголовку `Idempotency-Key`.
- История заказов с номером, датой, количеством товаров и суммой.
- Адаптивная вёрстка, локальный шрифт Rubik, дизайн-токены и переиспользуемые
  React-компоненты.

## Стек

| Слой           | Технологии                                         |
| -------------- | -------------------------------------------------- |
| Frontend       | React 19, TypeScript 5.9, Vite 7, React Router 7   |
| Backend        | Go 1.26, Gin 1.12, `database/sql`, pgx v5          |
| База данных    | PostgreSQL 17                                      |
| Миграции       | `github.com/rubenv/sql-migrate`                    |
| Web server     | nginx 1.27 unprivileged                            |
| Тесты          | Go testing, Vitest, Playwright                     |
| Инфраструктура | Docker Compose, multi-stage builds, alpine runtime |

## Архитектура

```text
Browser
  │ HTTP :8080
  ▼
nginx (React SPA + reverse proxy)
  │ /api/ → backend:8080
  ▼
Go / Gin API
  │ SQL
  ▼
PostgreSQL (internal Docker network)
```

Наружу опубликован только nginx. Backend и PostgreSQL не имеют опубликованных
портов. PostgreSQL подключён только к внутренней сети `database` с
`internal: true`.

## Быстрый старт

Требования: Docker Engine 24+ и Docker Compose v2.20+.

```bash
cd belyaev.veniamin/coursework
make up
```

Команда:

1. создаёт `.env` со случайными паролями, если файла ещё нет;
2. собирает образы backend и frontend;
3. поднимает PostgreSQL;
4. одноразовый сервис `bootstrap` применяет миграции, загружает 32 товара и
   создаёт демо-пользователя;
5. запускает API и nginx.

Приложение: <http://localhost:8080>

Демо-логин и пароль:

```bash
make demo-password
# пользователь по умолчанию: demo
```

Пароль генерируется случайно и хранится в `.env` (файл исключён из Git). Чтобы
задать свой пароль:

```bash
make env
# отредактируйте SEED_PASSWORD в .env
make reset && make up
```

`make reset` удаляет все данные, поэтому новый пароль применяется только к
пересозданной базе.

### Переменные окружения

`make up` создаёт `.env` из `.env.example`. Значения можно изменить в `.env`:

| Переменная             | По умолчанию | Назначение                          |
| ---------------------- | ------------ | ----------------------------------- |
| `APP_PORT`             | `8080`       | Порт nginx на хосте                 |
| `SEED_USERNAME`        | `demo`       | Логин демо-пользователя             |
| `POSTGRES_PASSWORD`    | генерируется | Пароль суперпользователя PostgreSQL |
| `DB_MIGRATOR_PASSWORD` | генерируется | Пароль роли миграций                |
| `DB_PASSWORD`          | генерируется | Пароль роли приложения              |
| `SEED_PASSWORD`        | генерируется | Пароль демо-пользователя            |
| `COOKIE_SECURE`        | `false`      | `true` при работе за HTTPS          |
| `SESSION_TTL`          | `12h`        | Время жизни сессии                  |
| `LOGIN_RATE_LIMIT`     | `8`          | Лимит попыток входа в минуту на IP  |
| `LOG_LEVEL`            | `info`       | `debug`, `info`, `warn`, `error`    |

Пароли хранятся только в `.env` и передаются контейнерам через переменные
окружения. `.env` исключён из Git и Docker build context, создаётся с правами
`0600`.

## API

Префикс: `/api/v1`.

| Метод  | Маршрут                  | Доступ                             | Назначение                              |
| ------ | ------------------------ | ---------------------------------- | --------------------------------------- |
| `GET`  | `/health/live`           | public                             | Проверка процесса                       |
| `GET`  | `/health/ready`          | public                             | Проверка подключения к БД               |
| `GET`  | `/api/v1/auth/csrf`      | public                             | Выдать CSRF-токен и cookie              |
| `POST` | `/api/v1/auth/login`     | public                             | Вход                                    |
| `GET`  | `/api/v1/showcase`       | public                             | Хиты и новинки для главной              |
| `GET`  | `/api/v1/auth/me`        | session                            | Текущий пользователь                    |
| `POST` | `/api/v1/auth/logout`    | session                            | Выход                                   |
| `GET`  | `/api/v1/goods`          | session                            | Каталог: фильтры, сортировка, пагинация |
| `GET`  | `/api/v1/goods/:id`      | session                            | Карточка товара                         |
| `GET`  | `/api/v1/catalog/facets` | session                            | Доступные категории, цвета и цены       |
| `GET`  | `/api/v1/orders`         | session                            | История заказов                         |
| `GET`  | `/api/v1/orders/:number` | session                            | Подробности заказа                      |
| `POST` | `/api/v1/orders`         | session + CSRF + `Idempotency-Key` | Создать заказ                           |

Пример каталога:

```text
GET /api/v1/goods?category=Смартфоны&color=Черный&price_min=1000000&price_max=5000000&sort=price&order=asc&page=1&page_size=9
```

Деньги во всех запросах и ответах передаются в копейках целыми числами. Полный
контракт: [`docs/openapi.yaml`](docs/openapi.yaml).

Ошибки имеют единый формат:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Проверьте данные заказа",
    "fields": {"phone": "Введите корректный номер телефона"},
    "requestId": "8f2c1d"
  }
}
```

### Защита запросов

- Сессия: cookie `gh_session`, `HttpOnly`, `SameSite=Lax`, при HTTPS — `Secure`.
- CSRF: double-submit cookie `gh_csrf` + заголовок `X-CSRF-Token` для `POST`.
- Создание заказа: обязательный `Idempotency-Key` (8–128 символов
  `[A-Za-z0-9_-]`). Повторный запрос возвращает существующий заказ и HTTP 200
  вместо создания дубля. При неизвестном результате форма сохраняет запрос в
  `localStorage` и предлагает повторить именно его, в том числе после
  перезагрузки страницы. До завершения повтора новый заказ заблокирован; данные
  контакта удаляются из хранилища после подтверждения или окончательного отказа
  сервера.
- Сервер не доверяет ценам клиента: стоимость и состав позиций пересчитываются
  по PostgreSQL в транзакции.

## База данных и миграции

Роли PostgreSQL разделены:

| Роль                 | Права                                             |
| -------------------- | ------------------------------------------------- |
| `postgres`           | Только инициализация кластера и создание ролей    |
| `gadgethub_migrator` | DDL, миграции, seed                               |
| `gadgethub_app`      | `SELECT/INSERT/UPDATE/DELETE` на таблицы, без DDL |

Миграции — обычные SQL-файлы с маркерами `-- +migrate Up` / `-- +migrate Down`:

```bash
docker compose run --rm bootstrap migrate up
docker compose run --rm bootstrap migrate down
docker compose run --rm bootstrap seed
```

`backend/seed/goods.json` — точная копия исходного файла задания. Дополнительные
демонстрационные данные товаров хранятся отдельно в `backend/seed/details.json`
и объединяются с оригинальными названиями при загрузке.

Транзакция заказа фиксирует снимок названия, изображения и цены каждой позиции.
Изменение каталога не меняет уже оформленные заказы.

При наличии настроенного `.env` приложение можно также запустить напрямую:
`docker compose up -d --build --wait`.

## Тесты и проверки

```bash
make test    # Go unit-тесты + Vitest
make e2e     # Playwright против запущенного стека; нужен Chrome
make config  # проверка compose.yaml
```

E2E-сценарии проверяют:

- редирект защищённых маршрутов на `/login`;
- вход и выход;
- загрузку каталога (9 карточек);
- фильтр по категории;
- модальную карточку товара;
- добавление в корзину;
- клиентскую валидацию телефона и e-mail;
- оформление заказа;
- появление заказа в истории.

При первом запуске Playwright использует установленный Google Chrome
(`channel: chrome`). Для другого браузера задайте `GH_BROWSER_CHANNEL`, например
`chromium` после `npx playwright install chromium`.

## Структура проекта

```text
coursework/
├── task/                     исходные материалы, не изменяются
├── backend/
│   ├── cmd/server/           HTTP API
│   ├── cmd/manage/           migrate / seed / bootstrap
│   ├── internal/config/      конфигурация из переменных окружения
│   ├── internal/domain/      модели
│   ├── internal/httpapi/     Gin-роутер, middleware, handlers
│   ├── internal/security/    Argon2id, токены, rate limiting
│   ├── internal/service/     бизнес-валидация
│   ├── internal/store/       SQL-репозиторий
│   ├── migrations/           sql-migrate
│   └── seed/                 исходный goods.json и дополнительные данные товаров
├── frontend/
│   ├── public/               изображения, иконки, шрифт Rubik, баннер
│   ├── src/components/
│   ├── src/pages/
│   ├── src/lib/
│   ├── src/styles/
│   └── tests/e2e/            Playwright
├── deploy/
│   ├── docker/               Dockerfile backend/frontend
│   ├── nginx/                nginx.conf, default.conf, proxy snippet
│   └── postgres/             инициализация ролей
├── docs/                     архитектура, требования, безопасность, OpenAPI
├── .env.example
├── compose.yaml
└── Makefile
```

## Безопасность контейнеров

- `read_only: true` для всех долгоживущих контейнеров.
- `cap_drop: [ALL]`; PostgreSQL получает только необходимые capabilities.
- `no-new-privileges: true`.
- Backend работает от UID 65532 в минимальном alpine-образе.
- Nginx — unprivileged-образ, слушает 8080.
- Ограничены CPU, память, PID и размер логов.
- Healthchecks для БД, backend и nginx. Backend проверяется через busybox `wget`
  из alpine-образа, который запрашивает `/health/ready`.
- Пароли хранятся в `.env` (права `0600`), не попадают в образы и Git.
- nginx добавляет CSP, `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`, ограничивает частоту входа и скрывает
  версию.

## Документация

- [`docs/openapi.yaml`](docs/openapi.yaml) — OpenAPI 3.1.
