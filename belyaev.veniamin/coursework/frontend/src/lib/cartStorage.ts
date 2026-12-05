import {clampQuantity} from './format';

export const CART_STORAGE_KEY = 'gadgethub.cart.v1';

export type CartItems = Record<number, number>;
type StoredCarts = Record<string, Record<string, number>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseCart(raw: string | null): CartItems {
  if (!raw) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return {};
    }
    const result: CartItems = {};
    for (const [key, value] of Object.entries(parsed)) {
      const id = Number(key);
      const quantity = clampQuantity(Number(value));
      if (Number.isInteger(id) && id > 0 && quantity > 0) {
        result[id] = quantity;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function readAll(): StoredCarts {
  if (typeof localStorage === 'undefined') {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(CART_STORAGE_KEY) ?? '{}',
    );
    if (!isRecord(parsed)) {
      return {};
    }
    const carts: StoredCarts = {};
    for (const [user, cart] of Object.entries(parsed)) {
      if (isRecord(cart)) {
        carts[user] = Object.fromEntries(
          Object.entries(cart).map(([id, qty]) => [
            id,
            clampQuantity(Number(qty)),
          ]),
        );
      }
    }
    return carts;
  } catch {
    return {};
  }
}

function writeAll(carts: StoredCarts): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(carts));
}

export function loadCart(user: string | null): CartItems {
  const carts = readAll();
  return parseCart(JSON.stringify(carts[user ?? 'guest'] ?? {}));
}

export function saveCart(user: string | null, items: CartItems): void {
  const carts = readAll();
  const key = user ?? 'guest';
  if (Object.keys(items).length === 0) {
    delete carts[key];
  } else {
    carts[key] = Object.fromEntries(
      Object.entries(items).map(([id, qty]) => [id, qty]),
    );
  }
  writeAll(carts);
}

export function clearCart(user: string | null): void {
  saveCart(user, {});
}
