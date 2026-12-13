# Pre-1.0 code review

A structural review of `src/` (about 17.8k lines, excluding generated Paraglide code). It covers where
code lives, what is duplicated, and which shared components are still missing. It was written as a proposal.
Numbers come from grep counts on `main` at `f25731f`, before any of it was built. Progress on the
suggested order is tracked at the end of section 4.

## Summary

The core is in good shape. Pure logic sits in unit-tested `.ts` modules, `src/lib/server/` is cleanly
separated, and the UI kit has real tokens. The debt is concentrated in three places:

1. **No form-field or feedback components.** Every page re-writes raw `<input>`, `<label>`, error and
   empty-state markup, plus the same small CSS classes.
2. **`src/lib` is a flat junk drawer.** About 35 files sit at the root with no grouping by domain.
3. **Server action boilerplate is copy-pasted.** Campaign and role checks, `fail()` shapes and error
   mappers are re-implemented per route.

## 1. Where code should live

### 1.1 Group `src/lib` root by domain

Today `src/lib/` mixes eight domains at one level (`character.ts`, `chat.ts`, `combat-log.ts`,
`currency.ts`, `initiative.ts`, `inventory.ts`, `trade.ts`, `scene.ts`, plus infra such as `events.ts`,
`guards.ts`, `theme.ts`, `sound-pref.ts`). `src/lib/index.ts` is still the scaffold comment.

Proposed layout, with the server half living next to its pure half:

```
src/lib/
  domain/            pure rules + parsers + types, one folder per domain
    character/  chat/  combat/  currency/  inventory/  scene/  trade/  template/
      *.ts, *.spec.ts, errors.ts      (error-code -> message mapper, see 1.3)
  server/            I/O only (db, fs, network)
    db/  auth/  uploads/  realtime/  <domain>.ts ...
  platform/          browser/runtime helpers: theme, sound, sound-pref, turn-cue, display flashes
  ui/                design system (see section 2)
  components/        app-aware components (know about the domain or the data shape)
```

Mechanical, low risk, and the `#lib/*` import map makes it a find-and-replace. Do it first and alone, in
its own PR, so later diffs stay readable.

### 1.2 Split `server/` by domain, not by file size

- `server/combat.ts` (522 lines) mixes encounter lifecycle, turn and round ticking, effect expiry,
  fear tracker, spotlight queue and log writing. Split into `combat/encounter.ts`, `combat/turns.ts`,
  `combat/log.ts`, with `index.ts` re-exporting the public API.
- `server/items.ts` (344) holds the item catalogue, inventory, equipment and the edit-permission
  check. Split into `catalogue`, `inventory`, `equipment`.
- `server/currencies.ts` holds both currency definitions and per-character balances.
- `server/trades.ts` (431) is the only server module with a spec (plus `csrf`, `lan`, `session-token`).
  Combat, items, currencies, chat and auth have **no** server-side tests, though they hold the
  transactional rules (permission checks, atomic moves). Add specs against an in-memory DB while
  splitting.
- `emit()` is called from 10 files (25 call sites), often twice in a row
  (`character.updated` + `trade.updated`). Wrap those in named helpers, for example
  `notifyCharacterChanged(campaignId, userId)`, so event types are not scattered as string literals.

### 1.3 Collapse the three error-mapper files

`form-errors.ts`, `inventory-errors.ts` and `template-errors.ts` all do the same job (error code ->
`m.*()` message) and `scene.ts`, `character.ts`, `chat.ts` each invent a variant. Define one
`Result<T, E>` type (today `Parsed<T>` lives in `inventory.ts` and is imported by `currency.ts`, while
other modules inline `{ ok: true; value } | { ok: false; error }` by hand) and one tiny helper
`messageFor(map, code)`. Put each domain's map next to its parser.

### 1.4 Route-level duplication

- `activeCampaignId(locals)` is defined separately in `admin/items` and `admin/currencies`, and
  inlined in `initiative`. 20 route files read `locals.campaign`.
- Role checks are re-typed inline in 9 route files (`role !== 'player' || !locals.campaign` appears in
  `character`, `inventory`, `trade`, `combat`). `guards.ts` already decides which roles reach which
  _route_; the _action-level_ checks should live beside it.
  Add `src/lib/server/require.ts`:
  `requirePlayer(locals)`, `requireGm(locals)`, `requireCampaign(locals)` returning narrowed
  `{ user, campaign }` or throwing `error(403/404)`.
- `fail(400, { action, itemId, error, ...echoedFields })` is hand-built about 99 times. A
  `formFail(action, error, echo?)` helper gives one response shape that components can type once.
- 106 direct `getDb()` calls from 15 files. Fine for a monolith, but route files should not reach
  past `server/*`; keep `getDb()` out of `+page.server.ts` files (check with an ESLint
  `no-restricted-imports` rule).

