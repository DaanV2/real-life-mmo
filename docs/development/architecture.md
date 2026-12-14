# Architecture

How Real-Life MMO is put together: what it does, who uses it, and how requests, data and live
updates flow. For where files live and how to write code in them, see
[Conventions](conventions.md).

## Overview

One Node process serves the whole app: pages, form actions, a small JSON/upload API and a
Server-Sent Events stream. It runs on a laptop at the table, binds `0.0.0.0`, and is reached from
phones over plain `http://<lan-ip>:3000`. There are no external services; everything works offline.

| Concern  | Choice                                                                                  |
| -------- | --------------------------------------------------------------------------------------- |
| App      | SvelteKit 3 + Svelte 5 (runes), `adapter-node`                                          |
| Realtime | Server-Sent Events (server to client); form actions and `fetch` (client to server)      |
| Database | SQLite (`better-sqlite3`) + Drizzle ORM, migrations applied at startup                  |
| Auth     | Username or character name + password, argon2 (`@node-rs/argon2`), DB-backed sessions   |
| i18n     | Paraglide JS (inlang); English only for now                                             |
| Styling  | Plain CSS with design tokens, frosted-glass panels, self-hosted fonts                   |
| Testing  | Vitest (unit, including server specs on an in-memory DB), Playwright (e2e, screenshots) |
| Delivery | Node bundle (zip per platform) and a multi-arch Docker image                            |

Dice stay physical. The app tracks characters, combat, inventory, trade and chat, and shows a party
board on a TV. It calculates only attribute modifiers (and D&D proficiency by level); everything
else is a free-entry number or text, and the GM can edit anything.

## Roles

| Role      | Who                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------- |
| `gm`      | The Game Master. Full control; created on `/setup` when no users exist.                                 |
| `player`  | A player account _is_ a character: one per player per campaign. Logs in with character name + password. |
| `display` | A TV account the GM creates. Read-only; only ever sees `/display`.                                      |

`locals.user` is `{ id, username, role } | null`. Which roles may open which routes is decided in
`src/lib/domain/auth/guards.ts` (`PUBLIC_ROUTES`, `ROLE_ROUTES`); players without a finished
character are sent to `/create`.

### Campaigns

- One campaign is **active** at a time. The GM creates campaigns and switches between them in
  `/admin`; switching signs out the previous campaign's players (their characters stay stored).
- Each campaign has a rule system (template), an **invite code** (6 characters, no look-alikes)
  and a sign-up mode: `invite` (default), `open` or `closed`.
- Character names are unique within a campaign, and login only matches characters of the active
  campaign. A staff or TV account cannot take a character's name.
- Players join from the TV's QR code (`/join?code=…`, which redirects to `/signup` with the code
  filled in) or by typing the code on `/signup`.
- Per-campaign switches (join QR, TV panels) are rows in `settings`: `join_qr_hidden:<id>` and
  `tv_hidden:<panel>:<id>`.

## Rule systems

Each campaign uses one template:

| Template    | Attributes                                                | Modifier                  | Resources                                                |
| ----------- | --------------------------------------------------------- | ------------------------- | -------------------------------------------------------- |
| D&D 5e      | STR, DEX, CON, INT, WIS, CHA                              | `floor((score - 10) / 2)` | HP, temp HP, AC, spell slots, proficiency by level       |
| Daggerheart | Agility, Strength, Finesse, Instinct, Presence, Knowledge | the value is the modifier | HP slots, Stress, Hope, Armor slots, Evasion, thresholds |
| Custom      | GM-defined                                                | none, D&D-style or flat   | GM-defined (name, max, colour, bar or pips)              |

Built-in templates ship in code; custom ones are stored in `templates` and edited in
`/admin/templates`. Keys of saved rows stay stable, and a template used by a campaign cannot be
deleted. Species and class are free text with suggestions from the template.

### Initiative modes

- **Ordered** (D&D, custom): combatants sorted by initiative, manual up/down for ties, next turn,
  round counter.
- **Spotlight** (Daggerheart): the GM hands the spotlight to anyone, players raise a hand (a
  first-come queue), a Fear tracker (0 to 24), and "end the round".

When a round ends, every status effect with rounds left on a character in the fight loses one and
expires at zero. NPCs are a name and an initiative number only. The combat log keeps the last 200
rows per campaign, stored as kind + data and translated on display.

## Routes

