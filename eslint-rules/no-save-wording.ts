import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

/**
 * Copy text that this rule rejects. Today: text that is "Save" or starts with
 * the word "Save" ("Save changes"). Template literals are tested as their whole
 * text, with each `${…}` as a NUL placeholder, so widening this one pattern
 * (for example to /\bsave\b/i, the word anywhere) widens the whole rule.
 */
const SAVE_WORDING = /^\s*save\b/i;

function isKey(node: TSESTree.Literal): boolean {
  return (
    node.parent.type === AST_NODE_TYPES.Property &&
    node.parent.key === node &&
    !node.parent.computed
  );
}

/**
 * "Save" sounds like storing a word-processor file and says nothing about what
 * the button does. A call to action names its action instead: "Add expense",
 * "Update dates", "Invite".
 */
export const noSaveWording = createRule({
  name: "no-save-wording",
  meta: {
    type: "suggestion",
    docs: {
      description: 'Disallow copy text that starts with "Save".',
    },
    messages: {
      save: 'Name the action the button performs (e.g. "Add expense", "Update dates", "Invite"), not "Save".',
    },
    schema: [],
  },
  create(context) {
    return {
      Literal(node) {
        if (
          typeof node.value === "string" &&
          !isKey(node) &&
          SAVE_WORDING.test(node.value)
        )
          context.report({ node, messageId: "save" });
      },
      TemplateLiteral(node) {
        const text = node.quasis
          .map((quasi) => quasi.value.cooked ?? "")
          .join("\u0000");
        if (SAVE_WORDING.test(text))
          context.report({ node, messageId: "save" });
      },
    };
  },
});
