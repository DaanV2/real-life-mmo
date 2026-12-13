import { CHARACTER_DEPENDENCY } from '#lib/platform/events.ts';
import { listOpenTrades } from '#lib/server/trades.ts';
import type { PageServerLoad } from './$types';

// Read-only view for the GM (route guard in hooks.server.ts). Trades update live because the
// (app) layout re-runs loads that depend on CHARACTER_DEPENDENCY when a trade event arrives.
export const load: PageServerLoad = ({ locals, depends }) => {
	depends(CHARACTER_DEPENDENCY);
	return { trades: locals.campaign ? listOpenTrades(locals.campaign.id) : [] };
};
