---
type: System
title: Retro Map Theme
description: The app's colour tokens (parchment paper, sepia ink, sea-teal accent, rust warnings), how they map onto shadcn's CSS variables in globals.css, the contrast rules behind them, and why the app is light-only.
resource: src/app/globals.css
tags: [design, theme, tailwind, shadcn, colours]
timestamp: 2026-12-16
---

# Retro Map Theme

The app's visual language is the "Retro Map" theme (epic #793). Its colours are
defined once, as CSS variables in [`src/app/globals.css`](../../src/app/globals.css),
and exposed to Tailwind through `@theme inline`, following shadcn's Tailwind v4
setup (`components.json` has `cssVariables: true`).

## Tokens

- **shadcn semantic tokens:** `background` (paper), `foreground` (ink), `card`,
  `popover`, `primary` (sea teal), `secondary`, `muted`, `accent` (teal tint),
  `destructive` (rust), `border` (line), `input` (ink 4), `ring` (teal), each
  with a `-foreground` partner where it is a fill. Use these through the
  utilities (`bg-primary`, `text-muted-foreground`, `border-border` …).
- **Additions:** `warning` / `warning-foreground` for warning callouts and pills;
  `ink`, `ink-2`, `ink-3`, `ink-4` text tones; `hairline` for subtle row
  separators; `accent-line` for accent borders and icon-button outlines;
  `backdrop` behind the page (the body is paper, so it shows only past the
  page until #790 places it); `heat-1` … `heat-4` for availability and
  calendar levels.
- **Fills vs. text:** like `accent`, `warning` is a pale fill. Write warning
  text with `text-warning-foreground`, never `text-warning`. Prefer the
  semantic text tokens (`text-foreground`, `text-secondary-foreground`,
  `text-muted-foreground`) over the `ink-*` tones they equal. `accent-line`
  avoids Tailwind's built-in `teal-*` palette names, which #791's lint rule
  flags.
- **Radius:** `--radius` is 6px. `rounded-lg` (6px) is for cards and buttons,
  `rounded-md` (4px) for menu items and, once #789 lands, inputs;
  `rounded-full` for pills.

The Storybook story **Theme / Retro Map** (`src/app/theme.stories.tsx`) shows
every colour token and text on each surface.

## Contrast rules

Against paper: ink 13.1:1, ink 3 6.4:1, teal 5.6:1, rust 5.8:1, warning text on
warning fill 7.3:1. The `border` line colour is only 2.1:1, so form-field
borders use `input` (ink 4, 3.2:1 on paper) to meet the 3:1 non-text minimum;
#789 gives fields a paper fill for that reason. Ink 4 is for decoration and
borders, never body text. Focus outlines use the full `ring` colour (5.6:1), not a translucent one.

## Light-only

The app always renders the light palette (#792): `color-scheme: light`, no
`prefers-color-scheme` overrides, and the `dark:` variant is bound to a `.dark`
class the app never sets, so leftover `dark:` utilities do nothing. A "night
map" palette is deferred to #794. Raw Tailwind palette classes and the
remaining `dark:` utilities are swept out in #791.
