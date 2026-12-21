# ROBOTCYB · SIGNAL 001

**BEYOND CONTROL 1.7 — LIVING SIGNALS**

[Play in browser](https://c1cad4.github.io/signal-001/) · [Play in Telegram](https://t.me/robotcyb_bot/signal001)

Cinematic exploration game in Russian, English and Simplified Chinese. Ten worlds, 40 main investigations, 80 hidden fragments and six enemy classes. Restore transmissions, learn about humanity, make narrative decisions, collect neutralised cores and unlock the Humanity Protocol.

## Play

Desktop: WASD/arrows to fly, mouse to aim, F fire, Space scan, E interact, M map, Escape pause. Mobile: adaptive portrait scene, touch controls, hold fire and optional touch targeting. The status/compass sits above the game field.

Red bots must first be neutralised; fly near the green core to collect it. Each world needs four completed investigations and eight fragments, not all bots. Choose Explore, Adventure or Survival. Optional signals select from 300 localized premises, with eight interaction mechanics; 80 optional encounters are available per campaign. They do not lock progression. Progress and reflections are stored locally; no wallet, token, personal profile or server is required. Reflections describe gameplay choices, not clinical or personality assessments.

## Deployment

GitHub Settings → Pages → Deploy from a branch → `main` / `(root)`. The existing BotFather direct-link Mini App `signal001` points to the same Pages URL. Keep `terminal` and `eye` separate. The Telegram SDK enables ready/expand and haptics where available.

## Regression test

Run with Node.js, without dependencies:

```sh
node tests/playthrough.cjs ru 390 580
node tests/playthrough.cjs en 1200 680
node tests/playthrough.cjs zh 360 550
```

The automated keyboard/pointer and DOM-button harness exercises all 10 worlds, 40 main investigations, 80 fragments, 80 optional signals and the finale. Rendering is mocked and the game clock accelerated; this is not a substitute for a manual visual or device acceptance test.

## ROBOTCYB HUB

[Open HUB](https://c1cad4.github.io/signal-001/hub.html). The catalog keeps SIGNAL 001, profile progress, Universe and the ecosystem services. Terminal and Eye of Probability remain separate apps, not listed in the Hub. The Solana token cards request the exact two project mints through DEX Screener, GeckoTerminal and DefiLlama public APIs (the last is an exact-mint reference quote with provider timestamp and confidence checks), update while the page is open and label cached/unavailable prices. No wallet access or trade execution.

```sh
node tests/hub-quotes.cjs
```
