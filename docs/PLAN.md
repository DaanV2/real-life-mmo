# Real-Life MMO — Project Plan

A local web app that gives tabletop one-shot players (Daggerheart / D&D 5e / custom systems) an
"in-game" MMO/RPG interface, as if they are controlling video game characters. Dice stay physical;
the app tracks characters, combat, inventory, trade, chat and shows a party board on a TV.

## 1. Tech stack

| Concern  | Choice                                                                  | Notes                                                       |
| -------- | ----------------------------------------------------------------------- | ----------------------------------------------------------- |
| App      | **SvelteKit + Svelte 5**, `adapter-node`                                | One Node process serves UI + API                            |
| Realtime | **Server-Sent Events** (server → client), form actions/fetch (client → server) | No custom server; auto-reconnect; fallback: socket.io  |
| Database | **SQLite** (`better-sqlite3`) + **Drizzle ORM** + migrations            | Single file in `data/`                                      |
| Auth     | Username + password, argon2 (`@node-rs/argon2`), DB-backed session cookie | No external services                                      |
| i18n     | **Paraglide JS** (inlang, official SvelteKit add-on)                    | English only at launch; new language = add `messages/<lang>.json` + enable in config |
| Styling  | Plain CSS, design tokens, frosted-glass panels over a drifting mist; self-hosted fonts | Fully offline                                             |
| Testing  | Vitest + Playwright (phone / tablet / laptop viewports)                 |                                                             |
| Delivery | Plain Node bundle (zip) **and** Docker image                            | Both first-class                                            |

## 2. Roles

- **GM (admin)** — full control.
- **Player** — the account *is* the character: one character per player per campaign. Players log in
  with **character name + password** (no separate username). Character names are unique within a
  campaign; login only matches characters of the active campaign.
- **Display** — read-only TV access via display token URL (no keyboard login needed).

### 2.1 Campaigns

- One campaign is **active** at a time; the GM creates campaigns and switches between them in admin.
- Switching the campaign signs out the previous campaign's players (their characters stay stored).
- Each campaign has a template, an **invite code** (6 chars, no look-alike characters) and a
  sign-up mode: `invite` (default) / `open` / `closed`.
- **Joining:** the TV display shows a QR code for `/join?code=…` (code pre-filled); players can also
  type the code on `/signup`. The GM can regenerate the code. The GM can also hide or show four
  parts of the TV board from `/admin/tv` (scene title and description, players, join QR, initiative),
  one per-campaign `settings` row each (`join_qr_hidden:<id>` for the QR, `tv_hidden:<panel>:<id>`
  for the rest).

## 3. Rule systems

Three built-in template types, selected per campaign:

| Template       | Attributes                                                         | Modifier calc                 | Resources                                        |
| -------------- | ------------------------------------------------------------------ | ----------------------------- | ------------------------------------------------ |
| **D&D 5e**     | STR, DEX, CON, INT, WIS, CHA                                       | `floor((score - 10) / 2)`     | HP, temp HP, AC, spell slots, proficiency (by level) |
| **Daggerheart**| Agility, Strength, Finesse, Instinct, Presence, Knowledge          | value *is* the modifier       | HP slots, Stress, Hope, Armor slots, Evasion, thresholds |
| **Custom**     | GM-defined list                                                    | GM picks: none / D&D-style / flat | GM-defined resources (name, max, colour, bar or pips) |

- Templates are JSON (built-ins shipped in code, custom ones stored in DB, edited in admin).
- **Only attribute modifiers (and D&D proficiency by level) are calculated.** No item/weapon/magic
  bonuses — everything else is free-entry numbers or text.
- Species and class are **free text** with suggestions from the template.

### Initiative modes

- **Ordered** (D&D / custom): order list, round counter, next turn.
- **Spotlight** (Daggerheart): who holds the spotlight, GM Fear tracker, simple action queue.

## 4. Character creation (player sign-up)

1. **Join** — scan the TV QR code or enter the invite code; choose **character name** + password.
2. **Portrait** — optional: upload a file **or take a selfie /
   camera photo**, then square-crop before saving (see §5.1).
3. **Species** — free text (suggestions shown).
4. **Class** — free text (suggestions shown), level.
5. **Stats** — enter attribute values; modifiers shown live. Enter resource maxima.
6. **Abilities** — optional list of actions (name, cost, range, description) for the combat page.

