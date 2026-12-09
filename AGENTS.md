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
npm run build          # output: build/
npm run db:generate    # after editing src/lib/server/db/schema.ts
```

Before you finish a change, run `lint`, `check`, `test:unit` and `build`. Run `test:e2e` when routes,
auth or layout change. CI uses the same npm script names, so do not rename them.

Only format files you touched (`npx prettier --write <paths>`). `npm run format` rewrites the whole
repo. `docs/PLAN.md` is prettier-ignored on purpose; do not reformat it.

## Layout and conventions

- `src/hooks.server.ts`: `init` runs migrations and logs LAN URLs at startup. `handle` is
  `sequence(csrf, paraglide, session, guards)`.
- Route guards are pure logic in `src/lib/guards.ts` (unit tested). Add new protected routes there
  (`PUBLIC_ROUTES`, `ROLE_ROUTES`), not in individual pages.
- Roles: `gm`, `player`, `display`. `locals.user` is `{ id, username, role } | null`.
- Route groups: `(auth)` holds setup/login/signup (centered card), and `(app)` holds the shell
  (bottom tab bar under 768px, side nav above). `/display` and `/logout` sit outside both groups.
  The nav items live in `src/lib/nav.ts`.
- **Database**: edit `src/lib/server/db/schema.ts`, then run `npm run db:generate` and commit the new
  `drizzle/*.sql` and `drizzle/meta/*`. Never edit an existing migration. Migrations apply
  automatically at startup from `./drizzle` (relative to cwd, or `MIGRATIONS_DIR`). Use `getDb()`.
  Never open the DB at module top level, because the build imports server modules.
- **Auth**: passwords use argon2 (`hashPassword`/`verifyPassword`). The session token lives only in
  the cookie, and the DB stores its SHA-256. The cookie is `httpOnly`, `sameSite: 'lax'`,
  `secure: false` (plain http on the LAN; keep it that way).
- **CSRF**: SvelteKit's check is off (`csrf.trustedOrigins: ['*']`) because the origin is unknown on
  LAN IPs. `src/lib/server/csrf.ts` enforces "Origin host == Host header" instead. Do not remove it.
- **i18n**: every user-facing string goes in `messages/en.json` and is used as
  `m.key()` (`import { m } from '#lib/paraglide/messages.js'`). Keys are snake_case and prefixed by
  area (`nav_`, `login_`, `error_`...). `src/lib/paraglide/` is generated and gitignored.
- **UI kit** (`src/lib/ui/`): use the design tokens in `tokens.css` (`--color-*`, `--space-*`,
  `--px`, `--font-pixel`, `--font-body`) and do not hard-code colours. Pixel borders are made with
  stepped `box-shadow` (see `Panel.svelte`); there is no `border-radius`. Fonts are self-hosted via
  `@fontsource`, never from a CDN. The palette is original; do not copy any specific game's look.
  Keep tap targets at 44px or more, keep things keyboard-accessible, and respect
  `prefers-reduced-motion`.
- Svelte 5 runes only (`$state`, `$derived`, `$props`, snippets, `onclick=`); runes mode is forced.
- Inputs pre-filled from a form action result use `defaultValue={form?.x}`, not `value=`: `value` is re-applied on hydration and wipes what a player already typed on a slow phone.
- Put pure logic in plain `.ts` modules with a `*.spec.ts` next to them, and keep `.svelte` files
  thin. Keep `$app/*` imports out of unit-tested modules; pass values in as arguments.
- Shared component prop types go in `src/lib/ui/types.ts`, not in `<script module>`, because ESLint's
  type-aware rules cannot see types exported from `.svelte` files.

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
