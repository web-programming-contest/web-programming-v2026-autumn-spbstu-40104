export function formatPhoneNumber(phoneStr) {
  if (typeof phoneStr !== 'string') {
    throw new Error('Введите строку');
  } else if (!/^\d+$/.test(phoneStr)) {
    throw new Error('Введите только цифры');
  } else if (phoneStr.length !== 10) {
    throw new Error('Введите 10 цифр');
  }
  return `+7 (${phoneStr.slice(0, 3)}) ${phoneStr.slice(3, 6)}-${phoneStr.slice(6, 8)}-${phoneStr.slice(8, 10)}`;
}
