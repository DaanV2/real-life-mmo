# Development reference

Scripts, testing and everyday workflows. New here? Start with [Setup](setup.md). How the code is
organised and written is in [Conventions](conventions.md); how it fits together is in
[Architecture](architecture.md).

## Requirements

- Node.js **22.17 or newer** (SvelteKit 3 requires it)
- npm 10+
- Optional: [just](https://just.systems) for the shortcuts in the [justfile](../../justfile)

## Running

```sh
npm install             # also compiles Paraglide messages and runs svelte-kit sync
npm run dev             # http://localhost:5173
npm run dev -- --host   # also reachable from phones on your LAN
```

On first start there are no accounts yet, so every page redirects to **`/setup`** to create the Game
Master account. After that, players register at `/signup` and log in at `/login`.

## Scripts

| Script                   | What it does                                                         |
| ------------------------ | -------------------------------------------------------------------- |
| `npm run dev`            | Vite dev server                                                      |
| `npm run build`          | Production build into `build/`                                       |
| `npm run preview`        | Preview the production build with Vite                               |
| `npm start`              | Run the production build (`node build`)                              |
| `npm run check`          | `svelte-kit sync` + `svelte-check` (types)                           |
| `npm run check:watch`    | The same, in watch mode                                              |
| `npm run lint`           | Prettier check + ESLint                                              |
| `npm run format`         | Prettier write (whole repo; prefer `npx prettier --write <paths>`)   |
| `npm run test:unit`      | Vitest (unit tests in `src/**/*.spec.ts`)                            |
| `npm run test:e2e`       | Playwright (phone / tablet / laptop projects against `node build`)   |
| `npm run screenshots`    | Design review: demo table, every page on 9 devices in light and dark |
| `npm run demo`           | Regenerate the README images and reel in `docs/images/demo/`         |
| `npm test`               | Unit + e2e                                                           |
| `npm run db:generate`    | Generate a new migration in `drizzle/` from the schema               |
| `npm run db:studio`      | Browse the database with Drizzle Studio                              |
| `npm run paraglide`      | Recompile i18n messages (also done by `npm install` and Vite)        |
| `npm run package:bundle` | Build a release zip for this machine into `dist/`                    |
| `npm run docker:build`   | Build the Docker image locally                                       |

`just` recipes: `install`, `build`, `try`, `reset`, `start`, `dev`, `check`, `e2e`, `format`. Run `just` to list them.
`just try` builds and starts on `./data-try` so your real `data/` stays untouched.

## Testing

- **Unit**: Vitest, `*.spec.ts` next to the module. Keep logic in plain `.ts` files so it can be
  tested without Svelte.
- **E2E**: Playwright. Install the browser once with `npx playwright install chromium`. The suite
  builds the app, runs `node build` on port 4173 with a temporary `DATA_DIR`, and covers phone,
  tablet and laptop viewports. Specs import `test` and `expect` from `e2e/fixtures.ts` (see
  [conventions](conventions.md#tests)).
- Before finishing a change run `lint`, `check`, `test:unit` and `build`. Add `test:e2e` when routes,
  auth or layout change. `just check` runs the first three.

## Project layout

```
src/
  hooks.server.ts      startup (migrations, LAN URLs) and the request pipeline
  env.ts               typed env vars, imported via $app/env/private
  routes/
    (auth)/            /setup, /login, /signup (centred card layout)
    (app)/             the app shell and its pages (player, GM and shared)
    create/            character creation wizard
    display/           full-screen TV board
    join/              /join?code=… redirect to /signup
    api/               events (SSE stream), upload, portrait
    uploads/           serves uploaded images
  lib/
    domain/<name>/     pure rules and parsers with their specs
    platform/          events, nav, theme, sound, feedback, QR, env parsing
    server/            database (db/), auth, actions, events bus, combat/, items/, trades, scenes, ...
    ui/                design system: tokens.css, Panel, Bar, Pips, Button, forms, Modal, Table, display atoms
    components/        app-aware components, one folder per screen
    result.ts          Result / Outcome types
messages/en.json       UI strings (Paraglide)
drizzle/               generated migrations (commit them; never edit old ones)
e2e/                   Playwright tests
e2e-screens/           screenshot harness (seeds a demo table, photographs every page) and README demo
scripts/               package-bundle.mjs, reset-data.mjs
docs/                  documentation (index: docs/README.md)
```

## Database changes

1. Edit `src/lib/server/db/schema.ts`.
2. `npm run db:generate`.
3. Commit the new `drizzle/*.sql` and `drizzle/meta/*`. Migrations apply automatically on startup.

## Adding a language

1. Add the locale to `locales` in `project.inlang/settings.json`, e.g. `["en", "nl"]`.
2. Copy `messages/en.json` to `messages/nl.json` and translate the values.

The locale is picked from a cookie, then the browser's `Accept-Language`, then English.
