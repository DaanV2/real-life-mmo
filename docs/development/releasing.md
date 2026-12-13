# CI and releases

## CI (`.github/workflows/ci.yml`)

Runs on every pull request and on pushes to `main` (older runs of the same PR/branch are cancelled):

| Job      | What it does                                                                         |
| -------- | ------------------------------------------------------------------------------------ |
| `lint`   | `npm run lint` (prettier + eslint), `npm run check` (svelte-check), Vitest           |
| `e2e`    | Installs Playwright Chromium, runs `npm run test:e2e`; uploads the report on failure |
| `build`  | `npm run build`                                                                      |
| `docker` | Builds the Docker image for linux/amd64 (no push) to catch Dockerfile breakage       |

`pr-title.yml` checks that the PR title is a [Conventional Commit](https://www.conventionalcommits.org/).

## Commit conventions and labels

PRs are **squash-merged**, and the PR title becomes the commit message on `main`, so the title
must follow Conventional Commits:

```
feat(combat): add spotlight initiative mode
fix: keep SSE connection alive behind proxies
feat!: new character sheet format      ← breaking change
```

Allowed types: `feat`, `fix`, `perf`, `refactor`, `docs`, `style`, `test`, `build`, `ci`, `chore`, `revert`, `deps`.

The release-drafter **autolabeler** labels each PR from its title (and branch name, e.g. `feat/…`, `fix/…`):

| PR title                                                 | Labels                               | Release notes section |
| -------------------------------------------------------- | ------------------------------------ | --------------------- |
| `feat: …`                                                | `feature`, `minor`                   | 🚀 Features           |
| `fix: …`                                                 | `bug`, `patch`                       | 🐛 Fixes              |
| `perf: …`                                                | `performance`, `patch`               | ⚡ Performance        |
| `docs: …`                                                | `documentation`, `patch`             | 📝 Docs               |
| `chore(deps): …` (Dependabot)                            | `dependencies`, `patch`              | ⬆️ Dependencies       |
| `refactor` / `chore` / `ci` / `build` / `test` / `style` | `refactor` or `maintenance`, `patch` | 🧰 Maintenance        |
| `type!: …` or `BREAKING CHANGE` in body                  | `breaking`, `major`                  | 💥 Breaking changes   |

The next version is the highest of `major` / `minor` / `patch` across merged PRs (default patch).
Labels can be changed by hand on a PR; add `skip-changelog` to leave a PR out of the notes.
The labels themselves are defined in `.github/labels.yml` and created by the "Sync labels" workflow
(runs when that file changes on `main`, or manually via _Run workflow_).

## Release flow

1. **Draft accumulates** — every push to `main` runs `release-drafter.yml`, which keeps a _draft_
   GitHub Release (`vX.Y.Z`) up to date with categorised notes and the resolved next version.
2. **Review** — open _Releases_, edit the draft: tweak notes, change the version/tag if needed, tick
   "Set as a pre-release" for e.g. `v1.0.0-rc.1`.
3. **Publish** — publishing creates the tag and triggers `release.yml`, which:
   - sets the version from the tag (`npm version X.Y.Z --no-git-tag-version`, nothing is committed;
     `package.json` in git stays as is);
   - builds and pushes a multi-arch (amd64 + arm64) image to `ghcr.io/daanv2/real-life-mmo` with
     tags `X.Y.Z`, `X.Y` and `latest` (`latest` and `X.Y` are skipped for pre-releases);
   - builds the app once, then packages a zip per platform on native runners (`linux-x64`,
     `linux-arm64`, `windows-x64`, `macos-arm64`) and uploads them to the release. Native modules
     (better-sqlite3, argon2) differ per platform, so pick the zip for your OS.

   To rebuild the artifacts of an existing release, run the _Release_ workflow manually with its tag.

### One-time repository setup

- **Settings → Actions → General → Workflow permissions:** select **"Read and write permissions"**
  (release-drafter writes the draft release; the release workflow uploads assets and pushes to GHCR).
- **Settings → General → Pull Requests:** allow squash merging only, default commit message
  "Pull request title".
- Run the **Sync labels** workflow once (or push `.github/labels.yml` to `main`) so the labels exist.
- After the first image is pushed: **Packages → real-life-mmo → Package settings**, set visibility
  to **Public** (GHCR packages start private) and check it is linked to the repository.

### Cutting a release

Merge PRs to `main`; release-drafter proposes the next version from their labels
(edit the tag in the draft if you want something else). Publish the draft — the image and bundles
follow within a few minutes.

## Installing a release

Installing from a release bundle or the Docker image is covered step by step in
[Hosting a game](../guides/hosting-a-game.md); configuration, data and upgrades are in
[Deployment](../deployment.md).

To build a bundle for your own machine: `npm run package:bundle` (writes `dist/*.zip`).
