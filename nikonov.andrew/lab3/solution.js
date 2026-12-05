export function rotateArray(arr, steps){
  if (steps == 0) return [];
  let actualSteps = steps % arr.length;
  let result = Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    let newIndex = (i + actualSteps) % arr.length; 
    result[newIndex] = arr[i];
  }
  return result;
};
