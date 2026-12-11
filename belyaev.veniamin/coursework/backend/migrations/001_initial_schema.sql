-- +migrate Up

CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    username      TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT users_username_length CHECK (char_length(username) BETWEEN 1 AND 64)
);
CREATE UNIQUE INDEX users_username_lower_uniq ON users (lower(username));

CREATE TABLE sessions (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash BYTEA NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX sessions_expires_at_idx ON sessions (expires_at);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

CREATE TABLE goods (
    id             BIGSERIAL PRIMARY KEY,
    name           TEXT NOT NULL,
    description    TEXT NOT NULL DEFAULT '',
    price_kopecks  BIGINT NOT NULL,
    category       TEXT NOT NULL,
    color          TEXT NOT NULL,
    rating         REAL NOT NULL DEFAULT 0,
    is_new         BOOLEAN NOT NULL DEFAULT false,
    is_hit         BOOLEAN NOT NULL DEFAULT false,
    popularity     INTEGER NOT NULL DEFAULT 0,
    released_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    image_path     TEXT NOT NULL,
    specs          JSONB NOT NULL DEFAULT '{}'::jsonb,
    CONSTRAINT goods_price_positive CHECK (price_kopecks > 0),
    CONSTRAINT goods_rating_range CHECK (rating >= 0 AND rating <= 5),
    CONSTRAINT goods_popularity_nonnegative CHECK (popularity >= 0)
);
CREATE INDEX goods_category_idx ON goods (category);
CREATE INDEX goods_color_idx ON goods (color);
CREATE INDEX goods_price_idx ON goods (price_kopecks);
CREATE INDEX goods_released_at_idx ON goods (released_at DESC);
CREATE INDEX goods_popularity_idx ON goods (popularity DESC);
CREATE INDEX goods_hit_idx ON goods (is_hit) WHERE is_hit;
CREATE INDEX goods_new_idx ON goods (is_new) WHERE is_new;

CREATE TABLE orders (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    phone           TEXT NOT NULL,
    email           TEXT,
    delivery_method TEXT NOT NULL,
    address         TEXT,
    payment_method  TEXT NOT NULL,
    packaging       BOOLEAN NOT NULL DEFAULT false,
    total_kopecks   BIGINT NOT NULL,
    idempotency_key TEXT NOT NULL,
    CONSTRAINT orders_delivery_check CHECK (delivery_method IN ('pickup', 'delivery')),
    CONSTRAINT orders_payment_check CHECK (payment_method IN ('card', 'cash')),
    CONSTRAINT orders_total_positive CHECK (total_kopecks > 0),
    CONSTRAINT orders_phone_length CHECK (char_length(phone) BETWEEN 5 AND 32),
    CONSTRAINT orders_address_check CHECK (
        (delivery_method = 'pickup' AND address IS NULL) OR
        (delivery_method = 'delivery' AND address IS NOT NULL AND char_length(address) BETWEEN 1 AND 500)
    ),
    CONSTRAINT orders_idempotency_key_length CHECK (char_length(idempotency_key) BETWEEN 8 AND 128),
    CONSTRAINT orders_user_idempotency_uniq UNIQUE (user_id, idempotency_key)
);
CREATE INDEX orders_user_created_idx ON orders (user_id, created_at DESC);

CREATE TABLE order_items (
    id                  BIGSERIAL PRIMARY KEY,
    order_id            BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    good_id             BIGINT REFERENCES goods(id) ON DELETE SET NULL,
    good_name           TEXT NOT NULL,
    image_path          TEXT NOT NULL,
    unit_price_kopecks  BIGINT NOT NULL,
    quantity            INTEGER NOT NULL,
    line_total_kopecks  BIGINT NOT NULL,
    CONSTRAINT order_items_quantity_check CHECK (quantity BETWEEN 1 AND 99),
    CONSTRAINT order_items_price_check CHECK (unit_price_kopecks > 0 AND line_total_kopecks > 0)
);
CREATE INDEX order_items_order_id_idx ON order_items (order_id);
CREATE INDEX order_items_good_id_idx ON order_items (good_id);

-- +migrate Down
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS goods;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS users;
