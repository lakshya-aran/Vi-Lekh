# Tasks

Each task below is one pull request into `rebuild/modular`, with at most 10 commits, one file per commit, and `area: what changed` messages. "Done when" is the check that closes it.

## 1. Base branch

- [x] 1.1 Push `rebuild/modular` (from Jatin's main 5d2be28) and commit this OpenSpec change, one artifact per commit. Done when the branch is on the fork and `openspec validate modular-rebuild` passes.
- [x] 1.2 Record today's behaviour as browser checks on 5d2be28 under `scripts/browser-checks/`: home page, course notes, reader (HTML and PDF), annotations, PDF export, and what editor and studio show a signed-out visitor. Done when each check prints PASS against `npm run dev` on the base branch.
- [ ] 1.3 Add signed-in browser checks for the editor and studio, using a test login the maintainer sets up (a Firebase test user, not a real account). Done when they print PASS with the test login and are skipped, with a message, without it.

## 2. Phase 1: checks and tooling

- [ ] 2.1 Add `.nvmrc`, `.env.example` and `.gitignore` entries for `.env` and `src/generated/`. Done when `nvm use` picks the pinned version and `git check-ignore .env` matches.
- [ ] 2.2 Add `shared/config/env.ts`, which reads every setting once, and its tests (normal, missing, empty, hostile values). Then switch the Supabase, Firebase and super-admin readers to it, removing the hard-coded fallbacks. Done when the tests pass and the app stops with "Missing setting …" without `.env`.
- [ ] 2.3 Add vitest, jsdom and coverage, plus the `test` and `check` scripts (types, lint, tests, 80% line gate over `src/shared` and `src/modules` `.ts` files). Done when `npm run check` exits 0.
- [ ] 2.4 Add `scripts/check-commits.ts` with tests: one file per commit (a rename is one file; `package.json` may pair with its lockfile), the message format, no merge or WIP commits, at most 10 commits. Done when the tests cover each rule failing and passing.
- [ ] 2.5 Add the module boundary ESLint rule (`eslint-rules/module-boundaries.mjs`) with tests for imports between modules, deep imports and relative escapes. Done when lint fails on a planted bad import and passes without it.
- [ ] 2.6 Add `scripts/generate-module-registry.ts` and `src/shared/extension-points/`, with tests for an empty `src/modules`, a missing manifest and duplicate keys. Wire the generator into the `predev`, `prebuild` and `pretest` scripts. Done when the generator writes a registry for zero modules and the build passes.
- [ ] 2.7 Add GitHub Actions jobs. `check` runs on every push. `commits` runs on every PR. `modules` removes each optional module, regenerates the registry and builds. The browser checks run on merges into the base branch. Done when all three jobs run green on a test PR.
- [ ] 2.8 Fill in `CONTRIBUTING.md` from the guide (maintainer = repo owner, tasks in OpenSpec `tasks.md`, local database `vilekh_local`) and add the PR template. Done when a fresh clone reaches a passing `npm run check` using only `CONTRIBUTING.md`.
- [ ] 2.9 Add `docs/ARCHITECTURE.md` (diagram matching the folders, and a glossary: module vs course module), `docs/CODE_GUIDE.md`, `docs/DECISIONS.md` (D3, D6 unused files, D8 coverage scope, D9, D10) and `docs/ROLLBACK.md`. Rewrite `README.md` in the guide's order. Done when every command in these docs has been run as written.

## 3. Phase 2: shared code

- [ ] 3.1 Move the Supabase clients and types and the Firebase app into `src/shared/supabase/` and `src/shared/firebase/`. Done when `npm run check` passes and the browser checks pass.
- [ ] 3.2 Split `notes-service.ts` into `src/shared/data/` files of under 200 lines each (courses, course modules, notes, revisions, course members, profiles, studio access), with tests per file. Done when no data file is over 200 lines, coverage is at least 80%, and the browser checks pass.
- [ ] 3.3 Move auth (context, roles, user menu, sign-in modal, `/auth/callback`) into `src/shared/auth/`, with tests for roles. Done when sign-in and sign-out work in the browser checks.
- [ ] 3.4 Replace `utils.ts` with `class-names.ts`, `format-date.ts` and `error-message.ts` in `src/shared/ui/`, with tests, and move the theme toggle there too. Done when `utils.ts` is gone and the checks pass.
- [ ] 3.5 Delete the six unused files (design D6) and record why in `docs/DECISIONS.md`. Done when the build passes and no import refers to them.

## 4. Phase 2: core modules

- [ ] 4.1 Create the `catalog` module (home page, `/courses` redirect) with a manifest and thin route files. Done when the home page browser check passes and lint passes.
- [ ] 4.2 Create the `course-notes` module (notes page, course sidebar split under 200 lines). Done when the course-notes browser check passes.
- [ ] 4.3 Create the `note-reader` module, split into shell, header, format switcher and HTML content, and expose `reader.overlay`, `reader.toolbarItem`, `reader.noteMenuItem` and `reader.contentRenderer`. Done when the HTML reader check passes with no optional modules present.
- [ ] 4.4 Create the `note-editor` module (edit page, HTML editor, sandboxed viewer, live preview, block converter, math HTML) with tests for the converters, and expose `editor.tool` and `editor.previewRenderer`. Done when the editor browser check passes.
- [ ] 4.5 Create the `studio` module (page split per panel, plus the six modals) and expose `studio.panel`. Done when the studio browser check passes. This may take two PRs to stay within 10 commits.

## 5. Phase 2: Jatin's optional modules

- [ ] 5.1 Create the `annotations` module: split `annotation-layer.tsx` and `annotation-toolbar.tsx` into files under 200 lines (design D7), test the pure functions (geometry, undo history, eraser, storage), and contribute `reader.overlay` and `reader.toolbarItem`. Done when the annotations browser check passes and the app builds with the folder removed. This may take several PRs.
- [ ] 5.2 Create the `pdf-notes` module (PDF viewer and page view), contributing `reader.contentRenderer` for PDF notes. Done when the PDF reader check passes and the app builds with the folder removed.
- [ ] 5.3 Create the `pdf-export` module, reading annotations through `shared/contracts` and contributing `reader.noteMenuItem`. Done when the PDF export check passes, and passes again with `annotations` removed (exporting without annotations).

## 6. Phase 2 sign-off

- [ ] 6.1 Run every browser check, `npm run check` and the `modules` job on the finished phase 2. Done when all pass, no file in `src/` is over about 200 lines, and nothing under `src/components` or `src/lib` remains.

## Workflow follow-up

- Phase 3: open one OpenSpec change per row of the design D13 table, in that order, each following the same PR rules.
- Archive this change once group 6 passes and the maintainer has reviewed it.
