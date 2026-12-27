# Репка

[English](README.en.md)

Point-and-click сказка, в которой вся семья на массе. По мотивам ролика «Брутальная версия Репки».

**Играть: https://kvasdopil.github.io/repka/**

Язык, русский или английский, переключается на заставке и среди кнопок на участке. Прямая ссылка на английский: https://kvasdopil.github.io/repka/?lang=en

## Собрать у себя

```bash
npm ci
```

```bash
npm run build
```

Дальше открыть `dist/index.html` прямо с диска, сервер не нужен.

После правок в `art/src` картинки надо перепаковать: `npm run build -- art`. Перед коммитом: `npm run lint` и `npm run format`.

Каждый пуш в `main` проверяется, собирается и выкладывается на GitHub Pages (`.github/workflows/pages.yml`).

## Как всё устроено

- [`memory/structure.md`](memory/structure.md) — что лежит в какой папке
- [`memory/spec/`](memory/spec/index.md) — что игра должна делать: облик, сюжет, упражнения, бег, сохранение
- [`memory/adr/`](memory/adr/index.md) — почему сделано именно так
- [`memory/plans/known-gaps.md`](memory/plans/known-gaps.md) — что ещё не проверено и не решено

## Проверить без рук

В консоли: `GAME.ui.auto = 60` — игра сама листает реплики и проходит мини-игры, `GAME.app.speed = 6` — ускоряет время.
