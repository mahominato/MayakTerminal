"use strict";
require("./load.js");
const test = require("node:test");
const assert = require("node:assert/strict");

test("команда и аргументы", () => {
  assert.deepEqual(parseInput("cd docs"), { command: "cd", args: ["docs"] });
});

test("пустой ввод и одни пробелы", () => {
  assert.deepEqual(parseInput(""), { command: "", args: [] });
  assert.deepEqual(parseInput("    "), { command: "", args: [] });
});

test("лишние пробелы не создают пустых аргументов", () => {
  assert.deepEqual(parseInput("  ls    docs  "), { command: "ls", args: ["docs"] });
});

test("кавычки: одна папка, а не две", () => {
  assert.deepEqual(parseInput('mkdir "my folder"').args, ["my folder"]);
  assert.deepEqual(parseInput("mkdir 'my folder'").args, ["my folder"]);
});

test("пробелы внутри кавычек сохраняются", () => {
  assert.deepEqual(parseInput('echo "a   b"').args, ["a   b"]);
});

test("пустые кавычки — это пустой аргумент", () => {
  assert.deepEqual(parseInput('echo ""').args, [""]);
});

test("другая кавычка внутри кавычек — обычный символ", () => {
  assert.deepEqual(parseInput(`echo "it's"`).args, ["it's"]);
});

test("кавычки внутри слова склеиваются с ним", () => {
  assert.deepEqual(parseInput('cat my" file".txt').args, ["my file.txt"]);
});

test("незакрытая кавычка — ошибка", () => {
  assert.throws(() => parseInput('echo "привет'), ShellError);
});
