# Code conventions

How code in this repository is organised and written. Read it before your first change; reviews
check against it. For how the parts fit together at runtime, see [Architecture](architecture.md).

## SvelteKit 3, not SvelteKit 2

The stack is SvelteKit 3 + Svelte 5 (runes only), Vite 8 and TypeScript 6. Several v2 habits no
longer apply:

- There is **no `svelte.config.js`**. Kit options (adapter, `csrf`, ...) go in `sveltekit({...})`
  in `vite.config.ts`.
- **`$lib` is gone.** Import through the `#lib` subpath (`imports` in `package.json`) and include
  the file extension: `#lib/server/auth.ts`, `#lib/ui/index.ts`, `#lib/paraglide/messages.js`.
  Relative imports inside `src/lib` may stay extensionless.
- Env vars are declared in `src/env.ts` with `defineEnvVars` and imported from `$app/env/private`
  (server) or `$app/env/public`. `browser`, `dev` and `building` come from `$app/env`.
- `resolve()` from `$app/paths` takes a **route ID** when the argument starts with `/`, including
  groups: `resolve('/(app)/character')`, `resolve('/(auth)/login')`. Use it for every internal link.
- Svelte 5 runes only (`$state`, `$derived`, `$props`, snippets, `onclick=`); runes mode is forced.

## Where code lives

