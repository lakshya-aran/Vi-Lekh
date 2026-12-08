# Proposal

## Why

The fork's 117 changes are tangled together: features edit the same large files (the note reader, the edit page, a 2,215-line annotation layer), so no single feature can be taken, changed or reverted on its own. Jatin wants to pick only some features, which is impossible with the current history. We rebuild on a new branch, `rebuild/modular`, from Jatin's `main` (5d2be28), following the contributing guide the maintainer uses on all projects, so every feature is an independent module arriving in small PRs.

## What Changes

The work runs in three phases. This change covers phases 1 and 2 in full and fixes the order and rules for phase 3. Each phase-3 feature gets its own OpenSpec change when it is started.

- **Phase 1: working rules and tooling.**
  - `npm run check` runs typecheck, lint, tests and an 80% line-coverage gate.
  - `.nvmrc` pins Node, and `.env.example` lists every setting with dummy values.
  - CI runs three jobs: `check`; `commits` (one file per commit, `area: what changed` within 72 characters, at most 10 commits, no merge or WIP commits); and `modules` (removes each optional module in turn and builds).
  - A lint rule blocks imports between modules, and from outside a module into anything but its entry file.
  - Docs: `CONTRIBUTING.md` with the template filled in (the maintainer is the repo owner, tasks live in OpenSpec `tasks.md`), and a README in the guide's order. Also `docs/ARCHITECTURE.md`, `docs/CODE_GUIDE.md`, `docs/DECISIONS.md` and `docs/ROLLBACK.md`, plus a PR template.
- **Phase 2: Jatin's existing code reorganised, behaviour unchanged.**
  - Code moves into `src/modules/<key>/`, each with `index.ts` and `manifest.ts`. Code used by more than one module moves into `src/shared/`.
  - Files over about 200 lines and functions over about 40 lines are split.
  - The `utils` file is replaced by named files, and configuration is read once in `src/shared/config`.
  - Each moved piece of logic gets tests for normal, empty, wrong and hostile input.
  - **BREAKING (for running the app):** hard-coded fallbacks for Firebase and Supabase settings and the super-admin email leave the code. They must now be set in `.env`.
- **Phase 3: the fork's 43 features rebuilt as modules, in the order in `design.md`.**
  - Each feature module plugs into the core through extension points (for example, an overlay on the reader), so removing it leaves the app building and working.
  - Each feature arrives in PRs of at most 10 one-file commits.

## Capabilities

### New Capabilities

- `module-architecture`: how the app is split into modules. Covers entry files, manifests, the generated registry, extension points, shared code, and the rule that the app builds and runs with any optional module removed.
- `contribution-checks`: the automated checks every change passes. Covers `npm run check`, the coverage gate, the commit and PR rules job, the module-independence job, and configuration read only from the environment.

### Modified Capabilities

None. Phase 2 keeps every existing behaviour in `access-control`, `course-catalog`, `cozy-theme`, `creator-studio`, `note-annotations` and `note-editor` as specified. Phase-3 changes will carry their own spec deltas.

## Impact

- **Code:** every file under `src/` moves, and route files under `src/app/` become thin wrappers around module pages. `scripts/verify-e2e.ts` moves under `scripts/` with a named purpose.
- **Dependencies:** adds `vitest`, `@vitest/coverage-v8` and `jsdom` for tests, plus a small lint plugin or a custom rule for module boundaries. No runtime dependency changes in phases 1–2.
- **Settings:** the app needs a filled `.env`. Vercel needs the same variables set before the branch is deployed.
- **History:** `main` and the existing feature branches stay as they are. `rebuild/modular` is the base branch every rebuild PR targets, and merges use rebase so the one-file commits survive.
- **Not in scope:** new features, design changes, database schema changes (the fork's migrations come back with their phase-3 modules), and deploying `rebuild/modular` to production.
