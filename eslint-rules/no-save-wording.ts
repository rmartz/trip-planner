import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

/**
 * Copy text that this rule rejects. Today: text that is "Save" or starts with
 * the word "Save" ("Save changes"). Template literals are tested as their whole
 * text, with each `${…}` as a NUL placeholder, so widening this one pattern
 * (for example to /\bsave\b/i, the word anywhere) widens the whole rule.
 * Status text that happens to start with the word ("Save failed") is rejected
 * too; "Saving…", "Saved" and "Couldn't save…" are not.
 */
const SAVE_WORDING = /^\s*save\b/i;

/** A string that names something (a key, a type, a module) rather than copy. */
function isNotCopy(node: TSESTree.Literal): boolean {
  const { parent } = node;
  switch (parent.type) {
    case AST_NODE_TYPES.Property:
    case AST_NODE_TYPES.TSPropertySignature:
      return parent.key === node && !parent.computed;
    case AST_NODE_TYPES.ImportDeclaration:
    case AST_NODE_TYPES.ExportAllDeclaration:
    case AST_NODE_TYPES.ExportNamedDeclaration:
    case AST_NODE_TYPES.TSLiteralType:
      return true;
    default:
      return false;
  }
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
          !isNotCopy(node) &&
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
