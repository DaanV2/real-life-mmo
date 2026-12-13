# AGENTS.md

Instructions for AI coding agents. The project's real documentation is written for people and
applies to you too:

- [docs/development/conventions.md](docs/development/conventions.md): how code is organised and
  written. **Read it before editing code.**
- [docs/development/architecture.md](docs/development/architecture.md): roles, routes, data model,
  request pipeline, realtime events.
- [docs/development/reference.md](docs/development/reference.md): scripts, testing, layout.
- [docs/roadmap.md](docs/roadmap.md): what is planned and not built.

## What this is

Real-Life MMO is a local-network SvelteKit app that gives tabletop players a video-game-style UI
for characters, combat, inventory, trade and chat, plus a TV party board. It runs as one Node
process on a laptop and is reached from phones over plain `http://<lan-ip>:3000`. No external
services; it must work fully offline.

## Do not assume SvelteKit 2

This is SvelteKit 3 + Svelte 5 (runes only), Vite 8, TypeScript 6, Node >= 22.17, npm. Most
mistakes come from v2 habits:

- No `svelte.config.js`: Kit options go in `sveltekit({...})` in `vite.config.ts`.
- No `$lib`: use `#lib/...` with the file extension (`#lib/server/auth.ts`,
  `#lib/paraglide/messages.js`).
- Env vars come from `src/env.ts` via `$app/env/private` / `$app/env/public`; `browser`, `dev`,
  `building` from `$app/env`.
- `resolve()` from `$app/paths` takes route IDs with groups: `resolve('/(app)/character')`.

## Commands

```sh
npm install            # runs `prepare`: paraglide compile + svelte-kit sync
npm run dev
npm run lint           # prettier --check . && eslint .
npm run check          # svelte-kit sync && svelte-check
npm run test:unit      # vitest run
npm run test:e2e       # playwright test (builds, runs `node build` on :4173 with a temp DATA_DIR)
npm run screenshots    # every page on 9 devices x light/dark into ./screenshots; fails on sideways overflow
npm run demo           # regenerate the committed README images and reel in docs/images/demo/
npm run build          # output: build/
npm run db:generate    # after editing src/lib/server/db/schema.ts
```

CI uses the same script names; do not rename them.

## Before you finish a change

1. Update the docs in the same change (see below).
2. Format only the files you touched: `npx prettier --write <paths>`. Never run `npm run format`.
3. Run `lint`, `check`, `test:unit` and `build`. Also run `test:e2e` when routes, auth or layout
   change, and `screenshots` (then look at the PNGs) when layout changes.
4. PR titles and commits follow Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`...). A
   docs-only PR uses `docs:`. If a change needs no doc update, say so in the PR description.

## Documentation

Docs are part of the change, not a follow-up. Ask "what would a host, player or contributor need
to learn about this?" The "which doc do I update" table in
[docs/development/setup.md](docs/development/setup.md#which-doc-do-i-update) maps changes to files.
In short:

- npm script, just recipe or required tool: `docs/development/reference.md`,
  `docs/development/setup.md` and the command list above.
- Env var: `src/env.ts`, `.env.example` and the table in `docs/deployment.md`.
- Install, start, Docker or bundle behaviour: `docs/guides/hosting-a-game.md`,
  `docs/deployment.md`, `docs/development/releasing.md`.
- User-facing flow: the matching guide in `docs/guides/`. Routes, roles, tables or events:
  `docs/development/architecture.md`.
- A convention or the folder layout: `docs/development/conventions.md` (and this file if it
  changes how agents should work).

Rules: describe what is true now. Planned or unbuilt work goes only in `docs/roadmap.md`; remove it
from there when you build it. Use relative links and check they resolve. Run
`npx prettier --check` on the docs you touched. Keep `README.md` short.

## Runtime facts

- Production: `node --env-file-if-exists=.env build` from a folder with `build/`, `drizzle/`,
  `package.json` and production `node_modules` (`node build` alone does not read `.env`).
- Native per-platform dependencies: `better-sqlite3` (prebuilds; install script denied in
  `allowScripts`) and `@node-rs/argon2`.
- All state is in `DATA_DIR` (`app.db` and `uploads/`).
- CI/CD, Docker and the bundle: `.github/`, `Dockerfile`, `docker-compose.yml`,
  `scripts/package-bundle.mjs`, `start.sh`, `start.bat`.
