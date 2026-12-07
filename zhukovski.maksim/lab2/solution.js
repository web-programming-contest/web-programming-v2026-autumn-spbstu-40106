export function isPangram(text) {
  if (typeof text !== 'string') {
    throw new TypeError('Ожидается строка');
  }

  const lettersInText = new Set(text.toLowerCase());
  return [...'abcdefghijklmnopqrstuvwxyz'].every((letter) =>
    lettersInText.has(letter),
  );
}
