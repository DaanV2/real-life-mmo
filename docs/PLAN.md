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
| Styling  | Plain CSS, design tokens, CSS-drawn pixel panels; self-hosted pixel fonts | Fully offline                                             |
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
  type the code on `/signup`. The GM can regenerate the code and hide the QR.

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
| `/login`, `/signup`, `/join` | all  | Character name + password login; join via invite code / QR → character creation wizard |
| `/character`   | player              | Portrait, species/class/level, resource bars, attributes + modifiers, **status effects** (icon, name, rounds left, tooltip) |
| `/combat`      | player              | Action cards (no dice — declare/reference), quick resource buttons (spend Hope, mark Stress, use slot), initiative strip, "your turn" alert |
| `/inventory`   | player              | Slot grid, item details, equipped, currency |
| `/trade`       | player              | Two-sided trade: offer items/currency → both **lock** → both **accept** → atomic swap |
| `/chat`        | player / GM         | 1-on-1 conversations, unread badges |
| `/initiative`  | GM (players read-only) | Combatants (PCs + NPCs), reorder, next turn/round, effect durations tick per round |
| `/scene`       | all                 | Current scene background, title, flavour text |
| `/uploads`     | GM (players: portraits only) | Drag-and-drop multi-file upload by category: backgrounds, portraits, item icons, status icons. Files land in `data/uploads/<category>/` |
| `/admin`       | GM                  | Users, characters (live edit), templates, item library, status effect library, scenes, give/take items, open-trade monitor (`/admin/trades`), combat control, sign-up settings, LAN URL + QR |
| `/display`     | TV                  | 16:9 full-screen party board: pixel-art scene background, party HP/resources + status icons, initiative/spotlight order, damage/heal flashes |

### 5.1 Portrait capture (selfie / camera)

- Primary: `<input type="file" accept="image/*" capture="user">` — opens the front camera on
  phones/tablets and **works over plain `http://<lan-ip>`** (no secure context needed). Laptops
  fall back to a normal file picker.
- Enhanced: live camera preview via `getUserMedia` only when `window.isSecureContext` is true
  (localhost or optional HTTPS); hidden otherwise.
- After capture: client-side square crop + resize (e.g. 512×512 WebP) on a `<canvas>`, optional
  "pixelate" filter for the game look, then upload to `data/uploads/portraits/`.

**Layout:** phone = bottom tab bar; tablet/laptop = side nav + persistent character summary;
TV = dedicated large-type layout.

## 6. Data model (first pass)

`users`, `sessions`, `settings`, `campaigns` (template ref, active scene, signup mode),
`templates` (custom), `characters` (attributes/resources as JSON per template), `abilities`,
`items`, `inventory_entries`, `status_effects`, `character_effects` (duration), `trades`,
`trade_offers`, `messages`, `encounters`, `combatants`, `scenes`, `uploads`.

## 7. Realtime events (SSE, filtered per role/user)

`character.updated`, `effect.applied`, `effect.expired`, `chat.message`, `trade.updated`,
`initiative.updated`, `scene.changed`, `toast`.

## 8. Hosting & setup

- Binds `0.0.0.0`; on start prints LAN URL(s) + terminal QR code (also shown in admin).
- Optional mDNS name (`http://rlmmo.local`).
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
   `/setup`, pixel UI kit (panel, bar, pips, button, slot, tooltip, tabs), responsive shell.
2. **Characters** — templates (D&D, Daggerheart, custom editor), sign-up wizard, character page,
   status effects, GM live edit, SSE plumbing. *Built:* all of the above, including the custom
   template editor (`/admin/templates`: attributes, resources, stats, modifier/proficiency/initiative
   modes, species/class labels and suggestions, ability cost/range labels; stored in `templates`,
   picked when creating a campaign; keys of saved rows stay stable; a template used by a campaign
   cannot be deleted; no row reordering yet). Status effects use a per-campaign library (created on first use) with optional rounds left;
   icons arrive with uploads (M3), per-round countdown with initiative (M4), and the TV subscribes
   to the same event stream in M3. Events emitted so far: `character.updated`, `effect.applied`,
   `effect.expired`.
3. **Uploads, scenes & TV** — upload page, scene management, `/scene`, `/display`. *Built:* `/uploads`
   (GM: backgrounds, item icons, status icons, multi-file drag and drop, delete; players: portrait),
   `/admin/scenes` (create/edit/delete, one active scene per campaign), `/scene`, and `/display`
   (scene background + title, party resources and status effects with icons, HP damage/heal
   flashes) driven by the SSE stream (`scene.changed` added). A GM-created **TV account** (role
   `display`) logs in once on the TV. The TV also shows a **join QR** (`/join?code=…`, drawn as SVG
   on the server from the `qrcode-terminal` encoder, so it works offline; hidden when sign-up is
   closed) and each character's equipped items. *Left out:* the GM toggle to hide the QR, and the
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
   library (`/admin/items`), GM give/take items and set gold per character
   (`/admin/characters/[id]/inventory`), `/inventory` slot grid with item details and a single gold
   currency (`characters.gold`), and `/trade` (pick a partner, offer items and gold, both **lock**,
   both **accept**). Offer changes clear every lock/accept. The swap is one IMMEDIATE SQLite
   transaction that re-reads both holdings (`src/lib/server/trades.ts`, rules in `src/lib/trade.ts`),
   so a GM taking an item mid-trade cannot cause a double spend; each player can be in one open trade
   at a time. Emits `trade.updated` (once per participant) and `character.updated`. Items can use an uploaded
   **icon** (`items.icon`, category `item-icons`, picked in `/admin/items`) that shows in the grid,
   item details and the trade page. Owners mark a stack **equipped** (`inventory_entries.equipped`,
   a label with no game rules) from `/inventory`; it shows as an "E" marker and on the TV card.
   `/admin/trades` is a live, read-only list of open trades for the GM. *Not built yet:* separate
   equipment slots (head, hand, ...), per-item stack limits beyond 9999.
6. **Chat** — 1-on-1 messaging, unread badges. *Built:* `/chat` (contact list with last message and
   unread count) and `/chat/[id]` (conversation + send form). Players can message the GM and each
   other, the GM can message any player of the active campaign, the TV account cannot chat. Table
   `chat_messages`; opening a conversation marks it read. `chat.message` goes only to the sender and
   recipient (not the GM or TV unless they are one of the two); the client invalidates
   `CHAT_DEPENDENCY` and the Chat nav item shows the unread total. Messages are plain text, max 1000
   characters, no editing or deleting.
7. **Polish & v1.0.0** — animations, optional sounds, LAN QR, docs, first release.
