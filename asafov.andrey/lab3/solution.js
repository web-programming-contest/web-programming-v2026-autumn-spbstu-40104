export function zipArrays(...arrays) {
  if (arrays.length === 0) {
    return [];
  }

  for (const item of arrays) {
    if (!Array.isArray(item)) {
      throw new TypeError('Все аргументы должны быть массивами');
    }
  }

  const minLength = Math.min(...arrays.map((arr) => arr.length));
  const result = [];

  for (let i = 0; i < minLength; i += 1) {
    const tuple = [];
    for (let j = 0; j < arrays.length; j += 1) {
      tuple.push(arrays[j][i]);
    }
    result.push(tuple);
  }

  return result;
}
