# Design

## Context

`rebuild/modular` starts from Jatin's `main` (5d2be28): 46 source files, about 14,000 lines, no tests, no CI and no `docs/`.

- **Wiring:** routes in `src/app/` import components from `src/components/` and data functions from `src/lib/`.
- **Large files:** `annotation-layer.tsx` (2,215 lines), `notes-service.ts` (1,174), `studio/page.tsx` (1,085), `annotation-toolbar.tsx` (877) and `note-reader.tsx` (858). Each mixes several concerns.
- **Hard-coded settings:** Firebase settings, Supabase placeholders and the super-admin email are written into the code as fallbacks.
- **Unused files:** `notes-store.ts`, `block-diff-viewer.tsx`, `notion-code-block.tsx`, `image-upload.ts`, `math-renderer.tsx` and `highlighter.ts` are imported by nothing.
- **Rules to follow:** the maintainer's contributing guide (proposal.md); its requirements are in `specs/`.

One naming clash matters. In Vi-Lekh, a *module* is also a chapter of a course (`modules` table, `create-module-modal.tsx`). In this document, **module** means a code module under `src/modules/`, and **course module** means the chapter.

## Goals / Non-Goals

**Goals:**
- Any optional feature can be removed by deleting its folder, and the app still builds and works.
- Core files never change to add an optional feature.
- Every file stays small enough to read in one sitting.

**Non-Goals:**
- Rewriting logic while moving it.
- Changing the database.
- Restyling.
- Deploying `rebuild/modular`.
- Making core modules removable. Core modules are the app; only optional modules must be removable.

## Decisions

### D1. Branch, merges and PR targets
- **Base branch:** `rebuild/modular` is pushed to the fork and protected. Every rebuild PR targets it.
- **Merge method:** rebase, so the one-file commits land as they are. Squash would undo the one-file rule; merge commits break "no merge commits".
- **Upstream:** when Jatin picks features, his `main` receives the matching module PRs replayed onto it, in the same order.

### D2. Module shape
```
src/modules/<key>/
  index.ts       public entry: the only import path from outside
  manifest.ts    key, name, category, kind ("core" | "optional"), routes, contributes
  <Name>Page.tsx, <concern>.ts, <concern>.test.ts ...
```
- **Manifest contents:** `contributes` maps extension-point names to components or functions from the module.
- **Route file names:** `routes` lists the `src/app/` route folders the module owns.

### D3. Extension points and a generated registry
- **Where the points are:** core modules declare named extension points in `src/shared/extension-points/`, each with a TypeScript contract type. Examples: `reader.overlay`, `reader.toolbarItem`, `reader.noteMenuItem`, `reader.contentRenderer`, `editor.tool`, `editor.previewRenderer`, `studio.panel`, `userMenu.item`.
- **How modules reach them:** `scripts/generate-module-registry.ts` reads every `src/modules/*/manifest.ts` and writes `src/generated/module-registry.ts`. That file is gitignored and generated before `dev`, `build` and `test`. It lists every contribution by point.
- **How core uses them:** a core module asks `shared/extension-points` for, say, all `reader.overlay` entries and renders them. Core never names an optional module.
- **Why:** core stays untouched when features come or go, contracts are type-checked, and deleting a folder removes its contributions on the next generation.
- **Alternatives rejected:**
  - Core imports optional modules behind flags. Deleting a module breaks the build, which defeats the modules job.
  - Dynamic import by string name. It loses type checking and hides missing modules until runtime.

### D4. Routes
- **Route files:** Next requires route files in `src/app/`. Each is a one-line re-export of a page from a module's `index.ts`, so routes hold no logic.
- **Removing a module's routes:** the modules job deletes a module folder and the route folders its manifest lists.
- **Core routes:** `/`, `/courses`, `/notes`, `/edit`, `/studio` and `/auth/callback`.

### D5. Shared code
`src/shared/` holds only what two or more modules use. Each folder has one purpose:
- **`config/`:** `env.ts` reads every setting once and stops with the missing setting's name.
- **`supabase/`:** the browser and server clients, and the database types.
- **`firebase/`:** the app instance.
- **`auth/`:** context, roles, user menu and sign-in modal.
- **`data/`:** `notes-service.ts` split by area: `courses.ts`, `course-modules.ts`, `notes.ts`, `revisions.ts`, `course-members.ts`, `profiles.ts` and `studio-access.ts`. Each stays under 200 lines.
- **`ui/`:** `class-names.ts` (from `utils.cn`), `format-date.ts`, `error-message.ts` and `theme-toggle.tsx`.
- **`extension-points/`:** names, contracts and lookup.
- **`contracts/`:** cross-module types, such as an annotation snapshot that PDF export reads.

