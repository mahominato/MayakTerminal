"use strict";
require("./load.js");
const test = require("node:test");
const assert = require("node:assert/strict");

const makeShell = () => ({
  fs: new VirtualFS(WORLD),
  cwd: "/home",
  history: new CommandHistory(),
  lampLit: false,
});
const run = (shell, line) => execute(line, shell).lines.map((l) => l.text).join("\n");

test("все команды первого уровня есть в help", () => {
  const help = run(makeShell(), "help");
  for (const name of ["help", "ls", "cd", "pwd", "cat", "mkdir", "touch", "echo", "clear", "history"]) {
    assert.match(help, new RegExp(`^  ${name} `, "m"));
  }
});

test("echo хранит пробелы в кавычках и не трогает HTML", () => {
  const shell = makeShell();
  assert.equal(run(shell, 'echo "a   b"'), "a   b");
  assert.equal(run(shell, "echo a   b"), "a b");
  const html = "<img src=x onerror=alert(1)>";
  assert.equal(run(shell, `echo ${html}`), html);
});

test('mkdir "my folder" создаёт одну папку', () => {
  const shell = makeShell();
  const before = shell.fs.list("/home").length;
  run(shell, 'mkdir "my folder"');
  assert.equal(shell.fs.list("/home").length, before + 1);
  run(shell, 'cd "my folder"');
  assert.equal(run(shell, "pwd"), "/home/my folder");
});

test("cd ../../.. останавливается в корне", () => {
  const shell = makeShell();
  run(shell, "cd ../../..");
  assert.equal(shell.cwd, "/");
});

test("ошибка не меняет текущую папку", () => {
  const shell = makeShell();
  assert.match(run(shell, "cd start.txt"), /это не папка/);
  assert.equal(shell.cwd, "/home");
});

test("неизвестные команды, в том числе имена из JavaScript", () => {
  for (const line of ["abc", "constructor", "__proto__", "toString"]) {
    assert.match(run(makeShell(), line), /нет такой команды/);
  }
});

test("пустой ввод ничего не печатает и не попадает в историю", () => {
  const shell = makeShell();
  assert.equal(run(shell, "   "), "");
  assert.deepEqual(shell.history.items, []);
});

test("незакрытая кавычка — понятная ошибка", () => {
  assert.match(run(makeShell(), 'mkdir "abc'), /не закрыта кавычка/);
});

test("ls прячет файлы с точкой, ls -a показывает", () => {
  const shell = makeShell();
  assert.doesNotMatch(run(shell, "ls /tower/kitchen"), /recipe/);
  assert.match(run(shell, "ls -a /tower/kitchen"), /\.recipe\.txt/);
});

test("миллион символов обрезается", () => {
  const shell = makeShell();
  assert.ok(run(shell, "horn 1000000").length < MAX_CHARS + 100);
  assert.ok(run(shell, `echo ${"a".repeat(1_000_000)}`).length < MAX_CHARS + 100);
  assert.ok(limitOutput(toLines("\n".repeat(5000))).length <= MAX_LINES + 1);
});

test("квест проходится от начала до конца", () => {
  const shell = makeShell();
  assert.match(run(shell, "cat start.txt"), /\/tower\/ground/);
  run(shell, "cd /tower/ground");
  assert.match(run(shell, "cat journal.txt"), /7 и будет первым числом/);
  assert.match(run(shell, "cat ../kitchen/.recipe.txt"), /23 — это второе/);
  run(shell, 'cd "/tower/lamp room"');
  assert.match(run(shell, "cat plate.txt"), /1941/);
  assert.match(run(shell, "light 1 2 3"), /не подошёл/);
  assert.equal(execute("light 7 23 41", shell).effect.type, "lamp");
  assert.match(run(shell, "cat /home/letter.txt"), /Чайка-2/);
});

test("загадка кракена: сокровище появляется только после верного ответа", () => {
  const shell = makeShell();
  assert.match(run(shell, "cat /sea/deep/.kraken"), /Кто я/);
  assert.match(run(shell, "answer"), /напиши ответ/);
  assert.match(run(shell, "answer чайка"), /нет/);
  assert.match(run(shell, "cat /sea/deep/treasure.txt"), /нет такого/);
  assert.match(run(shell, "answer .."), /Кракен доволен/);
  assert.match(run(shell, "cat /sea/deep/treasure.txt"), /СУНДУК/);
  assert.match(run(makeShell(), "answer Две точки"), /Кракен доволен/);
});
