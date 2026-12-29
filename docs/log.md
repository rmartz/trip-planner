---
type: Log
title: Documentation Change Log
description: Dated history of changes to the docs/ reference set.
timestamp: 2026-06-18
---

# Change Log

- **2026-12-20** — [pr-policy](systems/pr-policy.md): the workflow sets
  `stale-uat: disabled` (pr-policy-action v2.1.0), so a UAT sign-off survives
  later pushes; the agent removes it when a push changes what was tested.
- **2026-12-16** — [Lodging Status, Offers and Gap Count](systems/lodging.md):
  a host confirms before they stop hosting, and invited members who hadn't
  accepted are told their invitation was withdrawn. (#772)
- **2026-12-16** — [Lodging Status, Offers and Gap Count](systems/lodging.md):
  a host's card lists the guests staying with them. (#762)
- **2026-12-16** — [Lodging Status, Offers and Gap Count](systems/lodging.md):
  removing a member clears them out of lodging at every stop, sends their
  guests back to needing a place, and recomputes the gap.
  [memberUids Fan-Out Invariant](systems/member-uids-fan-out.md) notes that
  `removeGuest` now clears transport and lodging. (#759)
- **2026-12-16** — [Transport There and Home](systems/transport.md):
  removing a member clears them out of transport and recomputes the gap, and
  the Planner summary counts a driver's riders the same way seat claims do.
  (#706)
- **2026-12-16** —
  [Lodging Status, Offers and Gap Count](systems/lodging.md): un-marking a
  non-account member's "sorted own lodging" now returns them to "no reply"
  instead of `NeedLodging`, matching transport. (#707)
- **2026-12-15** — [Debug Auth](systems/debug-auth.md) now says the menu
  follows a session that another browser context switched to a different user, and
  [Local Firebase Emulators](systems/local-emulators.md) points at the shared
  session-cookie check in `src/lib/auth/session-cookie.ts`. (#773)
- **2026-12-15** — Added the [Transport There and Home](systems/transport.md)
  System page (#679): transport keyed by trip and direction instead of leg,
  seat offers and claims, and per-direction gap counts. Removed the
  leg-based `backfill-transport-gap-count` Script page with its script, and
  noted the seeded transport in [local emulators](systems/local-emulators.md).
- **2026-12-15** — PR previews are now opt-in: the preview caller deploys only
  PRs labelled `preview`, whatever their title type.
  [Debug Auth](systems/debug-auth.md) notes it.
- **2026-12-15** — Added the
  [apply-lint-suggestions](scripts/apply-lint-suggestions.md) Script page.
- **2026-12-14** — Added the
  [Lodging Status, Offers and Gap Count](systems/lodging.md) System page
  (#679): guest self-entry, host offers, accept/decline and their
  notifications, free beds, Planner demand and supply, and the lodging gap
  count.
- **2026-12-14** — Added the
  [Trip Availability (Removed for the MVP)](systems/trip-availability.md) System
  page: the Availability UI is removed and its path redirects to the trip page.
  The API, service and data are kept for the date poll (#626). (#752)
- **2026-12-14** — Noted in
  [memberUids Fan-Out Invariant](systems/member-uids-fan-out.md) that polls and
  activities don't carry `memberUids`. [Trip Polls and Activity
  Votes](systems/trip-polls.md) now says how quick vote changes are ordered.
- **2026-12-13** — Reworked [Debug Auth](systems/debug-auth.md) around the
  "Viewing as…" menu, now on every page, on previews and against the emulators,
  with side-by-side use and the fail-closed gates. Replaced the
  `seed-test-profiles` Script page with [seed-staging](scripts/seed-staging.md),
  which writes the emulators' cast and sample trip to staging. (#708)
- **2026-12-13** — Added how to test alongside another worktree, switch users and
  check trip dates across timezones to
  [Local Firebase Emulators](systems/local-emulators.md). (#683)
- **2026-12-13** — Added notes to
  [Local Firebase Emulators](systems/local-emulators.md) on finding Java,
  signing out before a reseed, and running a second set of emulators.
- **2026-12-08** — Added the
  [Single-Destination Trips and Member Stays](systems/single-destination-trips.md)
  System page (#678): the auto-created single stop, `useTripStop`, member
  arrival/departure dates and the person-nights helper.
- **2026-12-08** — Added the [Trip Polls and Activity Votes](systems/trip-polls.md)
  System page (#680) and noted the seeded activity poll and ballots in
  [Local Firebase Emulators](systems/local-emulators.md).
- **2026-12-07** — Added local Firebase emulator development (#677): the
  [Local Firebase Emulators](systems/local-emulators.md) System page and the
  [seed-emulators](scripts/seed-emulators.md) Script page, which cover
  `firebase.json`, the `NEXT_PUBLIC_USE_FIREBASE_EMULATORS` gate and the seeded
  sample trip.
- **2026-11-26** — Removed the caller workflow and System page for the retired
  PR automation. The [pr-policy](systems/pr-policy.md) caller moved to
  `rmartz/pr-policy-action` v2.0.0, which drops the sign-off-status and
  UAT-label inputs and the `status` / `workflow_run` triggers. The preview
  caller moved to `rmartz/vercel-preview-ci` v3.0.0, which gates on a
  functional title type or the `preview` label instead of `UAT ready`.
- **2026-11-26** — Moved the Node runtime to 26. The `dependabot-audit` page's
  list of hand-moved Node pins now includes `package.json` `engines.node` and
  the preview-deploy caller's `node-version`.
- **2026-10-13** — Adopted the shared
  [`rmartz/vercel-preview-ci`](https://github.com/rmartz/vercel-preview-ci)
  reusable workflow (#557). `preview-deploy.yml` is now a thin caller pinned by
  SHA, and Git-integration previews are disabled by `git.deploymentEnabled` in
  `vercel.json`. The `vercel-ignore-build` Ignored Build Step script, its helper,
  spec, and Script page are removed.
- **2026-10-13** — Added a `ci` Dependabot group for prettier
  (+ `prettier-plugin-*`) and the eslint family: pr-policy requires a `ci` title
  for any eslint/prettier version change, so they no longer ride the
  `dev-dependencies` base group. The `dependabot-audit` page and the audit's
  known groups were updated to match.
- **2026-10-01** — Retired the standalone `pr-title-lint.yml` workflow (the
  `Validate PR title` check). PR titles are now validated by pr-policy's `title`
  check, part of the [`pr-policy`](systems/pr-policy.md) check, which enforces
  the same Conventional-Commit grammar.
- **2026-10-01** — Added the `pr-policy` caller workflow
  (`.github/workflows/pr-policy.yml`, `rmartz/pr-policy-action` v1.4.5) and its
  [pr-policy](systems/pr-policy.md) System page. It posts the `pr-policy`
  verdict and keeps the UAT gate; it is not yet a required check.
- **2026-09-22** — Adopted the shared
  [`rmartz/storybook-ci`](https://github.com/rmartz/storybook-ci) reusable
  workflows (#554). The bespoke Storybook CI — `pr-screenshots.yml`,
  `.github/scripts/storybook-screenshots.mjs`, the per-PR `gh-screenshots-pr-<N>`
  image branch with its `pr-screenshots-cleanup.yml`, the `storybook-tests` /
  `build-storybook` jobs in `ci-actions.yml`, and the `.github/actions/playwright`
  composite — is replaced by two thin callers (`storybook-tests.yml`,
  `storybook-screenshots.yml`) pinned by SHA. Gallery images are now GitHub
  user-attachments (`gh --attach`), which needs a `STORYBOOK_SCREENSHOT_PAT`
  secret; capture scope widens from changed-stories-only to `colocation`. The
  System page was renamed `storybook-screenshots.md` → `storybook-ci.md` to match
  its wider subject.
- **2026-09-18** — Migrated the bespoke hygiene CI checks to the shared
  `@rmartz/repo-hygiene-action` composite Action (#537). Removed the `docs.yml` /
  `agents-md.yml` / `action-pins.yml` workflows and their `scripts/check-*.mjs`
  validators (and the `check-docs` / `check-agents-md` Script pages); the `okf`,
  `okf-index`, `md-pairing`, and `action-pins` checks now cover the same
  conventions, plus a `conflict-markers` and `docs-links` CI backstop. The
  `check-package-pins` validator stays bespoke (repo-hygiene's `package-pins`
  cannot enforce exact pins).
- **2026-09-15** — Corrected the Dependabot grouping model (#532, reversing part
  of #526/#528): the default is now two base groups (`dev-dependencies` /
  `production-dependencies`, all update types), with a package split out only
  when justified — `react` (functional, cross-boundary alignment) and
  `typescript` (data, its major repeatedly blocked CI). The former
  redux/storybook/vite/eslint/tailwind/prettier split-outs were folded back into
  the base groups. The `dependabot-audit` page was updated to describe measuring
  whether a base group hides a split-out candidate, rather than everything being
  ungrouped.
- **2026-09-14** — Added the `dependabot-audit` Script page for the new
  grouping-outcome audit: `scripts/dependabot-audit.mjs` classifies every
  Dependabot PR (clean / needed-fix / stuck / churn), attributes each to its
  group, and reports per-group intervention rates, run monthly by the
  `Dependabot audit` workflow into a standing tracking issue. Companion to
  un-grouping the dev/prod catch-alls in `.github/dependabot.yml` so bump
  outcomes become attributable per package. (#526)
- **2026-09-10** — Brought the reserved `index.md` files into OKF §8
  conformance: removed the disallowed `type`/`title`/`description`/`timestamp`
  frontmatter from `docs/index.md`, `docs/scripts/index.md`, and
  `docs/systems/index.md` (the bundle-root `docs/index.md` keeps only
  `okf_version`; the nested indexes carry none). The `check-docs` validator now
  checks `index.md` with a dedicated `indexFrontmatterError` rule that rejects
  any frontmatter beyond `okf_version`, and `okf.md` documents the exemption.
  (#511)
- **2026-09-08** — Migrated the index from the flat `docs/README.md` to OKF's
  reserved per-directory `index.md` (`docs/index.md`, `docs/scripts/index.md`,
  `docs/systems/index.md`); `README.md` is freed for general documentation. Added
  the `check-docs` Script page and the `Docs structure` CI workflow, which
  enforces OKF frontmatter on every non-reserved page and index-navigability
  (`index.md → sub/index.md → sub/page.md`). Added `docs/okf.md` (the first
  `Convention` page) explaining the OKF format and linking the authoritative
  Google spec; the frontmatter/type-vocabulary detail moved there from the
  index. (#501)
- **2026-09-07** — Added the `check-agents-md` Script page for the new agent
  directive-file convention: directives are authored once in `AGENTS.md`, every
  `AGENTS.md` is paired with a companion `CLAUDE.md`, and every `CLAUDE.md` is a
  bare `@AGENTS.md` wrapper (no directives, no symlinks), enforced by the
  `Agent directive files` CI workflow. The repo's own `CLAUDE.md` symlink was replaced
  with a real bare wrapper. (#496)
- **2026-07-06** — Updated the memberUids Fan-Out Invariant System page for the
  new `removeMemberAndSyncUids` removal seam: `removeGuest` now deletes the member
  and fans out the post-removal set in one atomic batch (closing the crash window,
  #426), and both fan-out seams chunk writes under Firestore's 500-write batch
  limit (#427). Documented the atomicity guarantee and its best-effort degradation
  past 499 writes.
- **2026-07-02** — Added the memberUids Fan-Out Invariant System page documenting
  that the denormalized `memberUids` array must stay identical across the trip
  document and every `members`/`stops`/`legs` document on membership changes, and
  centralized the fan-out behind `syncTripMemberUids` so add (invite acceptance /
  trip creation) and remove (`removeGuest`) paths maintain it atomically —
  removal now drops the ex-member UID so read access is revoked. (#97)
- **2026-06-30** — Added the `vercel-ignore-build` Script page for the Vercel
  Ignored Build Step gate (`vercel.json` `ignoreCommand`) that builds previews
  only for `feat:`/`fix:` PR titles, always builds production, and fails open on
  any uncertainty. Reads the PR title from the public GitHub REST API (no token);
  a richer label-based design is deferred to #410. Documents the counterintuitive
  exit-code semantics (exit 0 = skip, exit 1 = build).
- **2026-06-30** — Added the `check-package-pins` Script page for the CI ratchet
  that enforces the full `major.minor.patch` dependency-pin rule on
  `package.json`. The `Package pins` workflow is gated to package-changing PRs
  with a closed-input `paths` allowlist (contrast the documentation denylist used
  for open-input test jobs).
- **2026-06-29** — Added the Storybook Screenshot Previews System page. Moved PR
  screenshots off the single shared `gh-screenshots` branch (written by every
  PR under a `pr-<N>/` subdir) to a per-PR orphan branch `gh-screenshots-pr-<N>`
  that is force-pushed each run and deleted on PR close — concurrency-safe by
  construction, no new deps or secrets. (#399)
- **2026-06-28** — Removed the `update-config`, `deploy-config`, and `rotate-keys`
  Script pages and trimmed the deployment-config System page: those scripts were
  deleted because the `vercel` CLI they used is gone after dropping
  the archived deploy-scripts package; their role is slated for the planned
  `envctl` CLI.
  Config validation (`validate-config` / `env:validate`) and the YAML configs are
  retained. (#381)
- **2026-06-28** — Added the Debug Auth System page and the `seed-test-profiles`
  Script page for the staging/preview-only custom-token impersonation mode:
  synthetic-profile sign-in without OAuth, gated by environment, reserved uid
  prefix, an allowlist, a `synthetic` token claim, and the
  `NEXT_PUBLIC_ENABLE_DEBUG_AUTH` flag. (#379)
- **2026-06-24** — Removed the gitleaks secret-scan from the deployment-config
  pipeline along with the archived deploy-scripts dependency; config validation
  (`env:validate`) is retained. Updated the `validate-config` and
  deployment-config pages accordingly. (#377)
- **2026-06-23** — Added the `backfill-transport-gap-count` Script page for the
  one-off migration that backfills the computed `transportGapCount` field onto
  existing trip documents. (#257)
- **2026-06-18** — Established the OKF-structured `docs/` directory. Added the
  type vocabulary (`Index`, `Script`, `System`), the deployment-config pipeline
  System page, and Script pages for `update-config`, `deploy-config`,
  `rotate-keys`, `validate-config`, and `migrate-member-uids`. (#351)