### D6. Jatin's code as modules

| Module | Kind | From | Owns routes |
|---|---|---|---|
| `catalog` | core | `app/page.tsx`, `app/courses/page.tsx` | `/`, `/courses` |
| `course-notes` | core | `app/notes/page.tsx`, `course-sidebar.tsx` | `/notes` |
| `note-reader` | core | `note-reader.tsx` (shell, header, version switcher, HTML content) | — |
| `note-editor` | core | `app/edit/page.tsx`, `html-note-editor.tsx`, `html-sandboxed-viewer.tsx`, `live-preview.tsx`, `block-converter.ts`, `math-html.ts` | `/edit` |
| `studio` | core | `app/studio/page.tsx`, the six modals | `/studio` |
| `annotations` | optional | `annotation-layer.tsx`, `annotation-toolbar.tsx` | — (contributes `reader.overlay`, `reader.toolbarItem`) |
| `pdf-notes` | optional | `pdf-viewer.tsx`, `pdf-page-view.tsx`, `pdf-init.ts` | — (contributes `reader.contentRenderer` for PDF notes) |
| `pdf-export` | optional | `pdf-export.ts` | — (contributes `reader.noteMenuItem`; reads annotations through `shared/contracts`) |

- **Auth callback route:** `/auth/callback` goes to `shared/auth` with a route file that imports shared code only.
- **Unused files** (listed in Context): deleted, with the decision recorded in `docs/DECISIONS.md`. They come back only if a feature needs them.

### D7. Splitting large files
Each split moves existing code into files named for one concern. Logic is not rewritten.

- **`annotation-layer.tsx`:** split into `geometry.ts`, `stroke-drawing.ts`, `shapes.ts`, `text-boxes.ts`, `eraser.ts`, `undo-history.ts`, `annotation-storage.ts`, `pointer-input.ts` and `AnnotationLayer.tsx`.
- **The toolbar:** split per tool group.
- **The reader:** split into the shell, header, format switcher and HTML content.
- **The studio:** split per panel.

Pure functions come out first, so they can be tested without a browser.

### D8. Tests and the coverage gate
- **Test tools:** `vitest` with `jsdom` and `@vitest/coverage-v8`.
- **What the gate measures:** the 80% line gate measures `src/shared/**/*.ts` and `src/modules/**/*.ts`. React component files (`*.tsx`) are covered instead by browser checks with `playwright-core`, under `scripts/browser-checks/`. CI runs those on merges into the base branch.
- **Why:** most of Jatin's components draw on canvas or run in a sandboxed iframe. Unit tests for them would mostly test the test setup. This narrowing of the guide's rule goes into `docs/DECISIONS.md` for the maintainer.
- **Alternative rejected:** counting `.tsx` files. Reaching 80% that way needs hundreds of brittle component tests before any feature can return.

### D9. Commit and PR rules job
`scripts/check-commits.ts` runs in CI on `base..head`, reading commit lists from `git log --name-status -M`. It checks four things:

1. **Files:** each commit touches exactly one path. A rename counts as one path, and `package.json` may pair with `package-lock.json`.
2. **Message:** each message matches `^[a-z][a-z0-9-]*: \S` and is at most 72 characters.
3. **History:** no commit has two parents, and no message starts with `WIP`.
4. **Size:** the PR has at most 10 commits.

On failure it prints the commit, the rule and the fix. It has its own tests (D8).

### D10. Module boundary lint rule
A small local ESLint rule, `eslint-rules/module-boundaries.mjs`, enforces two things:

- **Between modules:** a file under `src/modules/a/` may not import `src/modules/b/`, whether by alias or by a relative path.
- **From outside a module:** files outside a module may import only `@/modules/<key>` (its `index.ts`).

`no-restricted-imports` can't express "any module but your own" without one override per module, so a custom rule is simpler. The rule ships with tests. Lint suppressions are not allowed, so the rule can't be silenced.

### D11. Settings
- **One reader:** `shared/config/env.ts` reads each `NEXT_PUBLIC_*` variable by its literal name, because Next inlines them at build time. A missing value throws `Missing setting NEXT_PUBLIC_…`.
- **Example file:** `.env.example` lists every variable with dummy values.
- **Fallbacks removed:** the hard-coded Firebase values and the super-admin email leave the code. The email becomes `NEXT_PUBLIC_SUPER_ADMIN_EMAIL`.

