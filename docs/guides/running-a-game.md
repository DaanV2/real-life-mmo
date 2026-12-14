# Running a game

This guide is for the Game Master once the server is running and you have finished first-time setup
(see [Hosting a game](hosting-a-game.md)). Everything here happens in the browser. GM-only pages sit
in the **Game master** part of the menu.

## Campaigns and players

**Admin** is your home page. There you:

- create campaigns and switch the active one (switching signs out the other campaign's players;
  their characters are kept);
- see the campaign's **invite code**, make a new one, and choose the sign-up mode: invite code
  required (default), open, or closed;
- see the **Table address** (LAN URL and QR code) to share with players;
- create the **TV account**;
- open any character.

Players sign up with the invite code and build their character in a short wizard. See
[Joining as a player](joining-as-a-player.md).

## Editing characters

Open **Admin**, pick a character and use **Edit**:

- the quick **+/-** buttons change a resource by one;
- the form edits the whole sheet (rules are never enforced);
- apply or remove status effects, with optional rounds left.

Players see changes on their phone straight away, without reloading. Players can also add and
remove status effects on their own character, and manage their own backpack, purse and the items
they make.

The character's **Inventory** page lets you give or take items and set coin balances.

## Rule systems

D&D 5e and Daggerheart are built in. To build your own, open **Admin > Custom rule systems**:

- name it and define attributes (range and default);
- resources (bar or pips, colour, starting maximum) and free-entry stats;
- how modifiers and proficiency are shown;
- what species and class are called;
- the labels of the ability cost and range fields (leave one empty to hide it).

Pick it when you create a campaign. You can edit it later; characters keep their values and new rows
start at their defaults. A rule system that a campaign uses cannot be deleted.

## Uploads

**Uploads** takes several images at once by drag and drop: scene backgrounds, item icons and status
icons. Only you can delete them. Players use the same page only to replace their own portrait.

A status icon is attached to an effect with **Use as icon**. An item icon is picked when you add or
edit an item.

## Scenes

**Admin > Scenes** lists every scene with a small preview.

1. **New scene** (or **Edit**) opens an edit page. The preview follows what you type and pick.
2. **Create and show on TV** (or **Save and show on TV**) saves and puts the scene on screen at once.
3. The list can also show or hide any scene.

Players see the active scene on **Scene**, and the TV shows it live.

## Items and coins

- **Admin > Item library** holds every item in the campaign, including ones players made. Use
  **New item** to add one, with an optional icon.
- **Admin > Currency and coins** sets the campaign's coin types. A campaign starts with one "Gold"
  coin; load a D&D or Daggerheart preset or add your own. Each coin has a worth in the smallest
  coin, which only orders and totals the coins. Trades never convert between them.
- **Admin > Open trades** lists every trade in progress, read-only and live.

## The TV

1. In **Admin**, create a **TV account**. Its name must not match a character's.
2. Log in with it once in the TV's browser. It only ever shows `/display`.

The board shows the scene, every character with their resources, status effects and equipped items,
damage and heal flashes, and the turn order while a fight runs. A QR code in the corner opens the
sign-up page with the invite code filled in. It uses your LAN address even when the TV browser runs
on the laptop itself, and is hidden while sign-up is closed.

**Admin > TV control** shows a live view of the board. From there you switch the scene and hide or
show the title and description, the players, the QR code (**Hide QR** once everyone has joined) and
the turn order. The TV updates at once. You can also open `/display` yourself.

A small speaker button in the bottom-right corner of the board turns sound effects on for that
browser. They are off by default; tap or click once so the browser allows audio.

## Fights

Open **Initiative** and start a fight. The first button matches the campaign's rules:

- **Ordered** (D&D style): set each initiative (the list sorts itself; use the arrows to break ties)
  and press **Next turn**. A round ends when the order wraps around.
- **Spotlight** (Daggerheart style): give the spotlight to anyone, or to the first player who raised
  a hand; track Fear; press **End the round**.

Every finished character joins automatically. Add NPCs with a name and an initiative number. When a
round ends, every status effect with rounds left on a character in the fight loses one round and
disappears at zero.

Players see the order, a "your turn" alert and the combat log on **Combat**, and the TV shows the
same order. **End the fight** when it is over: NPCs are removed and the log stays.

## Chat

**Chat** lets you message any player of the active campaign privately. Players can message you and
each other. The TV account cannot chat.

## Minigames

When a player tries something tricky, such as picking a lock, send them a minigame to play on their
phone. Open **Minigames** (in the side menu, or the tile on Admin), or **Send a minigame** at the
top of a chat with that player. Pick the player and the game, then set:

- **Difficulty**: easy, normal or hard. Each game decides what that means (lockpicking: more pins
  and smaller sweet spots).
- **Time limit** in seconds. 0 means no limit; running out of time counts as a failure.
- The game's own settings, such as the number of **Lockpicks** (misses allowed).

The player gets a notice with a **Play** button. When they finish, a notice with the result (and
the score, if the game gives one) appears at the top of your screen on any page; **Dismiss** it
when you have read it. The Minigames page lists everything you sent with its status, and **Take
back** cancels a game the player has not finished.

The result is what the player's phone reports, so treat it like a roll you did not see. Lockpicking
is the only game built in so far; contributors can add more (see
[Writing a minigame](../development/minigames.md)).
