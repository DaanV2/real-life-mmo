// The one success/failure shape used by pure parsers and server writes. Failures are returned, not
// thrown, so callers can turn them into form errors.

/** A success carrying a value. */
export type Ok<T> = { ok: true; value: T };

/** A failure carrying an error code (mapped to a message by the domain's error mapper). */
export type Err<E> = { ok: false; error: E };

/** Success with a value, or a failure with an error code. */
export type Result<T, E> = Ok<T> | Err<E>;

/** Success without a value, or a failure with an error code. */
export type Outcome<E> = { ok: true } | Err<E>;

export const ok = <T>(value: T): Ok<T> => ({ ok: true, value });

export const err = <const E>(error: E): Err<E> => ({ ok: false, error });