| Folder                   | Holds                                                                                                                                                                              |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/domain/<name>/` | Pure rules, parsers, error mappers and their specs: `auth`, `character`, `chat`, `combat`, `currency`, `inventory`, `minigame`, `scene`, `template`, `trade`, `transfer`, `upload` |
| `src/lib/platform/`      | Cross-cutting runtime helpers: events, nav, theme, sound, feedback, QR, env parsing                                                                                                |
| `src/lib/server/`        | I/O only (database, files). Large modules are folders behind a re-export file: import `server/combat.ts` and `server/items.ts`                                                     |
| `src/lib/ui/`            | The design system. No domain knowledge                                                                                                                                             |
| `src/lib/components/`    | App-aware components grouped by screen (`admin/`, `character/`, `create/`, `display/`, `inventory/`, `minigames/`, `shell/`); shared ones at the root                              |
| `src/lib/result.ts`      | `Result<T, E>` and `Outcome<E>`                                                                                                                                                    |
| `src/routes/`            | Thin route files: state and data stay in the page, markup and styles go into components                                                                                            |

- Put pure logic in plain `.ts` modules with a `*.spec.ts` beside them, in the matching `domain/`
  folder. Keep `.svelte` files thin.
- Keep `$app/*` imports out of unit-tested modules; pass values in as arguments.
- Shared component prop types go in `src/lib/ui/types.ts`, not in `<script module>`: ESLint's
  type-aware rules cannot see types exported from `.svelte` files.

## Server actions and results

- In `+page.server.ts`, use `requireGm`, `requirePlayer` and `requireCampaign` from
  `#lib/server/actions.ts` instead of re-checking `locals`.
- Return failures with `formFail(code, echoedFields?, status = 400)`. It builds
  `{ ...fields, error }` and keeps literal types, so no `as const`.
- Parsers and server writes return `Result<T, E>` / `Outcome<E>` from `#lib/result.ts`
  (`{ ok: true, value }` or `{ ok: false, error }`). Do not invent new shapes.
- Every action that takes an item or currency id must check that it belongs to `locals.campaign`.
- Route access is decided in `src/lib/domain/auth/guards.ts` (`PUBLIC_ROUTES`, `ROLE_ROUTES`, unit
  tested). Add new protected routes there, not in individual pages.

## Database

- Edit `src/lib/server/db/schema.ts`, run `npm run db:generate`, and commit the new `drizzle/*.sql`
  and `drizzle/meta/*`. Never edit an existing migration.
- Use `getDb()`. Never open the database at module top level: the build imports server modules.
- Server specs run against an in-memory database (see `server/trades.spec.ts`). Add one with each
  new write rule.
- A new campaign table or column that belongs in a backup must be added to export and import
  (`domain/transfer/document.ts`, `server/transfer.ts` and their specs). Raise `EXPORT_VERSION` when
  older files would no longer load.
- Coin amounts are always maps of `currency id -> amount` (`#lib/domain/currency/currency.ts`).

## Realtime

- After writing data that other people see, call `emit()` from `src/lib/server/events.ts`. Who
  receives it is decided by `shouldDeliver` in `src/lib/platform/events.ts`.
- Loads that show live data call `depends(CHARACTER_DEPENDENCY)` (or `CHAT_DEPENDENCY` for chat,
  `MINIGAME_DEPENDENCY` for minigames).
- Forms that stay open while others edit use `defaultValue`.

## Forms

Build forms from the UI kit, not raw markup:

- `Form` (`use:enhance`, `pending` state, `reset`). Without `action` it posts to the default
  action; `bare` drops the stacked layout for button rows and inline fields.
- `TextInput`, `TextArea`, `Select`, `Checkbox`: label + control + optional `hint` / `error`,
  wired with `aria-describedby`. `Field` wraps custom controls. `FormError` is the form-level
  `role="alert"`.
- Inputs pre-filled from an action result use `defaultValue={form?.x}`, not `value=`. `value` is
  re-applied on hydration and wipes what a player already typed on a slow phone.
- A create or edit form that would crowd a page goes in a `Modal` (`bind:open`; content mounts only
  while open). Close it from the `Form`'s `onsuccess`; a failed action keeps it open with its
  `FormError`.
- A list of records uses `Table` (`columns`, a `th scope="row"` first cell, `data-label` on cells
  that need a caption when rows stack, buttons in `td.table__actions > .table__buttons`), with
  editing in a `Modal`.
- A destructive action uses `ConfirmButton` (`#lib/components/ConfirmButton.svelte`, a native
  `<dialog>`) inside a `Form`.
- Compact inline inputs may stay raw, with an `aria-label`. Only `/logout`, the template editor
  and the export download (a plain GET) still use raw forms or controls.

## UI kit and styling

The look is a blue holographic "system window" floating in drifting mist: frosted-glass panels
(blurred backdrop, hairline edge, rounded corners), glowing accents, light and dark themes. The
palette is original; do not copy any specific game's look.

- Use the tokens in `src/lib/ui/tokens.css` (`--color-*`, `--space-*`, `--radius-*`,
  `--font-display` for headings, buttons and labels, `--font-body` for the rest). Do not hard-code
  colours or font families.
- `--color-admin` marks GM-only actions and nav items. Always pair it with a text label, never
  colour alone. Destructive buttons stay `--color-danger`.
- Fonts are self-hosted via `@fontsource`, never from a CDN.
- Before writing page CSS, reach for the display atoms: `PageHeader` (back link, `h1`, intro),
  `Badge` (`solid` / `outline` / `neutral`), `Chip`, `IconTile` (picture with first-letter
  fallback), `EmptyState`, `DividedList` and `QrCode`. Secondary text is the global `.muted`.
- A class passed to a component (including `Form`) needs `:global()` in the page style.
- Keep tap targets at 44px or more, keep everything keyboard-accessible, and respect
  `prefers-reduced-motion`.

## Motion and sound

- Animate with `pop` from `src/lib/ui/motion.ts` or CSS keyframes; `tokens.css` zeroes CSS
  animations under reduced motion.
- Sounds are named in `src/lib/platform/feedback.ts` and played with `play()` from
  `#lib/platform/sound.svelte.ts`. They are off until the device opts in.

## Uploads

Categories and who may use them are in `src/lib/domain/upload/upload-rules.ts`. The upload page
posts one file per request to `/api/upload` (portraits use `/api/portrait`), and files are served
by `/uploads/[category]/[file]`.

## i18n

Every user-facing string goes in `messages/en.json` and is used as `m.key()`
(`import { m } from '#lib/paraglide/messages.js'`). Keys are snake_case and prefixed by area
(`nav_`, `login_`, `error_`, ...). `src/lib/paraglide/` is generated and gitignored.

## Security rules that must stay

- The custom CSRF check in `src/lib/server/csrf.ts` replaces SvelteKit's
  (`csrf.trustedOrigins: ['*']`). Do not remove it.
- The session cookie stays `httpOnly`, `sameSite: 'lax'`, `secure: false` (plain http on the LAN).
- The database stores only the SHA-256 of session tokens.

## Tests

- Playwright must not wait for `networkidle` on `(app)` pages: the SSE stream never idles.
- E2E specs import `test` and `expect` from `e2e/fixtures.ts`, not `@playwright/test`. Its `test`
  closes every context a test opens with `browser.newContext()`; left open, their streams reload on
  every server event and slow the rest of the run.
- The e2e suite runs with `reducedMotion: 'reduce'` (set in `playwright.config.ts`), so the background
  animation does not eat a GPU-less CI runner's CPU. Assert end states, not animations.
- Review layout changes with `npm run screenshots` (every device, both themes; fails on sideways
  overflow).

## Formatting

Format only the files you touched: `npx prettier --write <paths>`. `npm run format` rewrites the
whole repository.