| Route                                   | Who                         | What                                                                                          |
| --------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------- |
| `/setup`                                | first run                   | Create the GM account and first campaign (only while no users exist)                          |
| `/login`, `/signup`, `/join`            | everyone                    | Log in; sign up with invite code; `/join?code=…` redirects to `/signup`                       |
| `/create`                               | player                      | Character wizard: portrait, species, class and level, stats, abilities                        |
| `/character`                            | player                      | Sheet: resources, attributes and modifiers, status effects (players add and remove their own) |
| `/combat`                               | player                      | Turn order, "your turn" / spotlight alert, quick resource buttons, actions, combat log        |
| `/inventory`                            | player                      | Slot grid, item details, equip label, purse, add and create items                             |
| `/trade`                                | player                      | Two-sided trade: offer, lock, accept, atomic swap                                             |
| `/chat`, `/chat/[id]`                   | player, GM                  | Contact list with unread counts; 1-on-1 conversation                                          |
| `/minigames/[id]`                       | player                      | Play a minigame the GM sent (start screen, countdown, give up), then see the result           |
| `/initiative`                           | GM (players read-only)      | Run a fight: combatants, order, next turn or round, spotlight and Fear                        |
| `/scene`                                | everyone                    | The active scene's background, title and text                                                 |
| `/uploads`                              | GM (players: portrait only) | Multi-file upload by category; only the GM deletes files                                      |
| `/admin`                                | GM                          | Campaigns, invite code, sign-up mode, TV account, table address (LAN URL + QR), characters    |
| `/admin/tv`                             | GM                          | Live view of the TV board; switch scene; hide or show title, players, QR, initiative          |
| `/admin/characters/[id]`, `…/inventory` | GM                          | Live edit of a character; give or take items and set coins                                    |
| `/admin/templates`, `/new`, `/[id]`     | GM                          | Custom rule systems                                                                           |
| `/admin/items`, `/admin/currencies`     | GM                          | Item library; coin types (with D&D and Daggerheart presets)                                   |
| `/admin/scenes`, `/new`, `/[id]`        | GM                          | Scene list with preview and show-on-TV; edit pages with live preview                          |
| `/admin/trades`                         | GM                          | Read-only live list of open trades                                                            |
| `/admin/data`, `…/export`               | GM                          | Export a campaign (JSON) or its items (CSV), and import them                                  |
| `/admin/minigames`                      | GM                          | Send a minigame to a player with settings; list results; take back; dismiss result notices    |
| `/display`                              | TV, GM                      | 16:9 party board: scene, party resources and effects, equipped items, initiative, join QR     |
| `/logout`                               | everyone                    | Sign out                                                                                      |
| `/uploads/[category]/[file]`            | signed in                   | Serves uploaded images                                                                        |
| `/api/events`                           | signed in                   | The SSE stream                                                                                |
| `/api/upload`                           | GM                          | One-file-per-request upload (backgrounds, item and status icons)                              |
| `/api/portrait`                         | player                      | Upload the player's own portrait                                                              |

`(auth)` routes use a centred card layout; `(app)` routes use the shell (bottom tab bar under
768px, side nav above; nav items in `src/lib/platform/nav.ts`). `/create`, `/display`, `/join` and
`/logout` sit outside both groups.

## Request pipeline

`src/hooks.server.ts`:

- `init` runs migrations and prints the LAN URLs and a terminal QR code.
- `handle` is `sequence(csrf, paraglide, campaign, session, guards)`.

**CSRF.** The app cannot know its origin in advance (it is reached at whatever LAN IP the laptop
has), so SvelteKit's origin check is off and `src/lib/server/csrf.ts` accepts a form POST only when
the `Origin` host equals the `Host` header.

**Sessions.** Passwords are hashed with argon2. The session token lives only in the cookie; the
database stores its SHA-256. The cookie is `HttpOnly`, `SameSite=Lax` and deliberately not
`Secure`, because browsers drop Secure cookies on plain http.

## Data model

Defined in `src/lib/server/db/schema.ts`; migrations are generated into `drizzle/`.

| Area       | Tables                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Accounts   | `users` (staff and players; a player is a character), `sessions`                                                                                             |
| Campaigns  | `campaigns` (template, invite code, sign-up mode, active scene), `settings` (key/value)                                                                      |
| Rules      | `templates` (custom rule systems)                                                                                                                            |
| Characters | `characters` (attributes, resources, stats and abilities as JSON, portrait file), `status_effects` (per-campaign library), `character_effects` (rounds left) |
| Scenes     | `scenes`                                                                                                                                                     |
| Items      | `items` (`created_by`, icon), `inventory_entries` (quantity, `equipped`)                                                                                     |
| Currency   | `currencies` (name, short label, worth in the smallest coin), `character_coins`                                                                              |
| Trade      | `trades`, `trade_offers`, `trade_coin_offers`                                                                                                                |
| Chat       | `chat_messages`                                                                                                                                              |
| Minigames  | `minigames` (kind, settings as JSON, seed, status, score, GM-seen time)                                                                                      |
| Combat     | `encounters` (one per campaign, reused), `combatants`, `combat_log`                                                                                          |

