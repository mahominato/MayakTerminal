"use strict";

// История команд. Имя не History, потому что такой класс уже есть в браузере.
class CommandHistory {
  constructor(items = [], limit = 200) {
    this.items = items.slice(-limit);
    this.limit = limit;
    this.position = this.items.length; // место сразу после последней команды
    this.draft = ""; // то, что было недописано до нажатия стрелки вверх
  }

  // Пустые команды и повтор предыдущей не сохраняются.
  add(line) {
    const text = line.trim();
    if (text !== "" && text !== this.items.at(-1)) {
      this.items.push(text);
      if (this.items.length > this.limit) this.items.shift();
    }
    this.position = this.items.length;
    this.draft = "";
  }

  // Стрелка вверх. current — текст, который сейчас в строке ввода.
  previous(current) {
    if (this.position === this.items.length) this.draft = current;
    if (this.position > 0) this.position--;
    return this.items[this.position] ?? current;
  }

  // Стрелка вниз. После последней команды возвращает недописанный текст.
  next(current) {
    if (this.position === this.items.length) return current;
    this.position++;
    return this.items[this.position] ?? this.draft;
  }
}
