import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

/**
 * Copy text that this rule rejects. Today: a call to action that is "Save" or
 * starts with "Save " ("Save changes"). Widen it here (for example to the word
 * "save" anywhere) and every copy file is checked against the new pattern.
 */
const SAVE_WORDING = /^\s*Save\b/;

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
      description: 'Disallow "Save" as a call to action in copy files.',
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
        const [first] = node.quasis;
        if (first !== undefined && SAVE_WORDING.test(first.value.cooked ?? ""))
          context.report({ node, messageId: "save" });
      },
    };
  },
});