### 1.5 Oversized Svelte files

| File                           | Lines | Of which `<style>` | Suggestion                                                              |
| ------------------------------ | ----: | -----------------: | ----------------------------------------------------------------------- |
| `display/+page.svelte`         |   629 |                409 | Extract `PartyCard`, `ChipList`, `JoinQr`, `SceneHeader`                |
| `(app)/+layout.svelte`         |   509 |                342 | Extract `AppShell`, `SideNav`, `TabBar` (nav items already in `nav.ts`) |
| `create/+page.svelte`          |   497 |                140 | Extract `Wizard` stepper and per-step sections                          |
| `(app)/admin/+page.svelte`     |   475 |                181 | Extract `CampaignSwitcher`, `InviteCard`, `ToolGrid`                    |
| `(app)/character/+page.svelte` |   423 |                226 | Extract `AbilityGrid`, `EffectList`, `ResourcePanel`                    |
| `(app)/inventory/+page.svelte` |   386 |                142 | Extract `ItemDetails`, `CoinPurse`                                      |

Roughly a third of page code is CSS that belongs to reusable pieces.

## 2. Reusable components still missing

Evidence is the count of files hand-rolling each pattern.

### 2.1 Form kit (highest value)

Raw controls today: `<input>` ×125 in 22 files, `<select>` ×14, `<textarea>` ×10, `<form>` ×59,
`role="alert"` ×35 in 18 files. Only `NumberInput` and `Button` are in the kit; `forms.css` styles
`<label>`s by descendant selector, which forces the `.field` workaround for `NumberInput`.

Build, in `ui/`:

- `Field` (label + control slot + hint + error, wires `aria-describedby` and `aria-invalid`)
- `TextInput`, `TextArea`, `Select`, `Checkbox`, `Switch`, `RadioGroup` (with `defaultValue` handling
  baked in, which AGENTS.md currently warns about by hand)
- `FormError` (`role="alert"`, replaces 35 hand-written paragraphs) and `Notice`/`Banner` for success
  and info
- `Form` wrapper around `use:enhance` that handles pending state, disables the submit button and
  plays the sound cue, so each page stops re-implementing it (58 `use:enhance` uses)
- `ConfirmButton` or `ConfirmDialog`: deletes (item, currency, scene, template, upload) are single
  clicks with **no confirmation** anywhere in the app. Use a native `<dialog>`.

### 2.2 Presentational atoms re-declared per page

| Pattern                                               | Where it is re-implemented                          | Component           |
| ----------------------------------------------------- | --------------------------------------------------- | ------------------- |
| `.muted` / `.hint` text (46 uses; defined 8 times)    | 8 route files plus `tokens.css`                     | `Text` / global     |
| `.badge` (defined 6 times)                            | admin, scenes, trades, chat, trade, TurnOrder       | `Badge`             |
| `.chip` with icon or glyph fallback (3 files)         | display, character, combat                          | `Chip`              |
| Item/effect icon with first-letter fallback           | display, character, inventory, `Slot`, `IconPicker` | `IconTile`          |
| Empty state (`.empty`, "none yet" paragraphs)         | uploads, TurnOrder, most lists                      | `EmptyState`        |
| Bordered list with `.list` / `.list__item`            | items, currencies, templates, trades                | `ListCard`          |
| Back link `admin_back_to_admin` (5 pages)             | admin subpages                                      | `PageHeader`        |
| `<h1>` plus subtitle plus actions (22 pages)          | every page                                          | `PageHeader`        |
| QR SVG with hard-coded `#fff`/`#000` (admin, display) | two copies                                          | `QrCode`            |
| Portrait `<img>` bypassing `PortraitFrame` (4 sites)  | create, TurnOrder, PortraitCapture, scenes          | use `PortraitFrame` |

`.sr-only` is defined 3 times; move it to `tokens.css` next to `.muted`.

### 2.3 Composite components worth extracting

- **`ResourceMeter`**: `Bar` or `Pips` chosen by the template resource kind. The same switch exists
  in `character` and `combat`, and the TV board does its own thing.
- **`PartyMemberCard`**: portrait, name, HP bar, equipped chips, effect chips. Shared by `display`,
  `combat`, `TurnOrder`, `admin/characters`.
- **`Coins`**: currency amount list. Renders in inventory, trade, admin character inventory and
  display.
- **`DataTable`**: none exists today (`<table>` ×0). Admin lists (trades, characters, currencies) use
  ad hoc grids and will need sorting and an empty state at 1.0.
- **`Dialog` / `Drawer`** (native `<dialog>`): item details in inventory is a bespoke panel; the
  ConfirmDialog above needs the same primitive.
- **`Toast`** for action results: success feedback is currently implicit (page re-renders).
- **`Avatar`** (portrait with fallback initial) distinct from the large `PortraitFrame`, for chat
  contacts and the turn order.

