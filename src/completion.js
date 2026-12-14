"use strict";

// Где начинается слово, которое дописывает пользователь, и что в нём без кавычек.
function lastWord(line) {
  let start = 0;
  let value = "";
  let quote = null;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quote) {
      if (char === quote) quote = null;
      else value += char;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (/\s/.test(char)) {
      start = i + 1;
      value = "";
    } else {
      value += char;
    }
  }
  return { start, value };
}

// Общее начало нескольких слов: ["docs", "dogs"] -> "do"
function commonStart(words) {
  let result = words[0];
  for (const word of words) {
    while (!word.startsWith(result)) result = result.slice(0, -1);
  }
  return result;
}

// Имя с пробелом или кавычкой нужно взять в кавычки, иначе парсер его разрежет.
function quoteIfNeeded(text) {
  if (!/[\s"']/.test(text)) return text;
  return `"${text.replaceAll('"', `"'"'"`)}"`;
}

// Возвращает новую строку ввода и варианты, если их несколько.
function complete(line, commandNames, fs, cwd) {
  const { start, value } = lastWord(line);
  const isCommand = line.slice(0, start).trim() === "";

  const cut = isCommand ? 0 : value.lastIndexOf("/") + 1;
  const folder = value.slice(0, cut);
  const typed = value.slice(cut);

  let names;
  if (isCommand) {
    names = commandNames;
  } else {
    try {
      names = fs
        .list(cwd, folder || ".")
        .filter((item) => !item.name.startsWith(".") || typed.startsWith("."))
        .map((item) => (item.type === "dir" ? `${item.name}/` : item.name));
    } catch (error) {
      if (!(error instanceof ShellError)) throw error;
      names = []; // такой папки нет, дополнять нечего
    }
  }

  const options = names.filter((name) => name.startsWith(typed));
  if (options.length === 0) return { line, options: [] };

  const word = quoteIfNeeded(folder + commonStart(options));
  // После готовой команды или файла ставим пробел, после папки путь может идти дальше.
  const done = options.length === 1 && !options[0].endsWith("/");
  return {
    line: line.slice(0, start) + word + (done ? " " : ""),
    options: options.length > 1 ? options : [],
  };
}
