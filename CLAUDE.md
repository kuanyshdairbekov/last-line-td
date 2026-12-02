# Последний рубеж (last-line-td)

Аниме tower defense на **Phaser 4 (WebGL) + TypeScript + Vite**. Автор — Куаныш Даирбеков, студия Medina Dayan Gaming.
Прод: https://last-line-td.vercel.app (Vercel, деплой из `main`). Репозиторий: github.com/kuanyshdairbekov/last-line-td.
Платформы: браузер/PWA (iPhone — установка на экран «Домой», Fullscreen API там нет) и Telegram Mini App.

## Команды

```bash
npm run dev                     # http://localhost:5173 (в dev /api/* обслуживает vite-middleware с хранилищем в памяти)
npm run build                   # tsc --noEmit + vite build
npm run bake:sprites            # tools/art/*.ts → public/assets/sprites/atlas-*.png, фоны карт, иконки
npm run bake:audio              # звуки/музыка
npm run art                     # ИИ-арт art-src/ai/*.png → public/assets/art/*.webp (+ bake:sprites)
npx tsx tools/test-leaderboard.ts   # тесты API лидерборда (на имитации Redis)
```
Перед коммитом: `npx tsc --noEmit`, тесты лидерборда, `npm run build`.

## Устройство

- `src/game/` — логика без отрисовки (общая с сервером): `data.ts` (героини, враги, карты `MAPS`), `path.ts` (`setMap()` — путь/препятствия текущей карты, массивы меняются на месте), `sim.ts` (симуляция, волны, очки), `score.ts` (`maxScore` — потолок очков для проверки на сервере), `save.ts` (автосохранение между волнами).
- `src/scenes/` — Preboot → Boot (загрузка, заставка) → Backdrop + Menu → Game (карта, камера) + UI (интерфейс поверх). Интерфейс в CSS-пикселях, `layout.ts` — режимы 'side' (альбом) и 'stack' (портрет).
- `src/ui/` — кнопки, модальные окна (`panels.ts`), экраны (`screens.ts`: настройки, лидерборд, выбор карты, ввод имени, «как считаются очки»).
- `src/platform.ts` — безопасные зоны, Telegram, вибрация, полный экран; `src/diag.ts` + `api/diag.ts` — отчёт об ошибке с кодом.
- `api/` — Vercel Functions (web-сигнатура GET/POST, Node ESM — относительные импорты с `.js`): `score.ts`, `leaderboard.ts`, `diag.ts`. Redis через `REDIS_URL` (TCP) или Upstash REST; у превью свой префикс ключей. Рейтинг отдельный для каждой карты (`?map=sakura|winter|desert`).
- `tools/art/` — векторная графика героинь, врагов, мира; `xmas.ts` — новогодняя карта и праздничные аксессуары. Спрайты рисуются в 2×.
- `public/sw.js` — service worker; при каждом релизе поднимать `VERSION` (`llt-X.Y.Z`) вместе с `version` в `package.json`.

## Карты

`sakura` (Сад сакуры), `desert` (Пустынный квартал: песчаник, ящики, синие двойные двери, тоннель, точки A/B — `tools/art/desert.ts`) и `winter` (Новогодняя ночь: снеговики рассыпаются на снежки, героиня «Фея гирлянды» с цепной атакой, колпаки/шарфы у всех). Новая карта = запись в `MAPS` + фон в `bake-sprites.ts`.

## Важные грабли

- Phaser: `scene.children.removeAll(true)` НЕ уничтожает объекты — перестраивать сцену только через `clearScene()` из `layout.ts` (иначе невидимые кнопки ловят касания после поворота).
- Перестройка интерфейса только при реальном изменении раскладки и не во время ввода текста (клавиатура iOS меняет viewport).
- Зависшие касания iOS сбрасываются в `main.ts` (capture `touchstart`).
- Баланс волн и очков общий для клиента и сервера — менять в `sim.ts`, сервер подхватит через `waveComp`/`maxScore`.

## Работа с пользователем

- Отвечать по-русски.
- `git push`, создание PR и слияние — только после явного «да» пользователя (каждый раз).
- Коммиты заканчивать строкой `Co-Authored-By`, PR — подписью Claude Code.