### 2.4 Headless helpers (no markup)

- `enhanceForm()` action or helper (see `Form` above).
- `useLive(depends)` hiding `invalidate(CHARACTER_DEPENDENCY)` plumbing so pages opt in declaratively.
- A single date and number formatter backed by Paraglide's locale. `Intl` is not used anywhere, and
  there is one `toLocale` use, so a second language will format wrongly.

## 3. Smaller findings

- **Design tokens leak**: only 4 hard-coded colours in Svelte (`#fff` / `#000` for QR, the
  `rgb(0 6 20 / …)` scrims on the display page, `#fff` in `Button`). Add `--color-scrim` and
  `--color-on-accent` tokens and the rule in AGENTS.md ("do not hard-code colours") becomes true.
- **`lib/components` vs `lib/ui` boundary is unwritten.** Suggested rule: `ui/` has no domain
  knowledge and no `m.*` strings except through props; `components/` may know the data shapes.
  `Icon`, `ThemeToggle` and `SoundToggle` are borderline; decide and document.
- **`Placeholder.svelte`** is still in `components/`. Nothing imports it; remove it, plus the `placeholder_*` messages.
- **Two `+page.server.ts` styles**: some return `{ success: true }`, others `redirect`. Pick one
  convention for "action succeeded" (and let `Form` surface it as a toast).
- **Tests**: unit coverage for pure logic is strong. Gaps are the server transaction layer (section
  1.2) and component behaviour (no `@testing-library/svelte` or Vitest browser tests; only e2e).
  Add component tests as the form kit is built.
- **a11y**: `aria-live` appears in 2 files and `role="status"` in 5. Chat messages, combat turn changes
  and trade state do not announce themselves to screen readers.

## 4. Suggested order

Each step is its own PR so reviews stay small.

1. Move files into the new `lib/` layout, with no behaviour change (1.1).
2. Introduce `Result<T, E>`, `requirePlayer`, `requireGm`, `requireCampaign`, `formFail`; migrate routes
   mechanically (1.3, 1.4).
3. Build the form kit and migrate admin pages first, since they are the most repetitive (2.1).
4. Build `Badge`, `Chip`, `IconTile`, `EmptyState`, `PageHeader`, `ListCard`, `QrCode`; delete the
   duplicated CSS (2.2).
5. Split the six oversized Svelte files using the new parts (1.5, 2.3).
6. Split `combat.ts` and `items.ts` and add server specs while doing it (1.2).
7. `ConfirmDialog` on every destructive action, then `Dialog`, `Toast`, `DataTable` (2.1, 2.3).
8. Update `AGENTS.md`, `docs/DEVELOPMENT.md` and the development guide for the new layout, in the
   same PR as each step.

Steps 1 and 2 have no user-visible effect and can land before any feature work. Steps 3 to 5 should be
verified with `npm run screenshots` on every device and both themes, as the layout changes.

### Progress

- **Step 1, done:** `src/lib` is grouped into `domain/`, `platform/`, `server/`, `ui/` and
  `components/`.
- **Step 2, mostly done:** `Result`/`Outcome`, the `require*` guards and `formFail` exist. Left: the
  combat `{ error: true }` and `effectError`/`errors` failures, the inline checks in uploads and admin
  scenes, and the chat, trade, credentials and sheet result shapes.
- **Step 3, mostly done:** the form kit and `ConfirmButton` exist, and admin, sign-in, creation and play
  pages use them. Left: the template editor's controls and `/logout`. `Switch`, `RadioGroup` and `Notice`
  were not built.
- **Step 4, mostly done:** the display components exist and are in use. Left: lists outside the admin
  item, currency and rule-system pages, `IconPicker`, and the portrait `<img>`s.
- **Step 5, done:** the six large pages are split into `components/`, with `ResourceMeter` shared by
  the character and combat pages. Left: `PartyMemberCard` beyond the TV and a `Coins` component.
- **Step 6, done:** `combat` and `items` are split, and combat, items, currencies, chat and auth have
  server specs.
- **Step 7, confirmations done:** deletes, ending a fight and making a new invite code ask first. One
  click on purpose, because they are quick to redo: removing a status effect or a combatant, taking
  items in admin, cancelling a trade, and advancing a turn or round (though a round cannot be stepped
  back). Left: `Dialog`, `Toast` and `DataTable`.
- **Step 8:** done along with each step.

### Bugs found by the new specs

Fixed:

- Offers from finished trades no longer count as holding an item.
- Changing an item that is on the table now unlocks both sides.
- A staff or TV account can no longer take a character's name.

Still open:

- Removing the last combatant while it is active gives the previous one a second turn in the round.
- Maybe intended: Fear carries over into the next fight.
