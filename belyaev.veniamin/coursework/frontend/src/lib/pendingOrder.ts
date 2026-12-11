import type {CheckoutPayload} from '../types';

export interface PendingOrder {
  key: string;
  payload: CheckoutPayload;
}

function storageKey(userId: number): string {
  return `gadgethub.pending-order.v1.${userId}`;
}

export function loadPendingOrder(userId: number): PendingOrder | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) {
      return null;
    }
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') {
      return null;
    }
    const pending = value as PendingOrder;
    if (
      typeof pending.key !== 'string' ||
      !/^[A-Za-z0-9_-]{8,128}$/.test(pending.key) ||
      !pending.payload ||
      !Array.isArray(pending.payload.items) ||
      pending.payload.items.length === 0 ||
      !pending.payload.items.every(
        (item) =>
          Number.isInteger(item.goodId) &&
          item.goodId > 0 &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0 &&
          item.quantity <= 99,
      ) ||
      typeof pending.payload.phone !== 'string' ||
      typeof pending.payload.email !== 'string' ||
      typeof pending.payload.address !== 'string' ||
      typeof pending.payload.packaging !== 'boolean' ||
      !['pickup', 'delivery'].includes(pending.payload.delivery) ||
      !['card', 'cash'].includes(pending.payload.payment)
    ) {
      return null;
    }
    return pending;
  } catch {
    return null;
  }
}

// Do not send an order if it cannot be persisted: otherwise an interrupted
// response could not be retried safely after reloading the page.
export function savePendingOrder(userId: number, pending: PendingOrder): void {
  localStorage.setItem(storageKey(userId), JSON.stringify(pending));
}

export function clearPendingOrder(userId: number): void {
  localStorage.removeItem(storageKey(userId));
}
