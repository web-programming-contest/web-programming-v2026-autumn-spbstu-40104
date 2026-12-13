export function rgbToHex(rgb) {
  const match = rgb.match(
    /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/,
  );

  if (!match) {
    throw new Error('Incorrect RGB');
  }

  const values = match.slice(1).map(Number);

  if (!values.every((x) => Number.isInteger(x) && x >= 0 && x <= 255)) {
    throw new Error('Only from 0 to 255');
  }

  const hex = values
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();

  return `#${hex}`;
}
