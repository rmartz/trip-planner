import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Focus indicators use the full `ring` colour (5.6:1 on paper), never a
// translucent one such as `ring-ring/50` (about 2.1:1, below the 3:1 minimum).
// See docs/systems/retro-map-theme.md. ESLint skips src/components/ui, so this
// spec guards the primitives instead.
const UI_DIR = join(process.cwd(), "src/components/ui");
const TRANSLUCENT_RING = /\b(?:ring|outline)-ring\/\d+/;

const primitiveFiles = readdirSync(UI_DIR).filter(
  (file) =>
    file.endsWith(".tsx") &&
    !file.endsWith(".spec.tsx") &&
    !file.endsWith(".stories.tsx"),
);

describe("UI primitive focus rings", () => {
  it.each(primitiveFiles)("%s uses only full-colour focus rings", (file) => {
    const source = readFileSync(join(UI_DIR, file), "utf8");
    expect(source).not.toMatch(TRANSLUCENT_RING);
  });
});
