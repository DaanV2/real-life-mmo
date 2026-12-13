# Real-Life MMO

A local-network web app that gives tabletop players an MMO/RPG-style game UI for their characters,
combat, inventory, trade and chat, plus a party board for the TV. Dice stay physical. It runs on one
laptop at the table, is reached from phones over your Wi-Fi, and works fully offline.

<p align="center">
  <img src="docs/images/demo/reel.png" width="800" alt="A short tour: the TV party board, a player's character sheet, inventory, combat, trade and chat on a phone, and the Game Master's admin and initiative pages">
</p>

## What it looks like

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/images/demo/tv-light.png">
  <img src="docs/images/demo/tv-dark.png" alt="The TV party board: the current scene, every character's health and effects, the turn order and a QR code to join">
</picture>

The TV shows the party. Each player has their own sheet on their phone, and the Game Master runs
the campaign from a laptop.

| Character sheet                                                                               | Inventory                                                                               | Combat                                                                                 |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| <img src="docs/images/demo/phone-character.png" width="240" alt="Character sheet on a phone"> | <img src="docs/images/demo/phone-inventory.png" width="240" alt="Inventory on a phone"> | <img src="docs/images/demo/phone-combat.png" width="240" alt="Combat view on a phone"> |

<img src="docs/images/demo/gm-admin.png" alt="The Game Master's admin page on a laptop">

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

| I want to...                                  | Read                                                      |
| --------------------------------------------- | --------------------------------------------------------- |
| Host a game for my group                      | [Hosting a game](docs/guides/hosting-a-game.md)           |
| Run the game as Game Master                   | [Running a game](docs/guides/running-a-game.md)           |
| Join a game as a player                       | [Joining as a player](docs/guides/joining-as-a-player.md) |
| Change the port, data folder or other options | [Deployment](docs/deployment.md)                          |
| Contribute code or docs                       | [CONTRIBUTING.md](CONTRIBUTING.md)                        |
| Understand how it works                       | [Architecture](docs/development/architecture.md)          |
| See what is planned                           | [Roadmap](docs/roadmap.md)                                |

All documentation is listed in [docs/README.md](docs/README.md).

## Built with

SvelteKit (Svelte 5, `adapter-node`), SQLite (better-sqlite3 + Drizzle), Paraglide JS i18n and plain
CSS with a frosted-glass UI kit.
