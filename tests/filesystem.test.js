"use strict";
require("./load.js");
const test = require("node:test");
const assert = require("node:assert/strict");

const makeFS = () =>
  new VirtualFS({ home: { docs: { notes: {} }, "a.txt": "текст" } });

test("resolvePath: относительные и абсолютные пути", () => {
  assert.equal(resolvePath("/home", "docs/notes"), "/home/docs/notes");
  assert.equal(resolvePath("/home", "/tower"), "/tower");
  assert.equal(resolvePath("/home/docs", ".."), "/home");
  assert.equal(resolvePath("/", "home"), "/home");
  assert.equal(resolvePath("/home", "./docs//notes/"), "/home/docs/notes");
});

test("resolvePath: выше корня уйти нельзя", () => {
  assert.equal(resolvePath("/home", "../../.."), "/");
  assert.equal(resolvePath("/home", "../../../home/docs"), "/home/docs");
});

test("cd: в папку можно, в файл и в никуда нельзя", () => {
  const fs = makeFS();
  assert.equal(fs.changeDir("/home", "docs/notes"), "/home/docs/notes");
  assert.throws(() => fs.changeDir("/home", "a.txt"), /это не папка/);
  assert.throws(() => fs.changeDir("/home", "nope"), /нет такого/);
});

test("cat: файл читается, папка и несуществующий файл — ошибка", () => {
  const fs = makeFS();
  assert.equal(fs.read("/home", "a.txt"), "текст");
  assert.throws(() => fs.read("/home", "docs"), /это папка/);
  assert.throws(() => fs.read("/home", "nope.txt"), /нет такого/);
  assert.throws(() => fs.read("/home", "a.txt/x"), /это не папка/);
  assert.throws(() => fs.read("/home", "a.txt/"), /это не папка/);
});

test("mkdir: имя с пробелом, повтор, нет родителя, корень", () => {
  const fs = makeFS();
  fs.makeDir("/home", "my folder");
  assert.deepEqual(fs.list("/home", "my folder"), []);
  assert.throws(() => fs.makeDir("/home", "my folder"), /уже существует/);
  assert.throws(() => fs.makeDir("/home", "x/y"), /нет такого/);
  assert.throws(() => fs.makeDir("/home", "a.txt/y"), /это не папка/);
  assert.throws(() => fs.makeDir("/home", "/"), /уже существует/);
  assert.throws(() => fs.makeDir("/home", ""), /пустым/);
});

test("touch: создаёт файл и не стирает существующий", () => {
  const fs = makeFS();
  fs.touch("/home", "new.txt");
  assert.equal(fs.read("/home", "new.txt"), "");
  fs.touch("/home", "a.txt");
  assert.equal(fs.read("/home", "a.txt"), "текст");
  assert.throws(() => fs.touch("/home", "folder/"), /нет такой папки/);
});

test("имена из JavaScript не считаются файлами", () => {
  const fs = makeFS();
  assert.throws(() => fs.read("/", "constructor"), /нет такого/);
  fs.makeDir("/", "__proto__");
  assert.equal(fs.changeDir("/", "__proto__"), "/__proto__");
});