### D12. Order of work and PR size
Every PR has at most 10 one-file commits and its own task, and a PR may leave nothing half-wired. Phase 2 moves one module per PR, or more PRs where a split needs more than 10 commits. The first commits in each PR add the new files, then route files switch, and the old files are deleted last, so the PR passes `npm run check` as a whole.

### D13. Phase 3: fork features as optional modules
Rows refer to the feature list doc. Each line becomes its own OpenSpec change when started, in this order:

| Order | Module | Feature rows | Plugs into |
|---|---|---|---|
| 1 | `paged-notes` | 1, 2, 3, 4, 20, 21 (fonts, A4 pages, complete HTML lessons, zoom, editor preview, font warning) | `reader.contentRenderer`, `editor.previewRenderer` |
| 2 | core reader setting | 5 (read mode by default) | small change in `note-reader` |
| 3 | `full-screen` | 7 | `reader.toolbarItem` |
| 4 | `note-links` | 8, 12 | `reader.contentRenderer` hook, `annotations` text-box hook |
| 5 | `note-fields` | 6 | `reader.contentRenderer` hook |
| 6 | `html-pdf-export` | 9 | `reader.noteMenuItem` |
| 7 | `annotations` updates | 10, 11 (page-layout storage, handwriting) | inside `annotations` |
| 8 | shared data foundation | 14, 15, 16, 17 (Firebase token, migrations, tables, publish versions) | `shared/data`, `supabase/` |
| 9 | `annotation-sync` | 18, 13 | `annotations` storage contract |
| 10 | `answer-sync` | 19 | `note-fields` storage contract |
| 11 | `editor-sections` | 22, 23, 24 (toolbar fix, contributor sections, image insert) | `editor.tool` |
| 12 | `note-diff` | 25, 26 | `shared/contracts` diff types |
| 13 | `version-history` | 27 | `reader.noteMenuItem`, `reader.overlay` |
| 14 | `suggestions` | 28–32 | routes `/suggestions`, `/review`; `reader.noteMenuItem`; `userMenu.item`; `studio.panel` |
| 15 | `on-page-editing` | 33, 34, 37, 38, 39 | suggestions' editor contract |
| 16 | `note-comments` | 35, 36 | `reader.overlay`, `reader.noteMenuItem` |

- **How dependencies work:** a feature that needs another one reaches it only through a contract in `shared/contracts`, never by import. When the other feature is absent, it hides the parts that need it.
- **Rows 40–43:** test setup comes in phase 1. Dev pages become browser checks inside each module. OpenSpec docs travel with their change, and the lockfile travels with `package.json`.

## Risks / Trade-offs

- **Many PRs:** about 14,000 lines in one-file commits, at most 10 per PR, means roughly 40 PRs for phases 1–2 alone. → Keep each PR one task with a clear done-when, and keep the order strict so nothing waits on review out of order.
- **Partial builds:** intermediate commits in a PR may not build on their own. → The PR as a whole must pass `npm run check` (D12), and the commits job does not build each commit.
- **Behaviour drift during moves:** → Before phase 2 starts, record browser checks of today's behaviour on 5d2be28 (pages, reader, annotations, PDF export, studio). Run them after every phase-2 PR.
- **Extension points too generic or too narrow:** → Phase 2 adds only the points Jatin's own optional modules need. Phase-3 changes add more as their features require, each in its own PR.
- **"Module" means two things:** → The glossary in `docs/ARCHITECTURE.md` uses "course module" for chapters, everywhere.
- **Coverage gate narrower than the guide:** → Recorded in `docs/DECISIONS.md` for the maintainer, and revisited once phase 2 is done.
- **Missing settings stop the app:** removing hard-coded fallbacks means a missing `.env` stops it. → Use `.env.example`, a clear startup error, and set the Vercel variables before any deploy of this branch.

## Migration Plan

1. Push `rebuild/modular`, then protect it on GitHub: require the `check`, `commits` and `modules` jobs, require one review, and allow only rebase merges. The maintainer does this.
2. Phase 1 PRs, then phase 2 PRs, then phase 3 changes in the D13 order.
3. Nothing changes on `main` or production while this runs.
4. **Rollback:** the branch is separate, so dropping a PR is reverting its commits on `rebuild/modular`. `docs/ROLLBACK.md` covers deploys once this branch replaces `main`.

## Open Questions

- Whether Jatin wants the phase-2 reorganisation in his `main`, or only the feature modules. It doesn't change the plan: phase 2 PRs can be offered to him as they are.
- The exact contract shapes for phase-3 extension points. Each phase-3 change settles its own.
