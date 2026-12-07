export function countOccurrences(arr) {
  const counts = Object.create(null);

  for (const element of arr) {
    const key = String(element);
    counts[key] = (counts[key] ?? 0) + 1;
  }

  return {...counts};
}
