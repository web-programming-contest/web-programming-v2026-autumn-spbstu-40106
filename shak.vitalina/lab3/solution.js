export function findEquilibriumIndex(arr) {
  let totalSum = arr.reduce((sum, num) => sum + num, 0);
  let leftSum = 0;

  for (let i = 0; i < arr.length; i++) {
    // Вычисляем сумму элементов справа
    totalSum -= arr[i];

    // Проверяем равенство сумм
    if (leftSum === totalSum) {
      return i;
    }

    // Обновляем сумму элементов слева
    leftSum += arr[i];
  }

  return -1;
}
