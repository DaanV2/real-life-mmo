# Writing a minigame

The GM can send a player a small game (lockpicking, hacking, gathering...) from
`/admin/minigames`. The player gets a notice on their screen, plays it on their phone, and the GM
gets a notice with the result. This page explains how to add a game of your own. For how the
pieces fit into the rest of the app, see [Architecture](architecture.md#minigames).

## What the framework does for you

You write only the game. The framework already handles:

- **Sending.** The GM's form is built from the settings your game declares, and the values are
  checked on the server.
- **Common settings.** Every game gets **difficulty** (`easy`, `normal`, `hard`) and a **time
  limit** in seconds (0 means no limit).
- **The stage.** The player sees a start screen with your description and the settings, a
  countdown, and a **Give up** button. Running out of time or giving up counts as a failure.
- **A seed.** Each sent game has a random seed. Build your puzzle from it, so a reload shows the
  same puzzle.
- **Saving and notices.** The result is stored once. Both screens update live, and the GM's
  notice stays until they dismiss it.

## The three files

Lockpicking is the reference game. Copy it.

| File                                         | Holds                                                                                              |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `src/lib/domain/minigame/kinds/<name>.ts`    | The definition (name, description, settings) and the pure rules, with a `<name>.spec.ts` beside it |
| `src/lib/components/minigames/<Name>.svelte` | The game itself                                                                                    |
| `messages/en.json`                           | Every text, as `minigame_<name>_...` keys                                                          |

Then add one line to each registry:

- `MINIGAMES` in `src/lib/domain/minigame/registry.ts`.
- `MINIGAME_COMPONENTS` in `src/lib/components/minigames/registry.ts`. TypeScript reports a game
  without a component.

No database change is needed: the kind and its settings are stored as text and JSON.

## 1. The definition

```ts
// src/lib/domain/minigame/kinds/hack.ts
import { m } from '#lib/paraglide/messages.js';
import { createRng, randomInt, type Difficulty } from '../minigame';
import type { MinigameDefinition } from '../registry';

export const hack: MinigameDefinition = {
	name: m.minigame_hack_name,
	description: m.minigame_hack_description,
	params: [
		{
			key: 'length',
			type: 'number',
			label: m.minigame_hack_length,
			min: 3,
			max: 8,
			default: 4
		},
		{
			key: 'symbols',
			type: 'choice',
			label: m.minigame_hack_symbols,
			options: ['digits', 'letters'],
			default: 'digits'
		}
	]
};

/** Pure rules: same seed, same code. Test these in hack.spec.ts. */
export function hackCode(difficulty: Difficulty, length: number, seed: number): number[] {
	const rng = createRng(seed);
	return Array.from({ length }, () => randomInt(rng, 0, difficulty === 'hard' ? 15 : 9));
}
```

A setting is either a `number` (whole numbers from `min` to `max`) or a `choice` (one of
`options`; give `optionLabel` to translate them). Keys must be unique and must not be
`difficulty` or `timeLimit`. A spec in `registry.spec.ts` checks this for every game.

Keep the rules in this file, without Svelte or browser code, so they can be unit tested.

## 2. The component

A game component receives `MinigameProps` and calls `onfinish` exactly once:

```svelte
<script lang="ts">
	import type { MinigameProps } from '#lib/domain/minigame/minigame.ts';
	import { hackCode } from '#lib/domain/minigame/kinds/hack.ts';

	let { params, seed, onfinish }: MinigameProps = $props();
	const code = $derived(hackCode(params.difficulty, Number(params.length), seed));
	// ...play...
	// onfinish({ outcome: 'success', score: 120 });
	// onfinish({ outcome: 'failure' });
</script>
```

- `params` holds `difficulty`, `timeLimit` and your own settings. Your own settings are typed
  `string | number`, so convert them (`Number(params.length)`).
- `score` is optional: any whole number from 0 to 1,000,000 that means something for your game
  (picks left, seconds to spare). The GM sees it next to the result.
- Don't draw a title, a timer or a quit button: the stage already has them.
- Follow the [conventions](conventions.md#ui-kit-and-styling): UI kit buttons, design tokens,
  tap targets of 44px or more, everything playable by keyboard, `m.*()` for every text, and
  `prefers-reduced-motion` (`prefersReducedMotion()` from `#lib/ui/motion.ts`). Tell the result
  of each move to screen readers with a `role="status"` line, as `Lockpick.svelte` does.

## 3. Check it

```sh
npm run test:unit   # your rules spec and registry.spec.ts
npm run check
npm run dev         # log in as GM, open Minigames, send it to a test player
```

## Trust

The player's browser reports the result; the server checks only who finishes, and that a game is
finished once. A player could fake a success with the browser's developer tools, or reload the page
to restart before the result is saved. That is fine at a table of friends, where the GM can
see who is playing, but don't build anything on minigame results that needs to be cheat-proof.
