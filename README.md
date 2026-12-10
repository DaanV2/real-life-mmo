# Real-Life MMO

A local-network web app that gives tabletop players an MMO/RPG-style game UI for their characters,
combat, inventory, trade and chat, plus a party board for the TV. Dice stay physical. It runs on one
laptop at the table, is reached from phones over your Wi-Fi, and works fully offline.

## Get it running

Pick one. Each takes a few minutes and is explained step by step in
[Hosting a game](docs/guides/hosting-a-game.md).

- **Node bundle** (no tooling needed beyond Node.js 22.17+): download the zip for your OS from the
  [GitHub Releases](https://github.com/DaanV2/real-life-mmo/releases), unzip, run `start.bat`
  (Windows) or `./start.sh` (Linux/macOS).
- **Docker**: `docker compose up -d` with the [docker-compose.yml](docker-compose.yml) from this repo.
- **From source, to try it out**: with [just](https://just.systems) installed, run `just try`.

The server prints its LAN address and a QR code. Open it on a phone. On first start you are sent to
`/setup` to create the Game Master account; players then join from the invite code. See
[Joining as a player](docs/guides/joining-as-a-player.md).

## Documentation

| I want to...                                | Read                                                      |
| ------------------------------------------- | --------------------------------------------------------- |
| Host a game for my group                    | [Hosting a game](docs/guides/hosting-a-game.md)           |
| Join a game as a player                     | [Joining as a player](docs/guides/joining-as-a-player.md) |
| Set up the project to hack on it            | [Development setup](docs/guides/development-setup.md)     |
| Look up scripts, layout and conventions     | [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)                |
| Configure, deploy, back up or upgrade       | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)                  |
| Understand CI and cut a release             | [docs/RELEASING.md](docs/RELEASING.md)                    |
| See the scope, roles, routes and milestones | [docs/PLAN.md](docs/PLAN.md)                              |

The full index is in [docs/README.md](docs/README.md). AI coding agents should start with
[AGENTS.md](AGENTS.md).

## Built with

SvelteKit (Svelte 5, `adapter-node`), SQLite (better-sqlite3 + Drizzle), Paraglide JS i18n and plain
CSS with a frosted-glass UI kit.
