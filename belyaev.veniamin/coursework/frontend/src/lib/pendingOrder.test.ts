import {beforeEach, describe, expect, it} from 'vitest';
import {
  clearPendingOrder,
  loadPendingOrder,
  savePendingOrder,
} from './pendingOrder';

const attempt = {
  key: 'order-test-123',
  payload: {
    items: [{goodId: 1, quantity: 2}],
    phone: '+79991234567',
    email: '',
    delivery: 'pickup' as const,
    address: '',
    payment: 'card' as const,
    packaging: false,
  },
};

describe('pending order', () => {
  beforeEach(() => localStorage.clear());

  it('preserves the exact request per user until it is cleared', () => {
    savePendingOrder(1, attempt);
    expect(loadPendingOrder(1)).toEqual(attempt);
    expect(loadPendingOrder(2)).toBeNull();
    clearPendingOrder(1);
    expect(loadPendingOrder(1)).toBeNull();
  });

  it('does not retry malformed data', () => {
    localStorage.setItem('gadgethub.pending-order.v1.1', '{');
    expect(loadPendingOrder(1)).toBeNull();
    localStorage.setItem(
      'gadgethub.pending-order.v1.1',
      JSON.stringify({
        ...attempt,
        payload: {...attempt.payload, items: [{goodId: 1, quantity: 100}]},
      }),
    );
    expect(loadPendingOrder(1)).toBeNull();
  });
});
