import {describe, expect, it} from 'vitest';
import {
  clampQuantity,
  classNames,
  formatPrice,
  itemCountLabel,
  plural,
} from './format';

describe('formatPrice', () => {
  it('converts kopecks to whole rubles', () => {
    expect(formatPrice(99000)).toBe('990 ₽');
    expect(formatPrice(1047000)).toBe('10\u00a0470 ₽');
    expect(formatPrice(99)).toBe('1 ₽');
  });
});

describe('plural and itemCountLabel', () => {
  it('selects Russian noun forms', () => {
    expect(plural(1, ['товар', 'товара', 'товаров'])).toBe('товар');
    expect(plural(2, ['товар', 'товара', 'товаров'])).toBe('товара');
    expect(plural(5, ['товар', 'товара', 'товаров'])).toBe('товаров');
    expect(plural(11, ['товар', 'товара', 'товаров'])).toBe('товаров');
    expect(plural(21, ['товар', 'товара', 'товаров'])).toBe('товар');
  });

  it('formats item counts', () => {
    expect(itemCountLabel(1)).toBe('1 товар');
    expect(itemCountLabel(22)).toBe('22 товара');
    expect(itemCountLabel(25)).toBe('25 товаров');
  });
});

describe('cart helpers', () => {
  it('clamps quantity to the supported range', () => {
    expect(clampQuantity(-4)).toBe(0);
    expect(clampQuantity(3.9)).toBe(3);
    expect(clampQuantity(100)).toBe(99);
    expect(clampQuantity(Number.NaN)).toBe(0);
  });

  it('joins truthy class names', () => {
    expect(classNames('a', false, null, 'b', undefined, '')).toBe('a b');
  });
});
