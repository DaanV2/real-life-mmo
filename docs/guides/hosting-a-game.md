# Hosting a game

This guide is for the Game Master (GM) who runs the server on a laptop at the table. Everyone else
connects from their phone over the same Wi-Fi. No internet is needed once the app is installed.

## 1. Choose how to install

| Option      | Good if                                          | You need                                     |
| ----------- | ------------------------------------------------ | -------------------------------------------- |
| Node bundle | You just want to play                            | Node.js 22.17+                               |
| Docker      | You already use Docker, or host on a home server | Docker + Compose                             |
| From source | You want to try the latest code                  | Node.js 22.17+, [just](https://just.systems) |

### Option A: Node bundle

1. Install Node.js 22.17 or newer (the LTS from <https://nodejs.org/>).
2. Download `real-life-mmo-vX.Y.Z-<platform>.zip` for your OS from the
   [GitHub Releases](https://github.com/DaanV2/real-life-mmo/releases) and unzip it. Pick the zip that
   matches your OS and CPU (`windows-x64`, `macos-arm64`, `linux-x64`, `linux-arm64`).
3. Optional: copy `.env.example` to `.env` to change the port or data folder.
4. Start it: double-click `start.bat` (Windows), or run `./start.sh` (Linux/macOS).

### Option B: Docker

```sh
curl -O https://raw.githubusercontent.com/DaanV2/real-life-mmo/main/docker-compose.yml
mkdir -p data && sudo chown 1000:1000 data
docker compose up -d
```

The container runs as uid 1000, so `data/` must be writable by it. Logs, including the address and QR
code: `docker compose logs`.

### Option C: From source

```sh
git clone https://github.com/DaanV2/real-life-mmo.git
cd real-life-mmo
just try
```

`just try` installs, builds and starts on `./data-try`, so a real `data/` folder is never touched.
`just reset` deletes the try-out folder.

## 2. Find the address

On start the server prints the LAN URLs (for example `http://192.168.1.20:3000`) and a QR code.
The same address and QR code are shown in **Admin** under **Table address**.
Phones must be on the same Wi-Fi as the laptop. If the laptop is on a different network than the
phones, or Wi-Fi has "client isolation" turned on (common on guest networks), phones cannot connect.
A phone hotspot or a home router works well.

## 3. Allow it through the firewall

The first time, Windows and macOS ask whether to allow Node.js to accept incoming connections. Allow
it on **private networks**. If phones still cannot connect, check that the port (3000 by default) is
not blocked by your firewall.

## 4. First-time setup

1. Open the address on any device. With no accounts yet you land on **`/setup`**.
2. Create the Game Master account and your first campaign.
3. In **Admin**, find the campaign's **invite code**. Players need it to sign up. You can generate a
   new code at any time and choose whether an invite code is required.
4. Put the code on the TV or read it out. Players follow
   [Joining as a player](joining-as-a-player.md).
5. Optional: create a **TV account** in **Admin** and log in with it once on the TV's browser to
   show the party board and a join QR code.

From here, [Running a game](running-a-game.md) covers characters, scenes, items, the TV board and
fights.

## 5. Back up and upgrade

Everything lives in the data folder (`data/` by default): the SQLite database and uploads. Copy that
folder to keep your campaign. To upgrade, unzip the new bundle (or `docker compose pull`) and keep
the same data folder. Migrations run automatically. Back up before upgrading.

## 6. Export and import (presets and backups)

**Admin > Import and export** saves one campaign to a JSON file and loads it again, on this laptop or
another one.

**Export:** pick the campaign, choose what goes in, and press **Download JSON**. The file always holds
the campaign's name, rule system, sign-up mode, TV settings, coin types, item library, status effects
and scenes.

- **Include characters** adds every character: sheet, inventory, coins, status effects and password
  hash, so players keep their password. Turn it on for a backup and off for a preset you hand to
  others. Keep a file with characters private.
- **Include images** (on by default) adds the icons, backgrounds and portraits the campaign uses.
  Without them the file is small, but the pictures only show on a laptop that already has them.

**Import** always creates a new campaign and never changes an existing one. You choose whether to
take the characters and whether to switch to the new campaign right away. A character whose name is
also the GM or TV account is left out, and the page says so.

Not in the file: chat, the combat log, a running fight, open trades, the invite code (a new one is
made) and the GM and TV accounts. For a full copy of everything, copy the data folder (step 5).

Import accepts files up to the upload limit (10 MB with the start scripts and Docker; only 512 KB if
you run `node build` or `npm start` without `BODY_SIZE_LIMIT`). If a file with many images is larger,
raise `MAX_UPLOAD_MB` and `BODY_SIZE_LIMIT` in `.env` (for example `50` and `50M`) and restart.

**Item list (CSV):** the same page downloads the item library of the active campaign as a
spreadsheet with the columns `name` and `description`, and imports it back. New names are added.
Existing items are left alone unless you tick **Overwrite the description of items that already
exist**. Comma and semicolon separated files both work; save as UTF-8.

## Troubleshooting

| Symptom                                | Likely cause and fix                                                 |
| -------------------------------------- | -------------------------------------------------------------------- |
| "Node.js 22.17 or newer is required"   | Install the current LTS from <https://nodejs.org/> and start again   |
| Phone cannot open the address          | Different Wi-Fi, guest-network isolation or firewall (steps 2 and 3) |
| Port already in use                    | Set `PORT` in `.env` (for example `3001`) and restart                |
| Docker: "unable to open database file" | `data/` is not writable by uid 1000: `sudo chown 1000:1000 data`     |
| Want to start over                     | Stop the server and delete the data folder                           |

More settings (port, upload size, reverse proxy) are in [Deployment](../deployment.md).