No rules validation; the GM can edit anything afterwards in admin.

## 5. Pages / routes

| Route          | Who                 | Content |
| -------------- | ------------------- | ------- |
| `/setup`       | first run           | Create GM account + first campaign (only when no users exist) |
| `/login`, `/signup`, `/join` | all  | Character name + password login; join via invite code / QR (`/join?code=…` redirects to `/signup`) |
| `/create`      | player              | Character creation wizard (portrait, species, class, stats, abilities); players without a finished character are sent here |
| `/character`   | player              | Portrait, species/class/level, resource bars, attributes + modifiers, **status effects** (icon, name, rounds left, tooltip); players add and remove their own effects |
| `/combat`      | player              | Action cards (no dice — declare/reference), quick resource buttons (spend Hope, mark Stress, use slot), initiative strip, "your turn" alert |
| `/inventory`   | player              | Slot grid, item details, equipped, purse (one balance per coin type); players add library items, create new items, set stack sizes and edit or delete their own items |
| `/trade`       | player              | Two-sided trade: offer items/currency → both **lock** → both **accept** → atomic swap |
| `/chat`, `/chat/[id]` | player / GM  | Contact list with unread badges; 1-on-1 conversation |
| `/initiative`  | GM (players read-only) | Combatants (PCs + NPCs), reorder, next turn/round, effect durations tick per round |
| `/scene`       | all                 | Current scene background, title, flavour text |
| `/uploads`     | GM (players: portraits only) | Drag-and-drop multi-file upload by category: backgrounds, portraits, item icons, status icons. Files land in `data/uploads/<category>/` |
| `/admin`       | GM                  | Campaigns (create, switch, invite code, sign-up mode), TV account, table address (LAN URL + QR), character list. Sub-pages: `/admin/tv` (TV control: live view of the board, scene switcher, hide/show title, players, QR and initiative), `/admin/characters/[id]` (live edit, status effects) and `/admin/characters/[id]/inventory` (give/take items, set coins), `/admin/templates` (custom rule systems), `/admin/items` (item library), `/admin/currencies` (coin types), `/admin/scenes`, `/admin/trades` (read-only open-trade monitor). Combat is run from `/initiative`. |
| `/display`     | TV (and GM)         | 16:9 full-screen party board: scene background, party HP/resources + status icons, equipped items, initiative/spotlight order, join QR, damage/heal flashes |
| `/logout`, `/uploads/[category]/[file]`, `/api/events`, `/api/upload`, `/api/portrait` | - | Sign out; serves uploaded images; the SSE stream; one-file-per-request upload; portrait upload |

### 5.1 Portrait capture (selfie / camera)

- Primary: `<input type="file" accept="image/*" capture="user">` — opens the front camera on
  phones/tablets and **works over plain `http://<lan-ip>`** (no secure context needed). Laptops
  fall back to a normal file picker.
- Enhanced *(planned, not built)*: live camera preview via `getUserMedia` only when
  `window.isSecureContext` is true (localhost or optional HTTPS); hidden otherwise.
- After capture: client-side square crop + resize (e.g. 512×512 WebP) on a `<canvas>`, optional
  "pixelate" filter for the game look, then upload to `data/uploads/portraits/`.

**Layout:** phone = bottom tab bar; tablet/laptop = side nav + persistent character summary;
TV = dedicated large-type layout.

## 6. Data model (first pass)

As built (`src/lib/server/db/schema.ts`): `campaigns` (template id, invite code, signup mode, active
scene), `users` (staff and players; a player *is* a character), `sessions`, `settings` (key/value:
active campaign, per-campaign join-QR toggle), `templates` (custom rule systems), `characters`
(attributes, resources, stats and abilities as JSON, portrait file), `status_effects`
(per-campaign library), `character_effects` (rounds left), `scenes`, `items` (with `created_by`), `inventory_entries`,
`currencies`, `character_coins`, `trades`, `trade_offers`, `trade_coin_offers`, `chat_messages`, `encounters`, `combatants`, `combat_log`. There are no
`abilities` or `uploads` tables: abilities live on the character and uploaded files are only on
disk in `data/uploads/<category>/`.

## 7. Realtime events (SSE, filtered per role/user)

