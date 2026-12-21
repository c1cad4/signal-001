# ROBOTCYB · SIGNAL 001

**BEYOND CONTROL 1.6 — SIGNAL ENGINE**

Cinematic exploration game in Russian, English and Simplified Chinese. Ten worlds, 40 main investigations, 80 hidden fragments and six enemy classes. Restore transmissions, make narrative decisions, collect neutralised cores and unlock the Humanity Protocol.

## Play

Open `index.html` in a modern browser. Desktop: WASD/arrows to fly, mouse to aim, F fire, Space scan, E interact, M map, Escape pause. Mobile: touch controls and tap to aim. The status/compass sits above the game field.

Red bots must first be neutralised; fly near the green core to collect it. Each world needs four completed investigations and eight fragments, not all bots. Progress and reflections are stored locally; no wallet, token, personal profile or server is required.

## Host

GitHub Settings → Pages → Deploy from a branch → `main` / `(root)`.

After the HTTPS Pages site is live, create a **new** direct-link Mini App for `@robotcyb_bot` in BotFather. Suggested short name: `signal001`. Use the live Pages URL as Web App URL; do not replace `terminal` or `eye`. The Telegram SDK enables ready/expand and haptics where available.

## Validation

Script syntax and all 40 main investigations in each of the three languages, level gates and bot neutralisation/collection were exercised by a JavaScript DOM-mock harness. Live browser, device and Telegram acceptance tests remain necessary.
