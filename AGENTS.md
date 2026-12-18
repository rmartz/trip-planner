# Code Standards

## Package Manager

- Always use `pnpm`. Never `npm` or `yarn`.

### Dependency pins

- **Exact version pins.** Every dependency in `package.json` must pin an exact `major.minor.patch` version with **no** range operator — e.g. `4.1.13`, never `^4.1.13`, `~1.2.3`, `^4`, or `^4.1`. This is a deployed app that publishes no package, so an exact pin forces every version change (including a within-range patch/minor) into its own reviewed, CI'd `package.json` diff — the trusted patch/minor bumps auto-merge via bot-automerge — instead of slipping in through an unrelated PR's `pnpm-lock.yaml` regen, where a tooling bump (e.g. Prettier) could silently change formatting or behavior. A trailing prerelease/build suffix (`-rc.1`, `+build`) is allowed. Enforced in CI by `.github/workflows/package-pins.yml`.

### GitHub Actions pins

- **SHA-pin every third-party action.** Any external `uses:` in a workflow or composite action must reference the full 40-character commit SHA its tag resolves to, with a trailing **full-semver** version comment (`# vMAJOR.MINOR.PATCH`) — e.g. `uses: actions/checkout@9c091bb21b7c1c1d1991bb908d89e4e9dddfe3e0 # v7.0.0`, never `@v7` and never a partial `# v7` or a non-version note. Mutable tags/branches let a compromised upstream tag re-point at malicious code that then runs in CI; the SHA is immutable. The semver comment is what Dependabot's `github-actions` ecosystem parses to know the pinned release and keep the SHA updated, so it is required too (a missing or non-semver comment strands the pin). Local `./…` composite actions are in-repo and exempt. Enforced in CI by the `@rmartz/repo-hygiene-action` composite Action (`.github/workflows/repo-hygiene.yml`, the `action-pins` check).

## Common Commands

```bash
pnpm dev              # Start dev server
pnpm emulators        # Start Firebase emulators (needs Java 21+); see docs/systems/local-emulators.md
pnpm emulators:seed   # Wipe and reseed the emulators with the sample trip
pnpm staging:seed     # Reset the sample trip and test users on staging; see docs/scripts/seed-staging.md
pnpm build            # Production build
pnpm lint             # Lint
pnpm format           # Format
pnpm test             # Run tests with Vitest
pnpm tsc              # Type check
pnpm storybook        # Start Storybook dev server (port 6006)
pnpm build-storybook  # Build static Storybook
pnpm run env:validate # Validate deployment config files against schema
```

## Worktree Setup

After creating a git worktree (`git worktree add .git-worktrees/<name> -b <branch> origin/main`), run `pnpm install --frozen-lockfile` inside it before invoking any build or test commands. pnpm's `node-modules` linker creates per-directory `node_modules` trees; a fresh worktree has none. The global store is already populated so this step only creates hardlinks — it takes a few seconds and requires no network access.

## Deployment Config

Public (non-secret) environment config lives in `deployment/{env}.yml` and is validated against `deployment/schema.yml`. Only `NEXT_PUBLIC_*` and explicitly allowlisted keys are permitted; patterns matching `*SECRET*`, `*_TOKEN*`, or `*PRIVATE_KEY*` are hard-denied.

- To edit a value, update the relevant `deployment/{env}.yml` by hand (only `NEXT_PUBLIC_*` / allowlisted keys).
- Deployment config is validated on every commit via `.husky/pre-commit` and in CI via `.github/workflows/validate-config.yml` (`scripts/validate-config.mjs`).
- Local tooling to push config to Vercel and rotate secrets (formerly `deploy-config.sh` / `update-config.sh` / `rotate-keys.sh`) is being replaced by the planned `envctl` CLI; those scripts were removed once the archived deploy-scripts package (which transitively provided the `vercel` CLI) was dropped.

## Preventing Recurrence

Every piece of review feedback is two tasks: fix this instance, and stop the next one. The feedback may come from a person, the `/review` skill, a bot, or a CI failure. After the fix, climb this ladder and take the **highest rung that fits**. Settle on a lower rung only when every rung above it doesn't fit.

