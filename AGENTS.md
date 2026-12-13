# AGENTS.md

Guidance for AI coding agents working in this repository. Read [docs/PLAN.md](docs/PLAN.md) first.
It is the source of truth for scope, roles, routes, data model and milestones.

## What this is

Real-Life MMO is a local-network SvelteKit app. It gives tabletop players a video-game-style UI for
characters, combat, inventory, trade and chat, plus a TV party board. It runs as one Node process on
a laptop at the table and is reached from phones over plain `http://<lan-ip>:3000`. There are no
external services, and it must work fully offline.

## Stack (versions matter)

- **SvelteKit 3** + **Svelte 5 (runes only)**, `adapter-node`, Vite 8, TypeScript 6
- **SQLite** via `better-sqlite3` + **Drizzle ORM** (`drizzle-kit` for migrations)
- **Paraglide JS 3** (inlang) for i18n
- Auth: `@node-rs/argon2` + hand-rolled DB sessions (no Lucia, no better-auth)
- Tests: Vitest (unit), Playwright (e2e)
- Node >= 22.17, npm (lockfile: `package-lock.json`)

SvelteKit 3 differs from SvelteKit 2. Do not assume v2 APIs:

- There is **no `svelte.config.js`**. Kit options (adapter, csrf, ...) go in `sveltekit({...})` in
  `vite.config.ts`.
- **`$lib` is gone.** Use the `#lib` subpath import (package.json `imports`). Include the file
  extension: `#lib/server/auth.ts`, `#lib/ui/index.ts`, `#lib/paraglide/messages.js`. Relative
  imports inside `src/lib` may stay extensionless.
- Env vars are declared in `src/env.ts` with `defineEnvVars` and imported from `$app/env/private`
  (server) or `$app/env/public`. `browser`, `dev` and `building` come from `$app/env`.
- `resolve()` from `$app/paths` takes a **route ID** when the argument starts with `/`, including
  groups: `resolve('/(app)/character')`, `resolve('/(auth)/login')`. Use `resolve()` for all
  internal links.

## Commands

```sh
npm install            # runs `prepare`: paraglide compile + svelte-kit sync
npm run dev
npm run lint           # prettier --check . && eslint .
npm run check          # svelte-kit sync && svelte-check
npm run test:unit      # vitest run
npm run test:e2e       # playwright test (builds, runs `node build` on :4173 with a temp DATA_DIR)
npm run screenshots    # design review: seeds a demo table, shoots every page on 9 devices x light/dark into ./screenshots
npm run build          # output: build/
npm run db:generate    # after editing src/lib/server/db/schema.ts
```

