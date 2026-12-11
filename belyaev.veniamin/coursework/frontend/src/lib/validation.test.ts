import {describe, expect, it} from 'vitest';
import {validateEmail, validatePhone} from './validation';

describe('validatePhone', () => {
  it('accepts common Russian and international formats', () => {
    expect(validatePhone('+7 (999) 123-45-67')).toBe('');
    expect(validatePhone('8 999 123-45-67')).toBe('');
    expect(validatePhone('+44 20 7946 0958')).toBe('');
  });

  it('reports empty and malformed numbers', () => {
    expect(validatePhone('')).toBe('Укажите номер телефона');
    expect(validatePhone('abc')).toBe('Введите корректный номер телефона');
    expect(validatePhone('+7 999 123')).toBe(
      'Введите корректный номер телефона',
    );
    expect(validatePhone('++7 999 123-45-67')).toBe(
      'Введите корректный номер телефона',
    );
    expect(validatePhone('+7 (999 123-45-67')).toBe(
      'Введите корректный номер телефона',
    );
  });
});

describe('validateEmail', () => {
  it('accepts a valid address and an empty optional value', () => {
    expect(validateEmail('')).toBe('');
    expect(validateEmail('buyer@example.ru')).toBe('');
    expect(validateEmail('first.last+tag@sub.example.com')).toBe('');
  });

  it('rejects malformed addresses', () => {
    expect(validateEmail('not-an-email')).toBe('Введите корректный e-mail');
    expect(validateEmail('buyer@example')).toBe('Введите корректный e-mail');
    expect(validateEmail('buyer..name@example.ru')).toBe(
      'Введите корректный e-mail',
    );
    expect(validateEmail('buyer@-example.ru')).toBe(
      'Введите корректный e-mail',
    );
    expect(validateEmail('buyer@example..ru')).toBe(
      'Введите корректный e-mail',
    );
    expect(validateEmail('buyer@example.c')).toBe('Введите корректный e-mail');
    expect(validateEmail('buyer @example.ru')).toBe(
      'Введите корректный e-mail',
    );
  });
});
