import {beforeEach, describe, expect, it} from 'vitest';
import {CART_STORAGE_KEY, loadCart, parseCart, saveCart} from './cartStorage';

describe('cart storage', () => {
  beforeEach(() => localStorage.clear());

  it('ignores malformed and invalid quantities', () => {
    expect(parseCart('nope')).toEqual({});
    expect(parseCart('{"1": 0, "2": -2, "3": 2.8, "4": 4}')).toEqual({
      3: 2,
      4: 4,
    });
  });

  it('keeps carts isolated by user', () => {
    saveCart('alice', {1: 2, 3: 1});
    saveCart('bob', {2: 4});
    expect(loadCart('alice')).toEqual({1: 2, 3: 1});
    expect(loadCart('bob')).toEqual({2: 4});
    expect(
      JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '{}'),
    ).toHaveProperty('alice');
  });
});