Before you finish a change, update the docs (see [Documentation](#documentation)), then run `lint`,
`check`, `test:unit` and `build`. Run `test:e2e` when routes,
auth or layout change. CI uses the same npm script names, so do not rename them.

Only format files you touched (`npx prettier --write <paths>`). `npm run format` rewrites the whole
repo. `docs/PLAN.md` is prettier-ignored on purpose; do not reformat it.

## Layout and conventions

- **`src/lib` layout**: `domain/<name>/` holds pure rules, parsers, error mappers and their specs
  (`character`, `chat`, `combat`, `currency`, `inventory`, `scene`, `trade`, `template`, `auth`,
  `upload`). `platform/` holds cross-cutting runtime helpers (events, nav, theme, sound, feedback, qr,
  env parsing). `server/` is I/O only. `ui/` is the design system (no domain knowledge).
  `components/` are app-aware components, grouped by screen (`admin/`,
  `character/`, `create/`, `display/`, `inventory/`, `shell/`); shared ones sit at its root. Keep route
  files thin: state and data stay in the page, markup and styles go into components. Put new pure logic in the matching `domain/` folder, with
  its `*.spec.ts` beside it.
- `src/hooks.server.ts`: `init` runs migrations and logs LAN URLs at startup. `handle` is
  `sequence(csrf, paraglide, campaign, session, guards)`.
- **Realtime**: after writing data other people see, call `emit()` from `src/lib/server/events.ts`.
  Who receives what is decided by `shouldDeliver` in `src/lib/platform/events.ts`. The `(app)` layout opens
  one SSE stream (`/api/events`) and calls `invalidate(CHARACTER_DEPENDENCY)`; loads that show
  live data call `depends(CHARACTER_DEPENDENCY)`. Chat events (`chat.message`, `fromUserId` + recipient
  `userId`) reach only those two users and invalidate `CHAT_DEPENDENCY` instead. Forms that stay open while others edit use
  `defaultValue`. Playwright must not wait for `networkidle` in `(app)` pages (the stream never idles). E2E specs import
  `test` and `expect` from `e2e/fixtures.ts`, which closes the extra contexts a test opens (open ones
  keep streaming and slow the whole run).
- **Uploads**: categories and who may use them are in `src/lib/domain/upload/upload-rules.ts`. The upload page
  posts one file per request to `/api/upload` (portraits use `/api/portrait`); files are served by
  `/uploads/[category]/[file]`. Scenes live in `src/lib/server/scenes.ts` and emit `scene.changed`.
  `/display` loads the party with `listParty()` and reuses `LiveUpdates` for live data.
- Route guards are pure logic in `src/lib/domain/auth/guards.ts` (unit tested). Add new protected routes there
  (`PUBLIC_ROUTES`, `ROLE_ROUTES`), not in individual pages.
- Roles: `gm`, `player`, `display`. `locals.user` is `{ id, username, role } | null`.
- **Actions and results**: in `+page.server.ts` use `requireGm`, `requirePlayer` and `requireCampaign`
  from `#lib/server/actions.ts` instead of re-checking `locals`, and return failures with
  `formFail(code, echoedFields?, status = 400)` (it builds `{ ...fields, error }` and keeps literal
  types, so no `as const`). Parsers and server writes return `Result<T, E>` / `Outcome<E>` from
  `#lib/result.ts` (`{ ok: true, value }` or `{ ok: false, error }`); do not invent new shapes.
- Route groups: `(auth)` holds setup/login/signup (centered card), and `(app)` holds the shell
  (bottom tab bar under 768px, side nav above). `/display` and `/logout` sit outside both groups.
  The nav items live in `src/lib/platform/nav.ts`.
- **Database**: edit `src/lib/server/db/schema.ts`, then run `npm run db:generate` and commit the new
  `drizzle/*.sql` and `drizzle/meta/*`. Never edit an existing migration. Migrations apply
  automatically at startup from `./drizzle` (relative to cwd, or `MIGRATIONS_DIR`). Use `getDb()`.
  Never open the DB at module top level, because the build imports server modules.
- **Currency and items**: a campaign has coin types (`currencies`, seeded with "Gold" by `insertCampaign`);
  balances are `character_coins` and trade offers `trade_coin_offers`, always `currency id -> amount`
  (`#lib/domain/currency/currency.ts`). Players may create items (`items.createdBy`) and edit or delete only their own
  while nobody else holds them or offers them in an open trade (changing or deleting an offered item
  unlocks both sides, via `unlockTradesWith`); the check lives in `canPlayerEditItem` and runs inside the
  write transaction in `server/items/catalogue.ts`.
- **Large server modules** are folders behind a re-export file: `server/combat/` (encounter, turns, log)
  and `server/items/` (catalogue, inventory, equipment). Import `server/combat.ts` / `server/items.ts`.
  Server specs run against an in-memory database (see `server/trades.spec.ts`); add one with each new
  write rule. Every action taking an item or currency id must check it
  belongs to `locals.campaign`.
- **Auth**: passwords use argon2 (`hashPassword`/`verifyPassword`). The session token lives only in
  the cookie, and the DB stores its SHA-256. The cookie is `httpOnly`, `sameSite: 'lax'`,
  `secure: false` (plain http on the LAN; keep it that way).
- **CSRF**: SvelteKit's check is off (`csrf.trustedOrigins: ['*']`) because the origin is unknown on
  LAN IPs. `src/lib/server/csrf.ts` enforces "Origin host == Host header" instead. Do not remove it.
- **i18n**: every user-facing string goes in `messages/en.json` and is used as
  `m.key()` (`import { m } from '#lib/paraglide/messages.js'`). Keys are snake_case and prefixed by
  area (`nav_`, `login_`, `error_`...). `src/lib/paraglide/` is generated and gitignored.
- **UI kit** (`src/lib/ui/`): the look is a blue holographic "system window" floating in drifting mist:
  frosted-glass panels (blurred backdrop, hairline edge, rounded corners), glowing accents, light and
  dark themes. Use the design tokens in `tokens.css` (`--color-*`, `--space-*`, `--radius-*`,
  `--font-display` for headings, buttons and labels, `--font-body` for everything else) and do not
  hard-code colours or font families. `--color-admin` marks GM-only actions and nav items (always pair
  it with a text label, never colour alone; destructive buttons stay `--color-danger`). Fonts are
  self-hosted via `@fontsource`, never from a CDN. The palette is original; do not copy any specific
  game's look. Keep tap targets at 44px or more, keep things keyboard-accessible, and respect
  `prefers-reduced-motion`. Review layout changes with `npm run screenshots` (every device, both
  themes, fails on sideways overflow).
- **Motion and sound**: animate with `pop` from `src/lib/ui/motion.ts` or CSS keyframes (tokens.css
  zeroes CSS animations under reduced motion). Sounds are named in `src/lib/platform/feedback.ts`
  and played with `play()` from `#lib/platform/sound.svelte.ts`; they are off until the device opts in.
- Svelte 5 runes only (`$state`, `$derived`, `$props`, snippets, `onclick=`); runes mode is forced.
- Inputs pre-filled from a form action result use `defaultValue={form?.x}`, not `value=`: `value` is re-applied on hydration and wipes what a player already typed on a slow phone.
- **Forms**: build them from the UI kit, not raw markup. `Form` (`use:enhance`, `pending` state, `reset`),
  `TextInput`, `TextArea`, `Select`, `Checkbox` (label + control + optional `hint` / `error`, wired with
  `aria-describedby`), `Field` for custom controls, `FormError` for the form-level `role="alert"`. A
  create or edit form that would crowd a page goes in `Modal` (`bind:open`, content mounts only
  while open, close it from the `Form`'s `onsuccess`; a failed action keeps it open with its
  `FormError`). A list of records uses `Table` (`columns`, a `th scope="row"` first cell,
  `data-label` on cells that need a caption when narrow rows stack, buttons in
  `td.table__actions > .table__buttons`), with editing in a `Modal`. A
  destructive action uses `ConfirmButton` (`#lib/components/ConfirmButton.svelte`, a native `<dialog>`)
  inside a `Form`. Classes passed to `Form` need `:global()` in the page style. `Form` without `action` posts to the default action; `bare` drops the stacked
  layout for button rows and inline fields (compact inline inputs stay raw, with an `aria-label`). Only
  `/logout` and the template editor still use raw forms or controls.
- **Display atoms**: before writing page CSS, use `PageHeader` (back link, `h1`, intro), `Badge`
  (`solid` / `outline` / `neutral`), `Chip` and `IconTile` (picture with first-letter fallback),
  `EmptyState`, `DividedList` and `QrCode` from the UI kit. Secondary text is the global `.muted`; do not
  redefine it in a page. A class passed to a component needs `:global()` in the page style.
- Put pure logic in plain `.ts` modules with a `*.spec.ts` next to them, and keep `.svelte` files
  thin. Keep `$app/*` imports out of unit-tested modules; pass values in as arguments.
- Shared component prop types go in `src/lib/ui/types.ts`, not in `<script module>`, because ESLint's
  type-aware rules cannot see types exported from `.svelte` files.

## Documentation

Docs are part of the change, not a follow-up. Before you finish any task, ask "what would a host,
player or contributor need to learn about this?" and update the docs in the same change.

Map ([docs/README.md](docs/README.md) is the index):

- `README.md`: short pitch, three ways to get running, links. Keep it brief; do not put
  developer or deployment detail back into it.
- `docs/guides/hosting-a-game.md`: install and run for GMs (bundle, Docker, source), firewall, first setup.
- `docs/guides/joining-as-a-player.md`: what players do on their phone.
- `docs/guides/development-setup.md`: contributor walkthrough, plus the "which doc do I update" table.
- `docs/DEVELOPMENT.md`: scripts, layout, testing, DB workflow, adding a language.
- `docs/DEPLOYMENT.md`: runtime files, env vars, LAN/CSRF/cookies, data, upgrading.
- `docs/RELEASING.md`: CI, commit conventions, release flow.
- `docs/PLAN.md`: scope, roles, routes, data model, milestones.

Update when you:

- add, remove or rename an npm script, just recipe or required tool: `docs/DEVELOPMENT.md`, the
  development guide, and the command list above.
- add or change an env var: `src/env.ts`, `.env.example`, the table in `docs/DEPLOYMENT.md`, and
  the env list below.
- change install, start, Docker or bundle behaviour: `docs/guides/hosting-a-game.md`,
  `docs/DEPLOYMENT.md`, `docs/RELEASING.md`.
- add or change a user-facing flow, route or role: the relevant guide, and `docs/PLAN.md` if scope or
  routes changed (it is prettier-ignored; edit it by hand).
- change a convention or the layout agents rely on: this file.

Rules: write what is true now, never document features that are not built (mark planned work in
`docs/PLAN.md` only). Use relative links and check they resolve. Run `npx prettier --check` on the
docs you touched (not `docs/PLAN.md`). A docs-only PR uses a `docs:` title. If a change needs no doc
update, say so in the PR description.

## Runtime and deployment facts

- Production command: `node build` from a directory containing `build/`, `drizzle/`, `package.json`
  and production `node_modules`. `node build` does not read `.env`; use
  `node --env-file-if-exists=.env build`.
- Production dependencies are native and per platform: `better-sqlite3` (ships prebuilds; its
  install script is denied in `allowScripts`) and `@node-rs/argon2` (optional platform package).
- Env: `PORT` (3000), `HOST` (0.0.0.0), `DATA_DIR` (./data), `MAX_UPLOAD_MB` (10, pair with
  adapter-node `BODY_SIZE_LIMIT`), `ORIGIN` (optional), `MIGRATIONS_DIR` (drizzle).
- All state is in `DATA_DIR` (`app.db` plus future `uploads/`).
- CI/CD, Docker and the release bundle live in `.github/`, `Dockerfile`, `docker-compose.yml`,
  `scripts/package-bundle.mjs`, `start.sh` and `start.bat`. See
  [docs/RELEASING.md](docs/RELEASING.md). PR titles and commits follow **Conventional Commits**
  (`feat:`, `fix:`, `chore:`...).