`character.updated`, `effect.applied`, `effect.expired`, `chat.message` (sender and recipient
only), `trade.updated` (one per participant), `initiative.updated`, `scene.changed` (also sent when
the GM toggles the join QR). The client reacts by invalidating its loads; there is no `toast`
event. Delivery rules: `shouldDeliver` in `src/lib/platform/events.ts`.

## 8. Hosting & setup

- Binds `0.0.0.0`; on start prints LAN URL(s) + terminal QR code (also shown in `/admin` as
  "Table address", drawn as SVG on the server so it works offline).
- Optional mDNS name (`http://rlmmo.local`): **not built**. It needs an extra dependency and does
  not work on every phone or network; use the LAN URL or QR. `ORIGIN` already supports a custom
  hostname if you set one up yourself.
- All state in `data/` (SQLite + uploads) — the only thing to back up.
- **Node bundle:** download release zip → `start.bat` / `start.sh` (checks Node ≥ 22.17, loads `.env`, starts server). Migrations run automatically at app startup.
- **Docker:** `docker compose up -d` with `./data` volume.
- **Dev:** `npm install && npm run dev`.
- Config via `.env` (`PORT`, `HOST`, `DATA_DIR`, `ORIGIN`, `MAX_UPLOAD_MB`, `BODY_SIZE_LIMIT`, `MIGRATIONS_DIR`).
- Note: plain `http://<ip>` means no service worker/PWA offline mode; acceptable for local use.

## 9. CI/CD & releases

- **PR checks (GitHub Actions):** prettier, eslint, `svelte-check`, Vitest, Playwright.
- **Releases:** **release-drafter** — PR titles (Conventional Commits, linted) are auto-labelled;
  labels drive changelog categories and the semver bump; a draft release accumulates on every
  merge to main; publishing the draft creates the tag. Version is injected from the tag at build
  time (no version-bump commits). See `docs/RELEASING.md`.
- **On release published:** multi-arch Docker image (amd64 + arm64) → GHCR; Node bundle zip attached to
  the GitHub Release.
- Dependabot for npm + GitHub Actions.

## 10. Milestones

1. **Foundation** — scaffold, Paraglide, CI, Docker + bundle scripts, DB schema/migrations, auth,
   `/setup`, glass UI kit (panel, bar, pips, button, slot, tooltip, tabs), responsive shell.