Abilities live on the character. Uploaded files are only on disk, in `DATA_DIR/uploads/<category>/`
(`portraits`, `backgrounds`, `item-icons`, `status-icons`); there is no uploads table.

### Rules worth knowing

- **Trades.** Each player can be in one open trade at a time. Any change to an offer clears every
  lock and accept. The swap is one `IMMEDIATE` SQLite transaction that re-reads both holdings, so a
  GM taking an item mid-trade cannot cause a double spend; if someone no longer has what they
  offered, the trade resets. Rules: `src/lib/domain/trade/trade.ts`; writes:
  `src/lib/server/trades.ts`.
- **Currency.** A trade offers any mix of coins with no conversion; a coin's worth only orders and
  totals. Deleting a coin clears locks on trades that offered it. New campaigns start with one
  "Gold" coin.
- **Player items.** Players may add library items, create items, set stack sizes (0 puts it away)
  and set their own coin balances. They may edit or delete only items they made, and only while
  nobody else holds them or offers them in an open trade (`canPlayerEditItem`, checked inside the
  write transaction). Changing or deleting an offered item unlocks both sides.
- **Equipped** is a label with no game rules; it shows as an "E" in the grid and on the TV card.
- **Status effects.** Players add and remove effects on their own character; they describe new
  effects but never overwrite the GM's description of an existing one. Applying effects to others
  is GM-only.
- **Chat.** Plain text, at most 1000 characters, no editing or deleting. The TV account cannot
  chat. Opening a conversation marks it read.

## Export and import

`/admin/data` saves one campaign as a versioned JSON document (`format: real-life-mmo`,
`version: 1`): name, sign-up mode, hidden TV panels, rule template (custom ones embedded), coin
types, items, status effects and scenes, plus optionally the characters (sheet, inventory, coins,
effects, argon2 password hash) and the referenced images as base64. Records refer to each other by
name, not id. Import validates the whole file, then creates a **new** campaign in one transaction;
characters named like a staff account are skipped. Sessions, staff accounts, chat, trades,
minigames, encounters and the combat log are not in the file. The item library also round-trips as CSV.

Format and validation: `src/lib/domain/transfer/`; reading and writing: `src/lib/server/transfer.ts`.

### Minigames

The GM sends a player a minigame from `/admin/minigames` (or from the chat with that player). Its
`kind` is a key of `MINIGAMES` (`src/lib/domain/minigame/registry.ts`). Its settings are
difficulty, a time limit and the game's own; they are checked by `parseMinigameRequest` and
stored as JSON with a random seed.

- **Status.** A minigame is `pending` until the player finishes it (`success` or `failure`) or the
  GM takes it back (`cancelled`). Finishing is one conditional update, so a double submit or a
  finish after a cancel changes nothing. Only the player it was sent to can open or finish it.
- **Notices.** The `(app)` layout load returns the player's pending minigames, or, for the GM, the
  finished results not yet dismissed (`seen_at`). `MinigameNotices` shows them above every page,
  so they survive a reconnect. Dismissing posts to `/admin/minigames?/dismiss`.
- **Trust.** The result comes from the player's browser. The server checks who finishes and when,
  not how well they played.

How to add a game: [Writing a minigame](minigames.md).

## Realtime

After a write that other people see, the server calls `emit()` (`src/lib/server/events.ts`). Each
SSE stream (`/api/events`) delivers only what `shouldDeliver` (`src/lib/platform/events.ts`) allows
for that user and role.

| Event                | Sent when                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `character.updated`  | A character's sheet, inventory or coins change                                               |
| `effect.applied`     | A status effect is applied                                                                   |
| `effect.expired`     | An effect runs out at the end of a round                                                     |
| `chat.message`       | A message is sent (sender and recipient only)                                                |
| `trade.updated`      | A trade changes (once per participant)                                                       |
| `initiative.updated` | The fight changes                                                                            |
| `scene.changed`      | The active scene or a TV display switch changes                                              |
| `minigame.updated`   | A minigame is sent, finished, taken back or dismissed (that player and the GM; never the TV) |

The `(app)` layout opens one stream and calls `invalidate(CHARACTER_DEPENDENCY)`; chat events
invalidate `CHAT_DEPENDENCY` and minigame events `MINIGAME_DEPENDENCY` instead. `/display` uses the same stream through `LiveUpdates`.

## Hosting constraints

Plain `http://` on a LAN IP means no service worker or PWA offline mode and no live camera preview
(`getUserMedia` needs a secure context). Portrait capture uses
`<input type="file" accept="image/*" capture="user">`, which opens the front camera on phones over
http, then crops (with an optional pixelate filter) on a `<canvas>` before upload.

All state lives in `DATA_DIR`: `app.db` and `uploads/`. See [Deployment](../deployment.md).
