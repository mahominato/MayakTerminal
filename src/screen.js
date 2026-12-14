"use strict";

// Единственный файл, который работает со страницей.

const HISTORY_KEY = "mayak-history";
const MAX_ROWS = 1000; // больше строк на экране не держим

const BOOT_LINES = [
  { text: "МАЯК № 7, пульт смотрителя", kind: "good" },
  { text: "генератор ........ работает", kind: "muted" },
  { text: "горн ............. работает", kind: "muted" },
  { text: "чайка ............ на месте", kind: "muted" },
  { text: "лампа ............ НЕ ГОРИТ", kind: "error" },
  { text: "", kind: "text" },
  { text: "С чего начать: cat start.txt", kind: "text" },
  { text: "Все команды:   help", kind: "text" },
  { text: "", kind: "text" },
];

// localStorage может быть запрещён, переполнен или испорчен. Терминал должен
// работать и без него, поэтому здесь ошибки не мешают.
function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(saved) ? saved.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function saveHistory(items) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    // не сохранилось: история проживёт до обновления страницы
  }
}

function startTerminal() {
  const output = document.getElementById("output");
  const form = document.getElementById("form");
  const promptLabel = document.getElementById("prompt");
  const input = document.getElementById("input");

  const shell = {
    fs: new VirtualFS(WORLD),
    cwd: "/home",
    history: new CommandHistory(loadHistory()),
    lampLit: false,
  };

  const promptText = () => `keeper@mayak:${shell.cwd}$`;

  function showLines(lines) {
    for (const line of lines) {
      const row = document.createElement("div");
      row.className = `line ${line.kind}`;
      row.textContent = line.text; // именно textContent: HTML останется текстом
      output.append(row);
    }
    while (output.childElementCount > MAX_ROWS) output.firstElementChild.remove();
    window.scrollTo(0, document.documentElement.scrollHeight);
  }

  function setInput(text) {
    input.value = text;
    input.setSelectionRange(text.length, text.length); // курсор в конец
  }

  function applyEffect(effect) {
    if (effect.type === "clear") output.replaceChildren();
    if (effect.type === "theme") document.body.dataset.theme = effect.value;
    if (effect.type === "lamp") document.body.classList.add("lit");
  }

  function runLine(line) {
    showLines(limitOutput([{ text: `${promptText()} ${line}`, kind: "command" }]));
    const result = execute(line, shell);
    saveHistory(shell.history.items);
    if (result.effect) applyEffect(result.effect);
    promptLabel.textContent = promptText();
    setInput("");
    showLines(result.lines);
  }

  function completeInput() {
    const result = complete(input.value, COMMAND_NAMES, shell.fs, shell.cwd);
    if (result.options.length > 0 && result.line === input.value) {
      showLines(limitOutput([{ text: result.options.join("   "), kind: "muted" }]));
    }
    setInput(result.line);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault(); // иначе браузер перезагрузит страницу
    runLine(input.value);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setInput(shell.history.previous(input.value));
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setInput(shell.history.next(input.value));
    } else if (event.key === "Tab" && !event.shiftKey && input.value !== "") {
      event.preventDefault();
      completeInput();
    } else if (event.ctrlKey && event.code === "KeyL") {
      event.preventDefault();
      applyEffect({ type: "clear" });
    }
  });

  // Щелчок в любом месте возвращает в строку ввода, если не выделяли текст.
  document.addEventListener("click", () => {
    if (window.getSelection().toString() === "") input.focus();
  });

  // Запуск: строки появляются по одной, потом открывается ввод.
  async function boot() {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const line of BOOT_LINES) {
      showLines([line]);
      if (!calm) await new Promise((resolve) => setTimeout(resolve, 110));
    }
    promptLabel.textContent = promptText();
    form.hidden = false;
    input.focus();
  }

  boot();
}

startTerminal();
