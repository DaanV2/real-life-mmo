import { error } from '@sveltejs/kit';
import { subscribe } from '#lib/server/events.ts';
import type { RequestHandler } from './$types';

const HEARTBEAT_MS = 20_000;

// Server-Sent Events: one long-lived stream per open page. The route guard already requires a
// session; players and the GM both use it, the TV account is added with /display.
export const GET: RequestHandler = ({ locals, request }) => {
	const user = locals.user;
	if (!user) error(401, 'Sign in first');

	const encoder = new TextEncoder();
	let cleanup = () => {};

	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			const send = (chunk: string) => {
				try {
					controller.enqueue(encoder.encode(chunk));
				} catch {
					cleanup();
				}
			};
			const unsubscribe = subscribe(
				{ userId: user.id, role: user.role, campaignId: locals.campaign?.id ?? null },
				(event) =>
					send(`event: ${event.type}\ndata: ${JSON.stringify({ userId: event.userId })}\n\n`)
			);
			// Comment lines keep proxies and phones from dropping an idle connection.
			const heartbeat = setInterval(() => send(': keep-alive\n\n'), HEARTBEAT_MS);
			cleanup = () => {
				clearInterval(heartbeat);
				unsubscribe();
			};
			request.signal.addEventListener('abort', cleanup);
			send('retry: 3000\n\n: connected\n\n');
		},
		cancel() {
			cleanup();
		}
	});

	return new Response(stream, {
		headers: {
			'content-type': 'text/event-stream',
			'cache-control': 'no-cache, no-transform',
			connection: 'keep-alive',
			'x-accel-buffering': 'no'
		}
	});
};
