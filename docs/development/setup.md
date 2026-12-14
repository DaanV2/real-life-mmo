# Development setup

A first-time walkthrough from clone to pull request. For scripts and testing details see
[Development reference](reference.md); for how to write code here see [Conventions](conventions.md).

## 1. Install prerequisites

- **Node.js 22.17 or newer** and npm 10+ (check with `node -v`).
- **Git**.
- Optional: [just](https://just.systems) (`winget install Casey.Just`, `brew install just`, ...).

You do not need to install SQLite or any database; it is embedded. Native modules (`better-sqlite3`,
`@node-rs/argon2`) ship prebuilt binaries, so no compiler is needed on common platforms.

## 2. Clone and install

```sh
git clone https://github.com/DaanV2/real-life-mmo.git
cd real-life-mmo
npm install
```

`npm install` also compiles the i18n messages (`src/lib/paraglide/`, generated and gitignored) and
runs `svelte-kit sync`. If imports from `#lib/paraglide/messages.js` fail later, run
`npm run paraglide`.

## 3. Run the dev server

```sh
npm run dev
```

Open <http://localhost:5173>. The first visit redirects to `/setup`: create a Game Master account.
Data is stored in `./data` (gitignored).

To test on a real phone, run `npm run dev -- --host` (or `just dev`) and open
`http://<your-lan-ip>:5173` from a phone on the same Wi-Fi.

## 4. Verify your setup

```sh
npm run lint
npm run check
npm run test:unit
npm run build
```

For end-to-end tests install the browser once, then run them:

```sh
npx playwright install chromium
npm run test:e2e
```

Changed a layout? `npm run screenshots` builds the app, seeds a demo table (GM, five players, items,
coins, a scene, a fight, chat, a trade) and saves a PNG of every page on phone, tablet, laptop and TV
sizes (portrait and landscape, light and dark) to `screenshots/<device>-<theme>/`. It fails when a
page scrolls sideways. Open the PNGs and look at them; the folder is git-ignored.

Changed a screen the README shows? `npm run demo` seeds the same demo table and rewrites the
committed images in `docs/images/demo/`: the TV board in both themes, three phone screens, the GM
admin page and `reel.png`, an animated PNG tour with captions. Look at them, then commit them with
your change.

## 5. Make a change

1. Create a branch: `git switch -c feat/my-change`.
2. Follow the [Conventions](conventions.md): `#lib` imports, Svelte 5 runes, UI-kit
   tokens, strings in `messages/en.json`, pure logic in `.ts` with a `*.spec.ts`.
3. Changing the database? Edit `src/lib/server/db/schema.ts`, run `npm run db:generate`, and commit
   the generated `drizzle/` files.
4. Update the documentation if behaviour, setup, configuration or scripts changed (see below).
5. Format only the files you touched: `npx prettier --write <paths>`.
6. Run lint, check, unit tests and build (add e2e when routes, auth or layout changed).

## 6. Open a pull request

PRs are squash-merged and the **title becomes the commit message**, so it must follow
[Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`...).
CI runs lint, type check, unit and e2e tests, build and a Docker build. See
[Releasing](releasing.md).

## Which doc do I update?

Docs are part of the change. Write what is true now; planned work goes only in the roadmap.

| You changed...                              | Update                                                          |
| ------------------------------------------- | --------------------------------------------------------------- |
| Install, run or upgrade steps for hosts     | [Hosting a game](../guides/hosting-a-game.md)                   |
| What the GM does during play                | [Running a game](../guides/running-a-game.md)                   |
| What players see or do                      | [Joining as a player](../guides/joining-as-a-player.md)         |
| Env vars, runtime files, data, CSRF/cookies | [Deployment](../deployment.md), `.env.example` and `src/env.ts` |
| Scripts, tooling, testing                   | [Development reference](reference.md) and this guide            |
| Routes, roles, data model, events           | [Architecture](architecture.md)                                 |
| How minigames are written                   | [Writing a minigame](minigames.md)                              |
| A code convention or the folder layout      | [Conventions](conventions.md)                                   |
| CI, labels, release or packaging            | [Releasing](releasing.md)                                       |
| Planned work or a known issue               | [Roadmap](../roadmap.md)                                        |

## Troubleshooting

| Symptom                                    | Fix                                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| Cannot find `#lib/paraglide/messages.js`   | `npm run paraglide`                                                                 |
| Type errors about `$app/...` after pulling | `npm run check` (runs `svelte-kit sync`)                                            |
| `better-sqlite3` fails to load             | Wrong Node version or platform; reinstall with `rm -rf node_modules && npm install` |
| Playwright cannot find a browser           | `npx playwright install chromium`                                                   |
| Port 5173 or 4173 in use                   | Stop the other process; the e2e suite uses 4173                                     |
