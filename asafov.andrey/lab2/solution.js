export function formatPhoneNumber(phoneStr) {
  if (typeof phoneStr !== 'string') {
    throw new TypeError('Аргумент phoneStr должен быть строкой');
  }

  const digits = phoneStr.replace(/\D/g, '');
  let subscriber = digits;

  if (
    digits.length === 11 &&
    (digits.startsWith('7') || digits.startsWith('8'))
  ) {
    subscriber = digits.slice(1);
  } else if (digits.length !== 10) {
    throw new Error('Некорректный номер телефона');
  }

  const area = subscriber.slice(0, 3);
  const middle = subscriber.slice(3, 6);
  const pair1 = subscriber.slice(6, 8);
  const pair2 = subscriber.slice(8, 10);

  return `+7 (${area}) ${middle}-${pair1}-${pair2}`;
}
