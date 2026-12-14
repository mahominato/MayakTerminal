"use strict";

// Папки и файлы существуют только в памяти. Настоящий диск этот код не трогает.

// Делает из любого пути абсолютный: ("/home/docs", "../a") -> "/home/a"
function resolvePath(cwd, path) {
  const full = path.startsWith("/") ? path : `${cwd}/${path}`;
  const parts = [];

  for (const part of full.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop(); // у пустого массива pop() ничего не делает,
    else parts.push(part); //          поэтому выше корня уйти нельзя
  }

  return "/" + parts.join("/");
}

// Собирает дерево из описания: строка — это файл, объект — это папка.
function buildTree(description) {
  if (typeof description === "string") return { type: "file", content: description };

  const children = new Map();
  for (const [name, value] of Object.entries(description)) {
    children.set(name, buildTree(value));
  }
  return { type: "dir", children };
}

class VirtualFS {
  constructor(description = {}) {
    this.root = buildTree(description);
  }

  // Находит узел по абсолютному пути. shown — путь, как его ввёл пользователь,
  // он нужен только для текста ошибки.
  find(path, shown = path) {
    let node = this.root;
    for (const name of path.split("/").filter(Boolean)) {
      if (node.type !== "dir") throw new ShellError(`${shown}: это не папка`);
      node = node.children.get(name);
      if (!node) throw new ShellError(`${shown}: нет такого файла или папки`);
    }
    // "start.txt/" со слешем на конце означает папку
    if (shown.endsWith("/") && node.type !== "dir") {
      throw new ShellError(`${shown}: это не папка`);
    }
    return node;
  }

  // Папка, в которой лежит (или появится) путь, и последнее имя в нём.
  findParent(path, shown) {
    const cut = path.lastIndexOf("/");
    const parent = this.find(path.slice(0, cut) || "/", shown.replace(/\/+$/, ""));
    if (parent.type !== "dir") throw new ShellError(`${shown}: это не папка`);
    return { parent, name: path.slice(cut + 1) };
  }

  // Возвращает новую текущую папку или бросает ошибку.
  changeDir(cwd, path) {
    const target = resolvePath(cwd, path);
    if (this.find(target, path).type !== "dir") {
      throw new ShellError(`${path}: это не папка`);
    }
    return target;
  }

  // Список [{ name, type }]. Для файла — он сам.
  list(cwd, path = ".") {
    const node = this.find(resolvePath(cwd, path), path);
    if (node.type === "file") return [{ name: path, type: "file" }];
    return [...node.children]
      .map(([name, child]) => ({ name, type: child.type }))
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  }

  read(cwd, path) {
    const node = this.find(resolvePath(cwd, path), path);
    if (node.type === "dir") throw new ShellError(`${path}: это папка, а не файл`);
    return node.content;
  }

  makeDir(cwd, path) {
    if (path === "") throw new ShellError("имя папки не может быть пустым");
    const target = resolvePath(cwd, path);
    if (target === "/") throw new ShellError(`${path}: уже существует`);
    const { parent, name } = this.findParent(target, path);
    if (parent.children.has(name)) throw new ShellError(`${path}: уже существует`);
    parent.children.set(name, { type: "dir", children: new Map() });
  }

  // Создаёт пустой файл. Если он уже есть, содержимое не меняется.
  touch(cwd, path) {
    if (path === "") throw new ShellError("имя файла не может быть пустым");
    const target = resolvePath(cwd, path);
    if (target === "/") return;
    const { parent, name } = this.findParent(target, path);
    if (parent.children.has(name)) return;
    if (path.endsWith("/")) throw new ShellError(`${path}: нет такой папки`);
    parent.children.set(name, { type: "file", content: "" });
  }
}
