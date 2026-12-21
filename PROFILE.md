# Signal 001 · profile and backup (1.8)

HUB reads the existing `cyb16` save directly on the same origin; the original direct Telegram mini-app launch remains available. The game's pause menu saves and opens HUB. A saved journey resumes without replaying the opening cinematic. New games retain it.

The profile counts world messages, investigations, particles, collected cores, echoes and eight gameplay achievements. Counts derive from the existing save rather than a second progress database. Other apps retain their own storage.

Telegram CloudStorage 6.9+ supports opt-in, manual backup and restore, using a generation manifest and chunks of at most 3,000 UTF-16 code units. The seed is included so the same narrative bank remains selected. Personal free-text reflections are deliberately excluded; a same-seed restore retains local reflections. The previous local save can be switched back. Close other active game windows before restoring, and do not write backups from two devices simultaneously. The Telegram API does not expose a compare-and-swap operation: the implementation detects stale manifests before publication but cannot guarantee atomic multi-device races. Storage errors fail visibly. Cloud snapshots are not suitable for competitive rankings or economic rewards since client-owned progress is not trusted evidence.

Tests:
- `node --test tests/profile.test.cjs` — validation, privacy, backup/restore, chunk handling, stale revision, failure, corruption.
- `node tests/profile-playthrough.cjs ru 390 580` (also en, zh) — simulated keyboard/pointer campaign, real save accepted, resume from completed journey.

A physical device-to-device Telegram test is still required. No webhook or bot server changes.
