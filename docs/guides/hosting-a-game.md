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
5. To change a character during play, open **Admin**, pick the character and use **Edit**. The
   quick **+/-** buttons change a resource by one, the form edits the whole sheet, and you can
   apply or remove status effects (with optional rounds left). Players see changes on their phone
   straight away, without reloading. Players can also add and remove status effects on their own
   character, and manage their own backpack, purse and the items they make.
6. **Scenes:** upload background images on **Uploads** (drag and drop, several at once), then open
   **Admin > Scenes**, which lists every scene with a small preview. **New scene** (or **Edit**) opens an edit page where
   the preview follows what you type and pick; **Create and show on TV** (or **Save and show on TV**) saves and
   puts the scene **on screen** at once, and the list can also show or hide any scene.
   Players see it on **Scene**, and the TV shows it live. **Scenes** and **TV control** sit in the **Game master** part of the menu. Uploads also hold item and status icons;
   a status icon is attached to an effect with **Use as icon**, an item icon is picked when you
   add (**New item**) or edit the item in **Admin > Item library**. Items made by players show up there too.
   **Admin > Currency and coins** sets the coin types of the campaign (one "Gold" coin to start;
   load a D&D or Daggerheart preset or add your own). Each coin has a worth in the smallest coin,
   which only orders and totals the coins; trades never convert between them.
7. **TV:** in **Admin**, create a **TV account** (its name must not match a character's)
   and log in with it once on the TV's browser. It only ever shows `/display`, a full-screen party board (scene, characters with their resources and
   status effects, equipped items, damage/heal flashes, and the initiative order while a fight runs) that follows the game live. A QR code in
   the corner opens the sign-up page with the invite code filled in (it uses your LAN address
   even when the TV browser runs on the laptop itself, and is hidden when sign-up is closed, or when
   you press **Hide QR** in **Admin > TV control** once everyone has joined). The **TV control** page in **Admin**
   shows a live view of the board, switches the scene and hides or shows the title and description,
   the players, the QR and the initiative, and the TV updates at once. As GM you can also open `/display`
   yourself. A small speaker button in the bottom-right corner turns sound effects on for that TV
   browser (off by default; tap or click it once so the browser allows audio).
8. **Fights:** open **Initiative** and start an **ordered** fight (D&D style) or a **spotlight**
   fight (Daggerheart style); the first button matches the campaign's rules. Every finished
   character joins automatically; add NPCs with a name and initiative number. In an ordered fight set
   each initiative (the list sorts itself; use the arrows to break ties) and press **Next turn**. In a
   spotlight fight give the spotlight to anyone, or to the first player who raised a hand, track
   Fear, and press **End the round**. When a round ends, every status effect with rounds left on a
   character in the fight loses one round and disappears at zero. Players see the order, a "your
   turn" alert and the combat log on **Combat**, and the TV shows the same order. **End the fight**
   when it is over; NPCs are removed, the log stays.
9. **Your own rule system:** besides D&D 5e and Daggerheart you can build one under
   **Admin > Custom rule systems**: name it, define attributes (range and default), resources (bar or
   pips, colour, starting maximum), free-entry stats, how modifiers and proficiency are shown, what
   species and class are called, and the labels of the ability cost and range fields (leave one empty
   to hide it). Pick it when you create a campaign. You can edit it later; characters keep their
   values and new rows start at their defaults. A rule system a campaign uses cannot be deleted.
10. **Trades:** **Admin > Open trades** lists every trade in progress, read-only and live.

## 5. Back up and upgrade

Everything lives in the data folder (`data/` by default): the SQLite database and uploads. Copy that
folder to keep your campaign. To upgrade, unzip the new bundle (or `docker compose pull`) and keep
the same data folder. Migrations run automatically. Back up before upgrading.

## Troubleshooting

| Symptom                                | Likely cause and fix                                                 |
| -------------------------------------- | -------------------------------------------------------------------- |
| "Node.js 22.17 or newer is required"   | Install the current LTS from <https://nodejs.org/> and start again   |
| Phone cannot open the address          | Different Wi-Fi, guest-network isolation or firewall (steps 2 and 3) |
| Port already in use                    | Set `PORT` in `.env` (for example `3001`) and restart                |
| Docker: "unable to open database file" | `data/` is not writable by uid 1000: `sudo chown 1000:1000 data`     |
| Want to start over                     | Stop the server and delete the data folder                           |

More settings (port, upload size, reverse proxy) are in [DEPLOYMENT.md](../DEPLOYMENT.md).
