# Терминал маяка

Учебный проект курса «Development with AI». Терминал в браузере с виртуальной
файловой системой и маленьким квестом: ты смотритель маяка, лампа погасла,
код запуска спрятан в файлах.

Все папки и файлы существуют только в памяти страницы. Терминал не выполняет
настоящих команд и ничего не отправляет на сервер.

## Как запустить

Открой `index.html` двойным щелчком. Устанавливать ничего не нужно.

## Как запустить тесты

Нужен Node.js 22 или новее.

```
npm test
```

## Пример сессии

```
keeper@mayak:/home$ ls
docs/
start.txt
keeper@mayak:/home$ mkdir "my folder"
keeper@mayak:/home$ cd "my folder"
keeper@mayak:/home/my folder$ touch note.txt
keeper@mayak:/home/my folder$ ls
note.txt
keeper@mayak:/home/my folder$ cd ../../..
keeper@mayak:/$ cat home
cat: home: это папка, а не файл
keeper@mayak:/$ echo "a   b"
a   b
```

## Команды

- Основные: `help`, `ls`, `cd`, `pwd`, `cat`, `mkdir`, `touch`, `echo`, `clear`, `history`
- Для характера: `light`, `answer`, `gull`, `fortune`, `joke`, `coffee`, `horn`, `theme`
- Клавиши: стрелки вверх и вниз — история, Tab — дополнить, Ctrl+L — очистить экран

Есть и команды, о которых `help` молчит.

## Как решены ловушки из задания

| Ловушка | Решение | Где |
|---|---|---|
| XSS через `echo <img ...>` | вывод через `textContent` | `src/screen.js`, `showLines` |
| `cd ../../..` выше корня | `pop()` пустого массива ничего не делает | `src/filesystem.js`, `resolvePath` |
| `cd` в файл, `cat` папки, нет файла, повторный `mkdir` | отдельная ошибка для каждого случая | `src/filesystem.js` |
| `mkdir "my folder"`, `echo "a   b"` | разбор по символам с учётом кавычек | `src/parser.js` |
| Незакрытая кавычка | ошибка, команда не выполняется | `src/parser.js` |
| Пустые команды и повторы в истории | не сохраняются | `src/history.js` |
| История после обновления страницы | хранится в `localStorage` | `src/screen.js` |
| Миллион символов | вывод обрезается, попробуй `horn 1000000` | `src/commands.js`, `limitOutput` |
| `cat constructor`, команда `constructor` | `Map` для папок, `Object.hasOwn` для команд | `src/filesystem.js`, `src/commands.js` |

Созданные файлы после обновления страницы пропадают. Так задумано: квест можно
начать заново.

Устройство программы описано в [design.md](design.md), работа с ИИ — в папке
[prompts](prompts/).
