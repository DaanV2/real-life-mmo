# Contributing

Thanks for helping out. Bug reports, ideas and pull requests are welcome.

## Getting started

Follow [Development setup](docs/development/setup.md) to clone, install and run the app. Before your
first code change, read [Conventions](docs/development/conventions.md); for the big picture, see
[Architecture](docs/development/architecture.md).

## Making a change

1. Branch from `main` (for example `feat/spotlight-queue`).
2. Keep the change focused. Put new pure logic in `src/lib/domain/` with a `*.spec.ts` beside it.
3. Update the docs in the same change. The
   [which doc do I update](docs/development/setup.md#which-doc-do-i-update) table tells you where.
4. Format only the files you touched: `npx prettier --write <paths>`.
5. Run the checks:

   ```sh
   npm run lint
   npm run check
   npm run test:unit
   npm run build
   ```

   Also run `npm run test:e2e` when routes, auth or layout change, and `npm run screenshots` to
   review layout changes on every device size in light and dark.

## Pull requests

PRs are squash-merged and the title becomes the commit message, so it must follow
[Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `chore:`
and so on. The title also decides the release notes section and version bump; see
[Releasing](docs/development/releasing.md). If a change needs no doc update, say so in the
description.
