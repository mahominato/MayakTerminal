"use strict";
// Файлы из src/ — обычные скрипты для <script>, без import/export: так страницу
// можно открыть двойным щелчком. Здесь мы выполняем их в том же порядке, что и
// index.html, и их функции становятся видны в тестах.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const files = ["parser", "filesystem", "history", "completion", "world", "commands"];

for (const name of files) {
  const file = path.join(__dirname, "..", "src", `${name}.js`);
  if (fs.existsSync(file)) vm.runInThisContext(fs.readFileSync(file, "utf8"), file);
}
