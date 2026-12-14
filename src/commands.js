"use strict";

// Каждая команда получает аргументы и состояние терминала (shell) и возвращает
// строки для показа. Страницу команды не трогают: если нужно что-то сделать с
// экраном, они возвращают effect, а выполняет его screen.js.
//
// shell = { fs, cwd, history, lampLit }

const MAX_CHARS = 10_000;
const MAX_LINES = 500;
const MAX_HORN = 1_000_000;
const THEMES = ["night", "dawn", "retro"];

// Текст -> строки вывода. kind — вид строки, по нему экран выбирает цвет.
function toLines(text, kind = "text") {
  return text.split("\n").map((line) => ({ text: line, kind }));
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

// Для команд, которым нужен хотя бы один путь.
function requirePaths(args, usage) {
  if (args.length === 0) throw new ShellError(`нужен аргумент. Пример: ${usage}`);
  const option = args.find((arg) => arg.startsWith("-"));
  if (option) throw new ShellError(`неизвестный параметр ${option}`);
}

const COMMANDS = {
  help: {
    about: "список команд",
    run() {
      const rows = Object.entries(COMMANDS)
        .filter(([, command]) => command.about)
        .map(([name, command]) => `  ${name.padEnd(9)}${command.about}`);
      return { lines: toLines(rows.join("\n")) };
    },
  },

  ls: {
    about: "что лежит в папке (ls -a покажет и скрытое)",
    run(args, shell) {
      const showHidden = args.includes("-a");
      const paths = args.filter((arg) => arg !== "-a");
      const option = paths.find((path) => path.startsWith("-"));
      if (option) throw new ShellError(`неизвестный параметр ${option}`);
      if (paths.length > 1) throw new ShellError("можно указать только одну папку");

      const items = shell.fs.list(shell.cwd, paths[0]);
      // Если скрытый файл назвали прямо (ls .recipe.txt), его тоже показываем.
      const visible = items.filter(
        (item) => showHidden || item.name === paths[0] || !item.name.startsWith(".")
      );
      return {
        lines: visible.map((item) =>
          item.type === "dir"
            ? { text: `${item.name}/`, kind: "dir" }
            : { text: item.name, kind: "text" }
        ),
      };
    },
  },

  cd: {
    about: "перейти в папку (cd .. на уровень вверх)",
    run(args, shell) {
      if (args.length > 1) {
        throw new ShellError('слишком много аргументов. Имя с пробелом бери в кавычки: cd "lamp room"');
      }
      shell.cwd = shell.fs.changeDir(shell.cwd, args[0] ?? "/home");
      return { lines: [] };
    },
  },

  pwd: {
    about: "в какой я папке",
    run(args, shell) {
      return { lines: toLines(shell.cwd) };
    },
  },

  cat: {
    about: "прочитать файл",
    run(args, shell) {
      requirePaths(args, "cat start.txt");
      return { lines: args.flatMap((path) => toLines(shell.fs.read(shell.cwd, path))) };
    },
  },

  mkdir: {
    about: "создать папку",
    run(args, shell) {
      requirePaths(args, 'mkdir "my folder"');
      for (const path of args) shell.fs.makeDir(shell.cwd, path);
      return { lines: [] };
    },
  },

  touch: {
    about: "создать пустой файл",
    run(args, shell) {
      requirePaths(args, "touch note.txt");
      for (const path of args) shell.fs.touch(shell.cwd, path);
      return { lines: [] };
    },
  },

  echo: {
    about: "напечатать текст",
    run(args) {
      return { lines: toLines(args.join(" ")) };
    },
  },

  clear: {
    about: "очистить экран",
    run() {
      return { lines: [], effect: { type: "clear" } };
    },
  },

  history: {
    about: "прошлые команды",
    run(args, shell) {
      const rows = shell.history.items.map(
        (line, index) => `${String(index + 1).padStart(4)}  ${line}`
      );
      return { lines: toLines(rows.join("\n")) };
    },
  },

  light: {
    about: "зажечь лампу, нужен код",
    run(args, shell) {
      if (shell.lampLit) return { lines: toLines("Лампа уже горит.") };
      if (args.length === 0) {
        throw new ShellError("нужен код из трёх чисел. С чего начать: cat /home/start.txt");
      }
      if (args.join(" ") !== LAMP_CODE) {
        throw new ShellError("щелчок, темнота. Код не подошёл, проверь числа и порядок");
      }

      shell.lampLit = true;
      shell.fs.find("/home").children.set("letter.txt", { type: "file", content: THANKS_LETTER });
      return {
        lines: toLines(
          "Лампа гудит, моргает и загорается.\n" +
            "Луч уходит в море, и «Чайка-2» поворачивает от скал.\n\n" +
            "Тебе пришло письмо: cat /home/letter.txt",
          "good"
        ),
        effect: { type: "lamp" },
      };
    },
  },

  answer: {
    about: "ответить на загадку, если найдёшь её",
    run(args, shell) {
      if (args.length === 0) throw new ShellError("напиши ответ после команды: answer слово");
      const answer = args.join(" ").toLowerCase();
      if (!RIDDLE_ANSWERS.includes(answer)) {
        throw new ShellError("из глубины поднялись пузыри. Кажется, это значит «нет»");
      }

      shell.fs.find("/sea/deep").children.set("treasure.txt", { type: "file", content: TREASURE });
      return {
        lines: toLines("Кракен доволен и поднимает со дна сундук.\nОткрой его: cat /sea/deep/treasure.txt", "good"),
      };
    },
  },

  gull: {
    about: "чайка повторит за тобой (gull привет)",
    run(args) {
      const text = args.join(" ") || "Картошка есть?";
      const border = "-".repeat(text.length + 2);
      return {
        lines: toLines(
          ` ${border}\n< ${text} >\n ${border}\n   \\\n    \\   __\n        (o )>\n  ______/ /\n  \\_____/\n     | |`
        ),
      };
    },
  },

  fortune: {
    about: "мудрость смотрителя",
    run() {
      return { lines: toLines(pickRandom(FORTUNES)) };
    },
  },

  joke: {
    about: "плохой анекдот",
    run() {
      return { lines: toLines(pickRandom(JOKES)) };
    },
  },

  coffee: {
    about: "сварить кофе",
    run() {
      return { lines: toLines("    ) )\n   ( (\n  ......\n  |    |]\n  \\____/\n\nПоследняя ложка. Запиши в shopping.txt.") };
    },
  },

  horn: {
    about: "туманный горн (horn 50 погудит дольше)",
    run(args) {
      const length = Number(args[0] ?? 12);
      if (!Number.isInteger(length) || length < 1 || length > MAX_HORN) {
        throw new ShellError(`нужно целое число от 1 до ${MAX_HORN}`);
      }
      return { lines: toLines("У".repeat(length)) };
    },
  },

  theme: {
    about: `сменить цвета: ${THEMES.join(", ")}`,
    run(args) {
      if (!THEMES.includes(args[0])) {
        throw new ShellError(`есть темы: ${THEMES.join(", ")}. Пример: theme dawn`);
      }
      return { lines: [], effect: { type: "theme", value: args[0] } };
    },
  },

  // Пасхалки: без about, поэтому help о них молчит.
  rm: {
    run() {
      throw new ShellError("на маяке ничего не выбрасывают");
    },
  },
  sudo: {
    run() {
      throw new ShellError("главнее смотрителя здесь только чайка");
    },
  },
};

// Команды, которые предлагает Tab.
const COMMAND_NAMES = Object.keys(COMMANDS).filter((name) => COMMANDS[name].about);

// Обрезает слишком большой вывод, чтобы страница не зависла.
function limitOutput(lines) {
  const result = [];
  let left = MAX_CHARS;

  for (const line of lines) {
    if (result.length === MAX_LINES || left <= 0) {
      result.push({ text: "… вывод обрезан, он слишком длинный", kind: "muted" });
      break;
    }
    if (line.text.length > left) {
      result.push({ ...line, text: line.text.slice(0, left) });
      result.push({ text: "… вывод обрезан, он слишком длинный", kind: "muted" });
      break;
    }
    result.push(line);
    left -= line.text.length;
  }
  return result;
}

// Выполняет одну введённую строку. Возвращает { lines, effect }.
function execute(line, shell) {
  shell.history.add(line);
  let command = "";

  try {
    const input = parseInput(line);
    command = input.command;
    if (command === "") return { lines: [] };

    // hasOwn, чтобы слово "constructor" не нашлось как команда
    if (!Object.hasOwn(COMMANDS, command)) {
      throw new ShellError("нет такой команды. Список команд: help");
    }
    const result = COMMANDS[command].run(input.args, shell);
    return { ...result, lines: limitOutput(result.lines) };
  } catch (error) {
    if (!(error instanceof ShellError)) throw error; // поломка в коде, не прячем
    const prefix = command ? `${command}: ` : "";
    return { lines: limitOutput(toLines(prefix + error.message, "error")) };
  }
}
