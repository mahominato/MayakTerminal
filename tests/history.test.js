"use strict";
require("./load.js");
const test = require("node:test");
const assert = require("node:assert/strict");

test("пустые команды и повторы подряд не сохраняются", () => {
  const history = new CommandHistory();
  for (const line of ["ls", "ls", "", "   ", "pwd", "ls"]) history.add(line);
  assert.deepEqual(history.items, ["ls", "pwd", "ls"]);
});

test("стрелки: вверх до первой, вниз до недописанного текста", () => {
  const history = new CommandHistory(["ls", "pwd"]);
  assert.equal(history.previous("ca"), "pwd");
  assert.equal(history.previous("pwd"), "ls");
  assert.equal(history.previous("ls"), "ls");
  assert.equal(history.next("ls"), "pwd");
  assert.equal(history.next("pwd"), "ca");
  assert.equal(history.next("ca"), "ca");
});

test("стрелки при пустой истории не портят ввод", () => {
  const history = new CommandHistory();
  assert.equal(history.previous("abc"), "abc");
  assert.equal(history.next("abc"), "abc");
});

test("хранится не больше limit команд", () => {
  const history = new CommandHistory([], 2);
  for (const line of ["a", "b", "c"]) history.add(line);
  assert.deepEqual(history.items, ["b", "c"]);
});
