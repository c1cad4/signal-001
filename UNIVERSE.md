# RobotCYB HUB 2.0 — Universe

## Live web modules
- Human Codex displays the actual per-chapter decisions, restored messages, episode themes and optional echo archive. Personal reflection text is local and collapsed until opened. Main choices use the selected language; echoes retain the language in which they were recorded.
- Evolution derives five visual stages and ten abilities from the ten restored messages. It does not award artificial abilities.
- Inventory groups actual recovered cores by the six existing enemy classes; particles, messages and module collections use the current game save.
- Missions track four gameplay increments from the first mission visit each UTC day. Daily puzzles rotate among three simple patterns and are playable even after the campaign is complete. Four secret achievements are derived from existing achievements. These local activities are not verified online and do not award tokens or money.
- Universe links SIGNAL 001, Eye, Terminal, CicadaFarm, CYBBEE, SCOUT, GUARD and RobotCYB.

## Ranking service — deployment pending
A standalone Cloudflare Worker and D1 migration live under ranking-worker/. The API verifies Telegram Ed25519 signatures against Telegram's production key with a one-hour freshness limit, creates a keyed pseudonymous ID, issues per-player daily puzzles, accepts the answer only on the server and enforces a unique daily record and eight attempts. It never trusts a client score or imports psychological decisions/reflections. Public rankings count each verified solved day once in the current UTC month. The service is a casual puzzle leaderboard, not bot-proof or suitable for monetary rewards. Scripts can solve numerical puzzles; account deletion also resets the account's history. No promises of anti-cheat beyond the stated server controls.

Deployment: provision a separate D1 database, copy wrangler.example.toml to wrangler.toml and set its ID, generate RANK_SECRET with a cryptographically secure generator and save it as a Worker secret, execute the migration, deploy the Worker, test /health and real signed Mini App requests on a test account, then set the verified HTTPS endpoint in ranking-config.js. The browser sends the signed login data only after the participant chooses Join; the server does not store raw init data. Erasure is provided for all scores belonging to the authenticated user. Never expose a bot token or modify the existing bot webhook.

Classic Telegram Games are separate from Mini Apps. Existing direct Mini App links remain unchanged. The bot-side sendGame/callback/inline handler is in ROBOTCYB-ZERO PR #9, still pending rollout. Do not register an active Classic Game before its callback service is verified on staging and production.

Tests: node --test tests/profile.test.cjs tests/universe.test.cjs tests/ranking.test.mjs
