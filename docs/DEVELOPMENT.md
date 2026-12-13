# Development reference

For a first-time walkthrough see [Development setup](guides/development-setup.md). Code conventions
(SvelteKit 3 differences, UI kit rules, i18n, database workflow) are in [../AGENTS.md](../AGENTS.md).

## Requirements

- Node.js **22.17 or newer** (SvelteKit 3 requires it)
- npm 10+
- Optional: [just](https://just.systems) for the shortcuts in the [justfile](../justfile)

## Running

```sh
npm install             # also compiles Paraglide messages and runs svelte-kit sync
npm run dev             # http://localhost:5173
npm run dev -- --host   # also reachable from phones on your LAN
```

On first start there are no accounts yet, so every page redirects to **`/setup`** to create the Game
Master account. After that, players register at `/signup` and log in at `/login`.

## Scripts

| Script                | What it does                                                         |
| --------------------- | -------------------------------------------------------------------- |
| `npm run dev`         | Vite dev server                                                      |
| `npm run build`       | Production build into `build/`                                       |
| `npm run preview`     | Preview the production build with Vite                               |
| `npm start`           | Run the production build (`node build`)                              |
| `npm run check`       | `svelte-kit sync` + `svelte-check` (types)                           |
| `npm run lint`        | Prettier check + ESLint                                              |
| `npm run format`      | Prettier write (whole repo; prefer `npx prettier --write <paths>`)   |
| `npm run test:unit`   | Vitest (unit tests in `src/**/*.spec.ts`)                            |
| `npm run test:e2e`    | Playwright (phone / tablet / laptop projects against `node build`)   |
| `npm run screenshots` | Design review: demo table, every page on 9 devices in light and dark |
| `npm test`            | Unit + e2e                                                           |
| `npm run db:generate` | Generate a new migration in `drizzle/` from the schema               |
| `npm run paraglide`   | Recompile i18n messages (also done by `npm install` and Vite)        |

`just` recipes: `try`, `reset`, `start`, `dev`, `check`, `e2e`, `format`. Run `just` to list them.
`just try` builds and starts on `./data-try` so your real `data/` stays untouched.

## Testing

- **Unit**: Vitest, `*.spec.ts` next to the module. Keep logic in plain `.ts` files so it can be
  tested without Svelte.
- **E2E**: Playwright. Install the browser once with `npx playwright install chromium`. The suite
  builds the app, runs `node build` on port 4173 with a temporary `DATA_DIR`, and covers phone,
  tablet and laptop viewports. Import `test` and `expect` from `e2e/fixtures.ts`, not
  `@playwright/test`: its `test` closes every context a test opens with `browser.newContext()`.
  Left open, their live-update streams reload on every server event and slow later tests a lot.
- Before finishing a change run `lint`, `check`, `test:unit` and `build`. Add `test:e2e` when routes,
  auth or layout change. `just check` runs the first three.

## Project layout

`src/lib` is grouped by role: `domain/<name>/` (pure rules and parsers, unit tested: auth, character,
chat, combat, currency, inventory, scene, template, trade, upload), `platform/` (events, nav, theme,
sound, feedback, qr, env parsing), `server/` (database and other I/O), `ui/` (design system) and
`components/` (app-aware components). Import with `#lib/domain/<name>/<file>.ts`.

```
src/
  hooks.server.ts        startup (migrations, LAN URLs), CSRF, i18n, sessions, route guards
  env.ts                 typed env vars, imported via $app/env/private
  lib/domain/auth/guards.ts        pure route-guard logic (PUBLIC_ROUTES, ROLE_ROUTES)
  lib/platform/nav.ts           navigation items
  lib/server/db/         Drizzle schema + connection + migrator
  lib/server/auth.ts     argon2 hashing, DB-backed sessions, cookies
  lib/server/actions.ts  requireGm/requirePlayer/requireCampaign and formFail for form actions
  lib/result.ts          shared Result/Outcome types for parsers and server writes
  lib/platform/events.ts        realtime event types and the pure `shouldDeliver` rules (unit tested)
  lib/server/events.ts   in-process event bus; `emit()` after a write, SSE streams subscribe
  routes/api/events/     the Server-Sent Events stream, opened once by the (app) layout
  lib/ui/                glass UI kit: Panel, Bar, Pips, Button, Slot, Tooltip, Tabs; forms (Form, TextInput,
                         TextArea, Select, Checkbox, FormError); display (PageHeader, Badge, Chip, IconTile,
                         EmptyState, DividedList, QrCode); tokens.css
  routes/(auth)/         /setup, /login, /signup
  routes/(app)/          app shell (bottom tabs on phones, side nav on tablet+) and pages
  routes/display/        full-screen TV board (no nav); subscribes to the same SSE stream
  routes/api/upload/     one-file-per-request image upload (rules in lib/domain/upload/upload-rules.ts)
  lib/server/lan.ts      LAN URLs + startup banner; server/qr.ts draws QR codes as SVG (lib/platform/qr.ts)
  lib/server/scenes.ts   scenes + the active scene (emits `scene.changed`)
  lib/domain/combat/initiative.ts    combat rules (turn order, rounds, effect countdown; unit tested)
  lib/server/combat/     encounter, turns and combat log (emits `initiative.updated`)
  lib/server/items/      item library, inventory and equipment
  lib/components/        app-aware components, one folder per screen
  lib/platform/feedback.ts      animation/sound rules: sound table, event-to-sound mapping (unit tested)
  lib/platform/sound.svelte.ts  WebAudio blips + per-device preference (localStorage, off by default)
  lib/ui/motion.ts       the `pop` transition (honours reduced motion)
messages/en.json         UI strings (Paraglide)
drizzle/                 generated migrations (commit them, never edit old ones)
e2e/                     Playwright tests
e2e-screens/             Screenshot harness: seed.shots.ts builds a demo table, shoot.shots.ts photographs it
docs/                    documentation (see docs/README.md)
scripts/                 package-bundle.mjs, reset-data.mjs
```

## Database changes

1. Edit `src/lib/server/db/schema.ts`.
2. `npm run db:generate`.
3. Commit the new `drizzle/*.sql` and `drizzle/meta/*`. Migrations apply automatically on startup.

## Adding a language

1. Add the locale to `locales` in `project.inlang/settings.json`, e.g. `["en", "nl"]`.
2. Copy `messages/en.json` to `messages/nl.json` and translate the values.

The locale is picked from a cookie, then the browser's `Accept-Language`, then English.
