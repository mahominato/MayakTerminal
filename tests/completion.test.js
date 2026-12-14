"use strict";
require("./load.js");
const test = require("node:test");
const assert = require("node:assert/strict");

const fs = new VirtualFS({
  home: { "start.txt": "", ".secret": "", docs: {} },
  tower: { "lamp room": { "plate.txt": "" } },
});
const commands = ["cat", "cd", "clear", "pwd"];
const tab = (line) => complete(line, commands, fs, "/home");

test("команда дополняется", () => {
  assert.equal(tab("pw").line, "pwd ");
  assert.deepEqual(tab("c").options, ["cat", "cd", "clear"]);
});

test("файл и папка дополняются", () => {
  assert.equal(tab("cat st").line, "cat start.txt ");
  assert.equal(tab("cd /to").line, "cd /tower/");
});

test("имя с пробелом берётся в кавычки, и путь можно продолжить", () => {
  const first = tab("cat /tower/la").line;
  assert.equal(first, 'cat "/tower/lamp room/"');
  assert.equal(tab(first).line, 'cat "/tower/lamp room/plate.txt" ');
});

test("скрытые файлы видны, только если начать с точки", () => {
  assert.deepEqual(tab("cat ").options, ["docs/", "start.txt"]);
  assert.equal(tab("cat .s").line, "cat .secret ");
});

test("нет вариантов — строка не меняется", () => {
  assert.deepEqual(tab("cat /nope/x"), { line: "cat /nope/x", options: [] });
});
