# 🌙 С днём рождения, Анниса

Статичный сайт: ночное небо, анимированная луна, звёзды, плавное появление текста.
Действия на сайте отправляются в Telegram-бот (настройки — `js/config.js`).

## Запуск на GitHub Pages
Settings → Pages → Source: «Deploy from a branch» → `main` / `(root)`.

## Telegram
1. Напиши своему боту `/start`.
2. Открой `https://api.telegram.org/bot<ТОКЕН>/getUpdates`, найди `"chat":{"id": …}`.
3. Впиши это число в `CHAT_ID` в `js/config.js`.
