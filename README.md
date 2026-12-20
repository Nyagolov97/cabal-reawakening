# CABAL: Reawakening — Android PWA v0.4

## Публикуване чрез GitHub Pages
1. Създай Public repository `cabal-reawakening`.
2. Качи `index.html`, `manifest.webmanifest`, `sw.js` и `icon.svg` в основната директория.
3. Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
4. Отвори публикувания адрес в Chrome на Android и избери меню ⋮ → Install app / Add to Home screen.

## Функции в тази тестова версия
- 3D град и Frontier зона, мобилен джойстик и управление на камерата.
- Атака, умение, Battle Mode и отвари.
- Куест, награда, търговец и инвентар.
- LEV валута и локално запазване чрез localStorage.

## Ограничения
Това е single-player прототип, не завършена MMORPG. Няма сървър, онлайн акаунти, мултиплейър или синхронизация между устройства. 3D библиотеката се зарежда от CDN, така че първоначалното стартиране изисква интернет. Локалното запазване е само на съответния браузър/устройство.
