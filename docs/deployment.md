# Deployment

For a step-by-step install see [Hosting a game](guides/hosting-a-game.md). Release bundles and the
Docker image are produced as described in [Releasing](development/releasing.md).

## Running from source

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

The release bundle (`start.bat` / `start.sh`) and the Docker image already arrange all of this.

## Configuration

Set these as environment variables or in a `.env` file (see [.env.example](../.env.example)). All are
optional. `start.bat` / `start.sh` load `.env`; plain `node build` does not.

| Variable          | Default   | Description                                                                   |
| ----------------- | --------- | ----------------------------------------------------------------------------- |
| `PORT`            | `3000`    | HTTP port                                                                     |
| `HOST`            | `0.0.0.0` | Interface to bind (all interfaces, so phones on the LAN can connect)          |
| `DATA_DIR`        | `./data`  | Where `app.db` (SQLite) and uploads live                                      |
| `MAX_UPLOAD_MB`   | `10`      | Upload size limit. Also set `BODY_SIZE_LIMIT` (e.g. `10M`) for adapter-node   |
| `ORIGIN`          | unset     | Public URL. Only needed behind a reverse proxy or custom hostname (see below) |
| `MIGRATIONS_DIR`  | `drizzle` | Folder with migration SQL, relative to the working directory                  |
| `BODY_SIZE_LIMIT` | `512K`    | adapter-node request body limit                                               |

## LAN access, CSRF and cookies

The app is reached over plain `http://` at whatever IP the host machine has, so it cannot know its
own origin in advance. SvelteKit's built-in origin check is therefore replaced by a host-based check
(`src/lib/server/csrf.ts`). A form POST is accepted only when its `Origin` host matches the `Host`
header. This works out of the box for any LAN IP without setting `ORIGIN`. Session cookies are
`HttpOnly; SameSite=Lax` and deliberately **not** `Secure`, because browsers drop Secure cookies on
plain http.

Plain http also means no service worker / PWA offline mode, and camera preview via `getUserMedia`
is unavailable on phones. Portrait capture uses a file input with `capture`, which works over http.

## Data

Everything that matters lives in `DATA_DIR` (default `./data`): the SQLite database `app.db` and
`uploads/<category>/` (`portraits`, `backgrounds`, `item-icons`, `status-icons`). Images are sent one
file per request, so `MAX_UPLOAD_MB`/`BODY_SIZE_LIMIT` apply per file. Back up that folder to keep your campaign; delete it to start fresh. Stop the
server before copying it, or copy the whole folder while idle, so the database is consistent.

The GM can also export a single campaign as a file from **Admin > Import and export** (see
[Hosting a game](guides/hosting-a-game.md#6-export-and-import-presets-and-backups)). That file leaves
out chat, fights, trades and the staff accounts, so it does not replace a copy of `DATA_DIR`. Importing
it is one request, so both `MAX_UPLOAD_MB` and `BODY_SIZE_LIMIT` limit its size.

## Upgrading

- **Node bundle**: unzip the new version and copy your `data/` folder (and `.env`) over.
- **Docker**: `docker compose pull && docker compose up -d`.
- Migrations run automatically on the next start. There is no downgrade path, so back up `data/` first.
