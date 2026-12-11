const priceFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function formatPrice(kopecks: number): string {
  return `${priceFormatter.format(Math.round(kopecks / 100))} ₽`;
}

export function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
}

export function plural(count: number, forms: [string, string, string]): string {
  const abs = Math.abs(count) % 100;
  const tail = abs % 10;
  if (abs > 10 && abs < 20) {
    return forms[2];
  }
  if (tail > 1 && tail < 5) {
    return forms[1];
  }
  if (tail === 1) {
    return forms[0];
  }
  return forms[2];
}

export function itemCountLabel(count: number): string {
  return `${count} ${plural(count, ['товар', 'товара', 'товаров'])}`;
}

export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(99, Math.max(0, Math.trunc(value)));
}

export function classNames(
  ...values: Array<string | false | null | undefined>
): string {
  return values.filter(Boolean).join(' ');
}