1. **Make it unrepresentable.** Change a type or API so the mistake doesn't compile. Examples: a union instead of a loose `string`, a required field, or one named module that owns the operation.
2. **Enable an existing lint rule.** Core ESLint, typescript-eslint or an installed plugin may already catch it. A `no-restricted-syntax` selector or a `no-restricted-imports` entry in `eslint.config.js` covers most "never do X (here)" feedback in a few lines.
3. **Write a custom ESLint rule** in `eslint-rules/` (see [its AGENTS.md](eslint-rules/AGENTS.md)). **Strongly favored** whenever the pattern shows in the syntax tree or the types but no existing rule fits. A rule is usually well under 100 lines plus a `RuleTester` spec. It runs in the editor, in pre-commit and in CI, and when the fix is mechanical it fixes the code too. Don't settle for prose because a rule looks like effort.
4. **Add another automated check**, for what ESLint can't see (file layout, config files, cross-file invariants): a test that pins the behavior, a `scripts/` check, or a `repo-hygiene` check.
5. **Write it down.** Add or sharpen a directive in this file only for what needs judgment, such as naming quality, when to split a component, or test design. Prose is the last resort, because it only works when someone notices, every time.

A one-off slip that no reasonable rule would catch needs only the fix. Say so; don't force a rule.

When you add a rule or check:

- **Give the rule its own PR** unless it is small and its fixes touch only files the reviewed PR already changes; don't let a review grow a feature PR. If it can't be done now, open a `Tech Debt` issue with the rule ready to enable. Don't fall back to prose.
- **Fix every existing violation in the PR that enables the rule**, using the rule's auto-fix where it has one, so `pnpm lint` stays at zero warnings. A rule whose fix touches many files lands as one generated `eslint --fix` commit, regenerated on fresh `main` instead of hand-resolving conflicts. If the violations are too many or too risky to fix in scope, open a `Tech Debt` issue with the rule ready to enable.
- **Scope exceptions in config** (`files` / `ignores` in `eslint.config.js`), not with blanket disables. Give a single justified exception `// eslint-disable-next-line <rule> -- <reason>`.
- **Trim the prose the rule now enforces** in this file to a short pointer naming the rule: the rule is the source of truth.
- **Report the rung in your reply to the feedback**: the rule or check that now prevents it, or why none fits.

## TypeScript

- Strict mode throughout. No `any` types, no `@ts-ignore` (ESLint-enforced via `typescript-eslint` strict).
- Do not use `null` unless required for API compatibility or when explicitly distinguishing `null` from `undefined`. Prefer `undefined` for absent/optional values throughout the codebase.
- Prefer explicit `interface` names scoped to their component (e.g., `interface UserProfileCardProps` not `interface Props`). For component props, `local/component-props-interface` blocks inline object types and a bare `Props`; scoping the name to the component is by convention.
- Use `async/await`, not `.then()` chains (ESLint-enforced).

## File Organization

- **Source files**: Keep under ~200 lines (split at ~240). Large files should be split by logical concern. A **hard cap of 400 lines** is enforced by the eslint `max-lines` rule (`pnpm lint` / editor / CI); the ~200/240 targets are what you aim for, not the limit.
- **Test files**: Keep under ~300 lines (split at ~360), **hard cap 600** (also eslint `max-lines`). Use `.spec.ts` / `.spec.tsx` extension (not `.test.ts`; ESLint-enforced). When splitting, organize into a `{module}-tests/` directory with domain-specific files.
- **Components**: A component file contains its primary component and props interface. A sub-component may be co-located in the same file if it owns no hooks, state, effects, or context, and is used only by the parent component in that file — e.g., a context wrapper, structural template, or props alias. A sub-component must be in its own file when any of these are true: it owns hooks, state, effects, or context; it is referenced from multiple parents; or it is substantial enough to warrant its own stories or tests (e.g., list items, row components, panels, form sections). All component props must be defined as an explicitly named interface (e.g., `interface UserListProps`), never inline in the function signature (`local/component-props-interface`).
- **Type files**: Convert large type files into barrel-exported directories with one file per logical domain.
- Add a barrel `index.ts` when a component or module directory exposes a public API or already
  follows a barrel pattern; do not require one for every directory (e.g. ShadCN-generated
  `src/components/ui/` has no barrel by convention).
- Use named exports, not default exports (`no-restricted-exports`). The exceptions are
  scoped in `eslint.config.js`: Next.js special route files (`page`, `layout`, …), Redux
  slices, and story files, whose only allowed default export is `export default meta`.

### Vertical structure (improve-on-write)

The codebase is migrating from a type-siloed layout (top-level `components/`,
`hooks/`, `services/`, `store/`) toward **domain verticals** — a feature's
components, hooks, services, and types living together behind a public `index.ts`,
so "code that changes together lives together." The target structure and the
per-domain migration order are tracked in #454.

- **Leave it cleaner than you found it (Boy Scout Rule).** When you edit a file that
  still lives in a type silo, opportunistically move it — and the closely-related
  files you are already touching — toward its domain vertical instead of adding to
  the silo. This incremental improve-on-write is the primary engine for #454: most
  of the migration should fall out of normal feature work rather than waiting for
  dedicated refactor PRs. It mirrors the refactor-on-write expectation for oversized
  files.
