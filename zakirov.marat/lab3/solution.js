export function slidingWindowSums(arr, k) {
  if (!Array.isArray(arr)) {
    throw new TypeError('First argument is array');
  }

  if (!Number.isInteger(k) || k <= 0) {
    throw new RangeError('Window size greater than zero');
  }

  if (!arr.every(Number.isFinite)) {
    throw new TypeError('The array must contain finite numbers');
  }

  if (arr.length === 0 || k > arr.length) {
    return [];
  }

  const result = [];
  let sum = 0;

  for (let i = 0; i < k; i++) {
    sum += arr[i];
  }

  if (!Number.isFinite(sum)) {
    throw new RangeError('Sum calculating overflow');
  }

  result.push(sum);

  for (let i = k; i < arr.length; i++) {
    sum = sum - arr[i - k] + arr[i];

    if (!Number.isFinite(sum)) {
      throw new RangeError('Sum calculating overflow');
    }

    result.push(sum);
  }

  return result;
}