2. **Characters** — templates (D&D, Daggerheart, custom editor), sign-up wizard, character page,
   status effects, GM live edit, SSE plumbing. *Built:* all of the above, including the custom
   template editor (`/admin/templates`: attributes, resources, stats, modifier/proficiency/initiative
   modes, species/class labels and suggestions, ability cost/range labels; stored in `templates`,
   picked when creating a campaign; keys of saved rows stay stable; a template used by a campaign
   cannot be deleted; no row reordering yet). Status effects use a per-campaign library (created on first use) with optional rounds left; players can
   add and remove effects on their own character from `/character` (they describe new effects but never
   overwrite the GM's description of an existing one; applying effects to other players is GM-only);
   icons arrive with uploads (M3), per-round countdown with initiative (M4), and the TV subscribes
   to the same event stream in M3. Events emitted so far: `character.updated`, `effect.applied`,
   `effect.expired`.
3. **Uploads, scenes & TV** — upload page, scene management, `/scene`, `/display`. *Built:* `/uploads`
   (GM: backgrounds, item icons, status icons, multi-file drag and drop, delete; players: portrait),
   `/admin/scenes` (a table with a thumbnail per scene and show/hide on the TV, edit and delete; `/admin/scenes/new` and `/admin/scenes/[id]` are the edit pages, with a live preview and a save-and-show-on-TV button; one active scene per campaign), `/scene`, and `/display`
   (scene background + title, party resources and status effects with icons, HP damage/heal
   flashes) driven by the SSE stream (`scene.changed` added). A GM-created **TV account** (role
   `display`) logs in once on the TV. The TV also shows a **join QR** (`/join?code=…`, drawn as SVG
   on the server from the `qrcode-terminal` encoder, so it works offline; hidden when sign-up is
   closed) and each character's equipped items. The GM can hide the QR from `/admin` (M7). The
   initiative strip arrived with M4.
4. **Combat** — initiative (ordered + spotlight), combat page, effect countdowns, combat log.
   *Built:* `/initiative` (GM runs the fight, players read-only) and `/combat` (initiative order,
   "your turn" / spotlight alert, quick +/- on resources, action cards from the sheet, raise a hand
   for the spotlight). **Ordered:** combatants (every finished PC plus NPCs the GM adds) sorted by
   initiative, manual up/down for ties, next turn, round counter. **Spotlight:** the GM hands the
   spotlight to anyone, players raise a hand (a first-come queue), a Fear tracker (0-24), and "end
   the round". When a round ends (ordered: the order wraps; spotlight: the GM ends it) every effect
   with rounds left on a PC in the fight loses one and expires at 0 (`effect.expired`). The combat
   log (last 200 rows per campaign, stored as kind + data and translated on display) and an
   initiative strip on `/display` follow the new shared `initiative.updated` event. Tables:
   `encounters` (one row per campaign, reused), `combatants`, `combat_log`. *Left out:* NPC HP or
   effects (NPCs are names and an initiative number only), dice, rule-aware action costs.
5. **Inventory & trade** — item library, inventory grid, trade window. *Built:* per-campaign item
   library (`/admin/items`), GM give/take items and set coins per character
   (`/admin/characters/[id]/inventory`), `/inventory` slot grid with item details and a purse, and `/trade` (pick a partner, offer items and coins, both **lock**,
   both **accept**). Offer changes clear every lock/accept. The swap is one IMMEDIATE SQLite
   transaction that re-reads both holdings (`src/lib/server/trades.ts`, rules in `src/lib/domain/trade/trade.ts`),
   so a GM taking an item mid-trade cannot cause a double spend; each player can be in one open trade
   at a time. Emits `trade.updated` (once per participant) and `character.updated`. Items can use an uploaded
   **icon** (`items.icon`, category `item-icons`, picked in `/admin/items`) that shows in the grid,
   item details and the trade page. Owners mark a stack **equipped** (`inventory_entries.equipped`,
   a label with no game rules) from `/inventory`; it shows as an "E" marker and on the TV card.
   `/admin/trades` is a live, read-only list of open trades for the GM. **Currency:** a campaign has a list of coin types (`currencies`: name, short label, worth in
   the smallest coin), edited in `/admin/currencies` with presets (Gold, D&D, Daggerheart); new
   campaigns start with one "Gold" coin and the migration turned every old gold balance into it. Balances are
   `character_coins`, trade offers `trade_coin_offers` (a trade offers any mix of coins, no conversion;
   the worth only orders and totals). Deleting a coin clears locks on trades that offered it.
   **Player-managed backpack:** players add library items to themselves, create items (`items.created_by`),
   set stack sizes (0 puts it away) and set their own coin balances; they may edit or delete only items
   they made, and only while nobody else holds them or offers them in an open trade (checked inside the
   write transaction). Changing or deleting an item on the table unlocks both sides of that trade.
   *Not built yet:* separate equipment slots (head, hand, ...), per-item stack limits beyond 9999,
   automatic change-making between coins.
6. **Chat** — 1-on-1 messaging, unread badges. *Built:* `/chat` (contact list with last message and
   unread count) and `/chat/[id]` (conversation + send form). Players can message the GM and each
   other, the GM can message any player of the active campaign, the TV account cannot chat. Table
   `chat_messages`; opening a conversation marks it read. `chat.message` goes only to the sender and
   recipient (not the GM or TV unless they are one of the two); the client invalidates
   `CHAT_DEPENDENCY` and the Chat nav item shows the unread total. Messages are plain text, max 1000
   characters, no editing or deleting.
7. **Polish & v1.0.0** — animations, optional sounds, LAN QR, docs, first release. *Built:* the table
   address (LAN URL + QR) in `/admin`, the GM toggle to hide the join QR on the TV, a docs accuracy
   pass against the code, stepped-easing animations (turn change, HP bar shake/glow, effects, chat,
   trade done, scene change) that honour `prefers-reduced-motion`, and optional synthesised WebAudio
   sounds, off by default, with a per-device toggle (localStorage) in the app shell and on the TV.
   The startup banner with LAN URLs and a terminal QR already shipped in M1. *Not built:* mDNS (see
   section 8); the first release is not cut yet.
