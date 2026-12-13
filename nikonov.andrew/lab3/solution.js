export function rotateArray(arr, steps) {
  if (arr.length === 0) {
    return [];
  }
  const actualSteps = steps % arr.length;
  if (actualSteps === 0) {
    return arr;
  }
  const result = Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    const newIndex = (i + actualSteps) % arr.length;
    result[newIndex] = arr[i];
  }
  return result;
}
