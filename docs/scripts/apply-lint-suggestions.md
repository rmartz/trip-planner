---
type: Script
title: apply-lint-suggestions
description: Applies one ESLint rule's editor suggestions across the repo until none remain, to regenerate a suggestion-only rule's fix commit.
resource: scripts/apply-lint-suggestions.mjs
tags: [lint, codemod]
timestamp: 2026-12-15
---

# apply-lint-suggestions.mjs

`eslint --fix` applies auto-fixes but never editor suggestions. A rule that
offers its correction only as a suggestion, because a person should normally
decide (for example `local/alphabetical-members`, where key order can matter at
runtime), uses this script to apply its suggestions in bulk. The main use is
regenerating that rule's generated fix commit on a fresh `main` instead of
hand-resolving merge conflicts.

## Usage

```bash
node scripts/apply-lint-suggestions.mjs local/alphabetical-members src
pnpm exec prettier --write src
```

The first argument is the rule id. Any further arguments are the paths to lint;
the default is the whole repository.

## Behavior

Lints the paths with the repo's ESLint config and applies the first suggestion of
the rule's first report in each file. Suggestions can overlap (nested objects),
so it re-lints and repeats until a pass applies nothing, up to 20 passes. It
does not format its output, so run Prettier afterwards. Check before running it
that the rule's reports are all safe to apply: a report whose suggestion should
not be taken needs an `eslint-disable` comment first.
