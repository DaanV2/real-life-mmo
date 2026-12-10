import { CHARACTER_DEPENDENCY } from '#lib/events.ts';
import { findTemplate } from '#lib/server/campaigns.ts';
import { listCharacterEffects } from '#lib/server/effects.ts';
import { getCharacter } from '#lib/server/characters.ts';
import { uploadUrl } from '#lib/server/uploads.ts';
import type { PageServerLoad } from './$types';

// The GM has no character of their own; they see a pointer to the admin page instead.
export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	const user = locals.user!;
	const character = user.role === 'player' ? getCharacter(user.id) : undefined;
	const template = locals.campaign ? findTemplate(locals.campaign.templateId) : undefined;
	if (!character || !template) return { sheet: null };

	return {
		sheet: {
			name: user.displayName,
			portrait: character.portrait ? uploadUrl('portraits', character.portrait) : null,
			species: character.species,
			className: character.className,
			level: character.level,
			attributes: character.attributes,
			resources: character.resources,
			stats: character.stats,
			abilities: character.abilities,
			effects: listCharacterEffects(user.id)
		},
		template
	};
};