- **Do not grow the anti-pattern.** Land new domain code in its vertical from the
  start (per the target layout in #454); do not add new files to the legacy
  top-level `components/` / `hooks/` / `services/` silos.
- **Scope the cleanup to what you touch.** Extract along the seam you are already
  working in; do not embark on a sprawling reorg of untouched domains. If a move
  would balloon the diff (rewriting dozens of importers), open a dedicated per-domain
  PR against #454 and leave a note instead of forcing it into unrelated work.
- **Respect import direction.** Lower layers stay UI-agnostic — `lib/` and
  `services/` must not import components or routes, and nothing imports route files
  under `app/`. This layering is enforced by `eslint-plugin-boundaries`.

## Code Conventions

- **Favor type inference.** Explicit generic type arguments (for example, `someFn<Foo>(...)`) are a code smell when TypeScript can infer them.
- **No spurious variables.** Do not assign a value to a variable only to immediately return it on the next line — return the expression directly instead (`local/no-immediate-return`, auto-fixable).
- **No IIFEs** (ESLint-enforced). Extract the logic into a named helper function or compute the value with a plain expression instead.
- **No function-style imports** (ESLint-enforced). Use a module-level `import type { … } from "…"` instead of inline `import("…").Type`. Bare `typeof import("…")` module-type queries (e.g. `vi.importActual`) and dynamic `await import("…")` for conditional loading (e.g., Sentry instrumentation) remain acceptable.
- **No unnecessary helpers.** Do not extract logic into a helper function unless it separates significant logic or belongs in a different module. Three similar lines is better than a premature abstraction.
- **Alphabetical ordering** minimizes merge conflicts and makes additions predictable in situations where order carries no semantic value:
  - **Enum members** and **constant object keys** (e.g. `as const` lookup tables): always alphabetize (`local/alphabetical-members`; its editor suggestion sorts them). It covers string-valued enums and the keys of `as const` objects. Where key order matters at runtime (`Object.values`/`entries`), wrap the object in `/* eslint-disable local/alphabetical-members -- <reason> */` … `/* eslint-enable local/alphabetical-members */`. To regenerate the existing fixes, run `node scripts/apply-lint-suggestions.mjs local/alphabetical-members src`, then Prettier.
  - **Named import members** within a single `import` statement: list in alphabetical order (e.g. `import { cleanup, render, screen }` not `import { screen, render, cleanup }`). Enforced automatically by the `sort-imports` ESLint rule — violations are lint errors (except `src/components/ui/`, which is excluded from ESLint as ShadCN-generated code). Aliased specifiers sort by their local binding name (e.g. `signOut as firebaseSignOut` sorts under `f`). Note: the _order of import statements_ (grouping by framework/library/local) is intentional and is not constrained.
- **Value sets: default to a structural string union or `as const` over an `enum`.** For a fixed set of named values, prefer a string union (`type Status = "active" | "inactive"`), or — when the values are also needed at runtime (validation, iteration) — an `as const` array with a derived type (`const STATUSES = ["active", "inactive"] as const; type Status = (typeof STATUSES)[number]`). Both stay structural: serialized/wire strings (Firestore docs, API payloads, query params) assign without a cast and they emit ~no runtime, whereas a string `enum` is nominal (forces a cast at every serialization boundary) and ships a runtime object. Reserve `enum` for either (a) an internal-only set you iterate as a unit and never serialize raw, or (b) a domain type whose persistence is already centralized behind a `firebaseTo{Domain}()` / `{domain}ToFirebase()` converter seam — which is how the repo's existing domain enums work, so do not churn those. Deciding axis: does the value cross a wire/persistence boundary with no converter? → union / `as const`. Export new value-set types from the module barrel where one exists.

## Naming Conventions

- **Firebase schema conversions**: `{domain}ToFirebase()` / `firebaseTo{Domain}()`.
- **Redux slices**: File suffix `-slice.ts`.
- **Presentational views**: Components extracted for testability use the `{Component}View` suffix.

## User-Facing Text

- For any new or modified UI component, store user-facing strings in a co-located copy file
  (e.g., `ComponentName.copy.ts` or `copy.ts`) for internationalization (i18n) readiness.
  Do not introduce new hardcoded display strings inline in components you are actively changing.

  Existing hardcoded strings elsewhere in the codebase are technical debt to be migrated over
  time; this rule does not require unrelated cleanup.

- Calls to action name the action the button performs ("Add expense", "Update dates", "Invite"), never "Save", which sounds like storing a word-processor file (`local/no-save-wording`).
- Copy files export a single `as const` object named `{SCOPE}_COPY` (e.g., `HOME_PAGE_COPY`, `USER_PROFILE_COPY`), enforced by `local/copy-file-exports`.

## Documentation

- Keep documentation in sync with the code — outdated docs are worse than no docs.
- Reference docs live in `docs/`, structured per Google's Open Knowledge Format
  (OKF): one concept per markdown file with YAML frontmatter, cross-linked and
  indexed by per-directory `index.md` files (OKF's reserved index filename). The
  root [`docs/index.md`](docs/index.md) links each section's `index.md`, which in
  turn lists that directory's pages, so navigation flows
  `index.md → sub/index.md → sub/page.md`. Read the index before a task to
  retrieve relevant context (scripts, subsystems).
- **Every non-reserved `docs/` page must have OKF frontmatter** with a non-empty
  `type` (`title`, `description`, `resource`, `tags` recommended); use a `type`
  from the vocabulary table in [`docs/okf.md`](docs/okf.md), which explains the
  OKF format and points to the authoritative spec. `README.md` is exempt — it is
  reserved for general, non-index documentation.
- When you add a `docs/` page, add it to its directory's `index.md` (creating that
  `index.md` — and linking it from the parent `index.md` — if the directory is
  new), and add a dated entry to `docs/log.md`.
- This structure is enforced in CI by the `@rmartz/repo-hygiene-action`
  composite Action (`.github/workflows/repo-hygiene.yml`, the `okf` and
  `okf-index` checks).

## Agent Directive Files

- **All directives live in `AGENTS.md`.** `AGENTS.md` is the single source of truth for a
  directory's agent instructions; author and edit directives there, never in `CLAUDE.md`.
- **Every `AGENTS.md` has a companion `CLAUDE.md`** in the same directory, and every `CLAUDE.md`
  has a companion `AGENTS.md`. The two files are always paired.
- **Every `CLAUDE.md` is a bare wrapper** whose only content is the Claude Code import line
  `@AGENTS.md` — no directives, no other text, no symlinks. This feeds the `AGENTS.md` directives
  to Claude Code while keeping them authored once.
- This pairing is enforced in CI by the `@rmartz/repo-hygiene-action` composite Action
  (`.github/workflows/repo-hygiene.yml`, the `md-pairing` check with `wrapper: true`).

## React / Next.js Standards

### Framework

- Next.js with App Router (not Pages Router).
- **Read the bundled docs before writing Next.js code.** The installed version may differ from your training data. Version-matched docs ship in `node_modules/next/dist/docs/` (search `llms.txt` there by topic). `next.config.ts` sets `agentRules: false` and `experimental.agentUpgrade: false`, so `next dev` doesn't write its own managed blocks into this file. Don't re-enable them, and leave `experimental.agentFeedback` off, since each of these would dirty every worktree. (`agentUpgrade: false` also turns off Next's security-advisory reminders. Dependabot covers Next.js security bumps.)
- UI components: ShadCN UI. Do not install other component libraries.
- Styling: Tailwind CSS (comes with ShadCN). No CSS modules or styled-components.

### Client Components

- `"use client"` directive required on all React client components (Next.js App Router).
- React hooks must be called unconditionally — hooks before any early returns.

### JSX

- **No imperative logic inside JSX.** Imperative logic means anything that requires a statement rather than an expression: `const`/`let` declarations, `if`/`switch` blocks, loops, or any sequence of statements that produces a result through side effects. All such logic must live in the component body before the `return` statement, or be extracted into a child component. Expressions of any complexity are permitted directly in JSX — ternaries, logical operators (`&&`, `||`, `??`), method chains (`.map()`, `.filter()`, `.find()`), nested function calls, and template literals are all fine as long as they form a single expression with no intermediate bindings. Multi-statement callback functions passed as JSX props (e.g. `onChange={(e) => { setValue(e.target.value); setError(undefined); }}`) are permitted — the prohibition targets imperative logic in JSX structure, not callback bodies.

### Component Structure

- Components should have a single JSX return statement. Invalid states should be prevented by the type system or guarded against by the calling component. An early `return null` can be acceptable if the invalid state is infeasible for the parent component to detect, but the component itself should be returned as a single JSX block.

## Storybook

- Story files are co-located with their component: `ComponentName.stories.tsx`.
- When adding or modifying a UI component, add or update its Storybook story to cover key visual states.
- Stories should use mock data fixtures — never import from Firebase or depend on runtime providers (QueryClient, Redux store, Next.js router). Value imports of Firebase, React Query, Redux, `next/navigation`, `@/services`, `@/hooks` and `@/store` are blocked in stories (`no-restricted-imports`).
- Components that are too hook-dependent to render in isolation should use a presentational split: extract rendering into a `ComponentNameView` that accepts callbacks, and keep the original as a thin wrapper that wires up hooks.

## Component Tests

- Test files are co-located with their component: `ComponentName.spec.tsx`.
- When adding or modifying a UI component, add or update its test to verify rendering behavior and key prop-driven states.
- Use `@testing-library/react` with `vitest`. Testing Library cleanup runs after every test automatically (`src/test-setup/rtl-cleanup.ts`, a Vitest `setupFiles` entry for the `hooks` and `components` projects). New specs don't call `cleanup`; the per-spec calls in existing specs are redundant and pending removal. A new Vitest project that renders must list the same `setupFiles` entry.
- Do not use `.toBeInTheDocument()` (ESLint-enforced) — use `.toBeDefined()` or check `.textContent` instead.
- Assert against copy constants (e.g., `HOME_PAGE_COPY`) rather than hardcoded strings.
- Test presentational view components directly; avoid mocking hooks in tests where possible.

## Testing Conventions

- Use `describe`/`it` from Vitest, not `test` (ESLint-enforced).
- Test fixture generators use `make{DomainName}()` (e.g., `makeUser()`, `makeSession()`).
- When splitting large test files, organize into `{module}-tests/` directories.

### Test Design

- **Control inputs and outputs.** Do not rely on a function's default return values as the assertion of a test unless the purpose of the test is specifically to verify those defaults. Use explicit, non-default values so a passing test proves the value was produced by logic, not inherited from an initializer.
- **One reason to fail per test.** Each test should assert a single logical outcome. Helper functions are fine, but if a test invokes two functions from the codebase it should be explicitly testing how those two interact. Incidental coverage of a second function is not a reason to combine assertions.
- **Keep tests simple.** A failing test should make it immediately obvious whether the failure is a bug or an intentional change in behavior. If understanding a failure requires reading more than one layer of test setup or multiple assertions, split the test.
- **Granularity scales with level of abstraction.** Low-level functions (pure utilities, serializers) warrant thorough edge-case coverage. High-level functions (service orchestration) should have smoke tests that verify they correctly apply the lower-level logic — not re-test every edge case that belongs in the lower-level tests.

## GitHub Issues

- When picking the next task from a milestone, use `gh issue list --milestone "<milestone title>" --state open`.

## Git Conventions

- Branch names: lowercase with hyphens, prefixed by type: `feature/`, `chore/`, `refactor/`, `docs/`, with issue number suffix (e.g., `feature/user-profile-42`).
- Commit messages: imperative verbs (Add, Implement, Fix, Update, Extract, Remove). No `feat:`/`fix:` prefixes.
- PR titles must follow Conventional Commits format: `<type>: description` or `<type>(<scope>): description`. Valid types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `style`, `perf`, `ci`, `build`, `revert`. A `!` suffix is allowed before the colon to denote breaking changes (e.g., `feat!: remove legacy auth`). This is enforced by pr-policy's `title` check, part of the `pr-policy` check.
- PR descriptions must use `Closes #123`, `Fixes #123`, or `Resolves #123` to trigger GitHub's automatic issue close on merge. Phrases like "Addresses #123" or "Related to #123" do NOT trigger auto-close.
- **Vercel preview deploys are opt-in with the `preview` label.** Test locally on a `<name>.localhost` host by default (see [Common Commands](#common-commands) and [`docs/systems/local-emulators.md`](docs/systems/local-emulators.md)). Add `preview` only to a PR that needs a real hosted deployment; every deploy spends Vercel's shared daily deploy quota. Previews are served only on per-deployment `*.vercel.app` URLs, which Firebase does not authorize for Google sign-in, so sign in there with the [debug-auth](docs/systems/debug-auth.md) menu. A labelled PR, drafts included, deploys when the label is added and again on each push. Removing the label stops further deploys. The title type alone never deploys, and `no preview` or `do not merge` skips even a labelled PR. A push by Dependabot runs without Vercel secrets, so it fails rather than deploys. The `Preview Deploy` workflow (`.github/workflows/preview-deploy.yml`) calls the shared [`rmartz/vercel-preview-ci`](https://github.com/rmartz/vercel-preview-ci) reusable workflow, which deploys via the Vercel CLI and posts the URL as a sticky PR comment. `vercel.json`'s `git.deploymentEnabled` turns off Vercel's own Git-integration previews, so `main` deploys to production and no other branch deploys automatically.
