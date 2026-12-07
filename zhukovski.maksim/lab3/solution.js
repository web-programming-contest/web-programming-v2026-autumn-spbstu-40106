export function findLongestIncreasingSubsequence(arr) {
  if (
    !Array.isArray(arr) ||
    arr.some((x) => typeof x !== 'number' || !Number.isFinite(x))
  ) {
    throw new TypeError('Ожидается массив конечных чисел');
  }

  // tails[i] — наименьший возможный конец подпоследовательности длины i + 1.
  const tails = [];

  for (const number of arr) {
    let left = 0;
    let right = tails.length;

    // Ищем первый элемент tails, который >= number.
    while (left < right) {
      const middle = Math.floor((left + right) / 2);
      if (tails[middle] < number) {
        left = middle + 1;
      } else {
        right = middle;
      }
    }

    tails[left] = number;
  }

  return tails.length;
}
