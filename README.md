# Real-Life MMO

A local-network web app that gives tabletop players an MMO/RPG-style game UI for their characters,
combat, inventory, trade and chat, plus a party board for the TV. Dice stay physical. See
[docs/PLAN.md](docs/PLAN.md) for the full plan.

Built with SvelteKit (Svelte 5, `adapter-node`), SQLite (better-sqlite3 + Drizzle), Paraglide JS i18n
and plain CSS with a pixel-art UI kit. It runs fully offline once installed.

## Requirements

- Node.js **22.17 or newer** (SvelteKit 3 requires it)
- npm 10+

## Quick try-out (with [just](https://just.systems))

```sh
just try            # npm install + npm run build + start on ./data-try (your data/ stays untouched)
just reset          # delete ./data-try to start over (asks first; refuses to touch data/)
just                # list all recipes (start, dev, check, e2e, format)
```

`just try other-folder` uses a different try-out folder. The server prints the LAN address and a QR
code for phones.

## Development

```sh
npm install          # also compiles Paraglide messages and runs svelte-kit sync
npm run dev          # http://localhost:5173
npm run dev -- --host   # also reachable from phones on your LAN
```

On first start there are no accounts yet, so every page redirects to **`/setup`** to create the Game
Master account. After that, players register at `/signup` and log in at `/login`.

### Scripts

| Script                | What it does                                                       |
| --------------------- | ------------------------------------------------------------------ |
| `npm run dev`         | Vite dev server                                                    |
| `npm run build`       | Production build into `build/`                                     |
| `npm run preview`     | Preview the production build with Vite                             |
| `npm start`           | Run the production build (`node build`)                            |
| `npm run check`       | `svelte-kit sync` + `svelte-check` (types)                         |
| `npm run lint`        | Prettier check + ESLint                                            |
| `npm run format`      | Prettier write                                                     |
| `npm run test:unit`   | Vitest (unit tests in `src/**/*.spec.ts`)                          |
| `npm run test:e2e`    | Playwright (phone / tablet / laptop projects against `node build`) |
| `npm test`            | Unit + e2e                                                         |
| `npm run db:generate` | Generate a new migration in `drizzle/` from the schema             |
| `npm run paraglide`   | Recompile i18n messages (also done by `npm install` and Vite)      |

For e2e tests, install the browser once: `npx playwright install chromium`.

## Production

```sh
npm ci
npm run build
npm ci --omit=dev --ignore-scripts   # optional: drop dev dependencies
node --env-file-if-exists=.env build # or: npm start (does not read .env)
```

The server prints its LAN URLs and a QR code on start. Players open that URL on their phones.

Files that must sit together in the working directory at runtime:

- `build/`: the compiled app
- `drizzle/`: migration SQL, **applied automatically on startup** (resolved against the current
  working directory; override with `MIGRATIONS_DIR`)
- `package.json` and `node_modules/` with the production dependencies (`better-sqlite3`,
  `@node-rs/argon2`, `qrcode-terminal`). Both database and hashing libraries are native and installed
  per platform, so run `npm ci --omit=dev` on (or for) the target OS/CPU.

## Configuration

Set these as environment variables or in a `.env` file (see [.env.example](.env.example)). All are
optional.

| Variable          | Default   | Description                                                                   |
| ----------------- | --------- | ----------------------------------------------------------------------------- |
| `PORT`            | `3000`    | HTTP port                                                                     |
| `HOST`            | `0.0.0.0` | Interface to bind (all interfaces, so phones on the LAN can connect)          |
| `DATA_DIR`        | `./data`  | Where `app.db` (SQLite) and uploads live                                      |
| `MAX_UPLOAD_MB`   | `10`      | Upload size limit. Also set `BODY_SIZE_LIMIT` (e.g. `10M`) for adapter-node   |
| `ORIGIN`          | unset     | Public URL. Only needed behind a reverse proxy or custom hostname (see below) |
| `MIGRATIONS_DIR`  | `drizzle` | Folder with migration SQL, relative to the working directory                  |
| `BODY_SIZE_LIMIT` | `512K`    | adapter-node request body limit                                               |

### LAN access, CSRF and cookies

The app is reached over plain `http://` at whatever IP the host machine has, so it cannot know its
own origin in advance. SvelteKit's built-in origin check is therefore replaced by a host-based check
(`src/lib/server/csrf.ts`). A form POST is accepted only when its `Origin` host matches the `Host`
header. This works out of the box for any LAN IP without setting `ORIGIN`. Session cookies are
`HttpOnly; SameSite=Lax` and deliberately **not** `Secure`, because browsers drop Secure cookies on
plain http.

## Data

Everything that matters lives in `DATA_DIR` (default `./data`): the SQLite database `app.db` and,
later, `uploads/`. Back up that folder to keep your campaign; delete it to start fresh.

## Project layout

```
src/
  hooks.server.ts        startup (migrations, LAN URLs), CSRF, i18n, sessions, route guards
  env.ts                 typed env vars, imported via $app/env/private
  lib/server/db/         Drizzle schema + connection + migrator
  lib/server/auth.ts     argon2 hashing, DB-backed sessions, cookies
  lib/ui/                pixel UI kit (Panel, Bar, Pips, Button, Slot, Tooltip, Tabs, tokens.css)
  routes/(auth)/         /setup, /login, /signup
  routes/(app)/          app shell (bottom tabs on phones, side nav on tablet+) and pages
  routes/display/        full-screen TV board (no nav)
messages/en.json         UI strings (Paraglide)
drizzle/                 generated migrations
e2e/                     Playwright tests
```

## Adding a language

1. Add the locale to `locales` in `project.inlang/settings.json`, e.g. `["en", "nl"]`.
2. Copy `messages/en.json` to `messages/nl.json` and translate the values.

The locale is picked from a cookie, then the browser's `Accept-Language`, then English.
