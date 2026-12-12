import type { SubmitFunction } from '$app/forms';

/**
 * `use:enhance` callback for a form inside a modal: submit as usual, then close the modal when the
 * action succeeded. On a validation error the modal stays open and the page shows the message.
 */
export function closeOnSuccess(close: () => void): SubmitFunction {
	return () =>
		async ({ result, update }) => {
			await update();
			if (result.type === 'success') close();
		};
}
