// Applies one ESLint rule's editor suggestions across the repo until none
// remain. `eslint --fix` never applies suggestions, so a rule that offers its
// correction as a suggestion (e.g. local/alphabetical-members) uses this to
// regenerate a mechanical fix commit on fresh main. Run Prettier afterwards.
//
// Usage: node scripts/apply-lint-suggestions.mjs <rule-id> [paths…]
import fs from "node:fs";
import { ESLint } from "eslint";

const [ruleId, ...paths] = process.argv.slice(2);
if (ruleId === undefined) {
  console.error(
    "Usage: node scripts/apply-lint-suggestions.mjs <rule-id> [paths…]",
  );
  process.exit(1);
}
const targets = paths.length > 0 ? paths : ["."];
const eslint = new ESLint();

// Suggestions can overlap (nested objects), so apply one per file per pass and
// re-lint until a pass applies nothing.
const MAX_PASSES = 20;
let converged = false;
for (let pass = 1; pass <= MAX_PASSES; pass++) {
  const results = await eslint.lintFiles(targets);
  let applied = 0;
  for (const result of results) {
    const fix = result.messages.find(
      (message) => message.ruleId === ruleId && message.suggestions?.length,
    )?.suggestions?.[0]?.fix;
    if (fix === undefined) continue;
    const text = fs.readFileSync(result.filePath, "utf8");
    fs.writeFileSync(
      result.filePath,
      text.slice(0, fix.range[0]) + fix.text + text.slice(fix.range[1]),
    );
    applied++;
  }
  console.log(`pass ${pass}: applied ${applied} suggestion(s)`);
  if (applied === 0) {
    converged = true;
    break;
  }
}
if (!converged) {
  console.error(
    `Suggestions were still being applied after ${MAX_PASSES} passes; the result is incomplete.`,
  );
  process.exit(1);
}
