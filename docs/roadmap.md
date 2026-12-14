# Roadmap

What is planned or known to be missing. Everything else in these docs describes the app as it is
today. When you build one of these, move it out of this file and document it where it belongs.

## Towards 1.0

All feature areas are built: characters and rule systems, uploads and scenes, the TV board,
combat, inventory and trade, chat, animations and sound. What is left is the 1.0 release itself.

## Planned or not built

- **mDNS name** (`http://rlmmo.local`). Not built: it needs an extra dependency and does not work
  on every phone or network. Use the LAN URL or QR code; `ORIGIN` supports a custom hostname you
  set up yourself.
- **Live camera preview** for portraits via `getUserMedia`, only when the page is a secure context
  (localhost or optional HTTPS). Today portraits use the file input with `capture`, which works
  over plain http.
- **Equipment slots** (head, hand, ...). Today "equipped" is a label without slots or rules.
- **Larger stacks**: per-item stack limits beyond 9999.
- **Change-making** between coins. Trades and purses never convert between coin types.
- **Reordering rows** in the custom rule-system editor.
- **NPC details** in combat: NPCs are a name and an initiative number, with no HP or effects.
- **More export formats**: YAML, CSV for anything but items, and merging a file into an existing
  campaign. Import always creates a new campaign.
- **Dice and rule-aware action costs**: out of scope for now; dice stay physical.
- **More minigames** (hacking, gathering) and **rewards**: lockpicking is the only built-in game,
  and a result does not give items or change the sheet; the GM does that by hand.

## Known issues

- Removing the last combatant while it is active gives the previous combatant a second turn in that
  round.
- Fear carries over into the next fight. This may be intended; it needs a decision.

## UI kit gaps

- There is no `Toast`: action results show by the page re-rendering. `Table` has no sorting.
- `Switch`, `RadioGroup` and `Notice` form controls were not built.
- Some failure results still use older shapes instead of `formFail` (combat, status effects, the
  character sheet), and the template editor still uses raw controls.
- Chat messages, turn changes and trade state are not announced to screen readers (`aria-live`).
