# Репка

[English](README.en.md)

Point-and-click сказка, в которой вся семья на массе. По мотивам ролика «Брутальная версия Репки».

**Играть: https://kvasdopil.github.io/repka/**

Язык, украинский, русский или английский, игра спрашивает при первом запуске; потом он переключается на заставке и в меню на участке. Прямые ссылки: [українська](https://kvasdopil.github.io/repka/?lang=uk), [English](https://kvasdopil.github.io/repka/?lang=en).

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

## Откуда движения

Позирует дед по записи живого бодибилдера из базы захвата движений CMU. The data used in this project was obtained from [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu). The database was created with funding from NSF EIA-0196217.

Ходит дед походкой великана из [Bandai-Namco-Research-Motiondataset-1](https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset) (Bandai Namco Research Inc., [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)), поэтому походка тоже только для некоммерческого использования. Запись изменена: из неё взяты корпус, голова и руки, всё пересчитано на тело деда и сведено в один круг, ноги свои.

Про запас лежит вторая походка из того же набора, сутулая: `models/spare/ded-moves-hunched.bin.gz`. Чтобы дед пошёл ею, положите этот файл вместо `models/ded-moves.bin.gz` и соберите игру заново.

## Откуда дед, бабка, внучка, Жучка, Кошка, Мышка, Крот, репка, гусь и колобок

Тела деда, бабки, внучки, Жучки, Кошки, Мышки, Крота, репки, гуся и колобка сгенерированы в [Tripo](https://www.tripo3d.ai). Дед сделан на бесплатном тарифе, поэтому его модель публичная и только для некоммерческого использования, бабка на платном. Внучка, Жучка, Кошка, Мышка, Крот, репка, гусь, колобок, кресло Крота, ржавый диск, гири, мамонтова кость, сыр, изба, магнитофон, пень, колодец и будка сделаны через коннектор Tripo, условия для их моделей зависят от тарифа аккаунта. Кости, стойка, глаза, тени и картинки доделаны скриптами из `tools/hero`, кресло, диск, гири, кость, сыр, изба, магнитофон, пень, колодец и будка — `tools/thing.sh`. Исходные модели лежат в `models/source`, условия для них те же.

## Проверить без рук

В консоли: `GAME.ui.auto = 60` — игра сама листает реплики и проходит мини-игры, `GAME.app.speed = 6` — ускоряет время.
