// Which component plays which minigame. Every game in MINIGAMES (#lib/domain/minigame/registry.ts)
// needs an entry here; TypeScript reports a missing one. See docs/development/minigames.md.

import type { Component } from 'svelte';
import type { MinigameProps } from '#lib/domain/minigame/minigame.ts';
import type { MinigameKind } from '#lib/domain/minigame/registry.ts';
import Lockpick from './Lockpick.svelte';

export const MINIGAME_COMPONENTS: Record<MinigameKind, Component<MinigameProps>> = {
	lockpick: Lockpick
};
