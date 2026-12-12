export function zipArrays(...arrays) {
  const result = [];
  if (arrays.length === 0) {
    return result;
  } else if (arrays.some((array) => array.length !== arrays[0].length)) {
    throw new Error('Массивы должны быть одинаковой длины');
  }
  for (let i = 0; i < arrays[0].length; i++) {
    result.push(arrays.map((arr) => arr[i]));
  }
  return result;
}
