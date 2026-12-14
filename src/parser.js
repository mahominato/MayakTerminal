"use strict";

// Ошибка, которую мы ждём и показываем пользователю (нет файла, не та кавычка).
// Отдельный класс нужен, чтобы не перепутать её с настоящей поломкой в коде.
class ShellError extends Error {}

// Превращает строку в { command, args }. Для пустого ввода command === "".
function parseInput(line) {
  const words = [];
  let word = "";
  let inWord = false; // слово началось? Нужно, чтобы "" стало пустым аргументом
  let quote = null; // какая кавычка сейчас открыта: ", ' или null

  for (const char of line) {
    if (quote) {
      if (char === quote) quote = null;
      else word += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      inWord = true;
    } else if (/\s/.test(char)) {
      if (inWord) words.push(word);
      word = "";
      inWord = false;
    } else {
      word += char;
      inWord = true;
    }
  }

  if (quote) throw new ShellError(`не закрыта кавычка ${quote}`);
  if (inWord) words.push(word);

  return { command: words[0] ?? "", args: words.slice(1) };
}
