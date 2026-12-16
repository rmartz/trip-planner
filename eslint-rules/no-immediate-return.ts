import type { SourceCode } from "@typescript-eslint/utils/ts-eslint";
import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

/**
 * "No spurious variables": a variable assigned only to be returned on the next
 * line is noise — return the expression directly. Leaves an annotated variable
 * alone (`const x: Foo = …` can be there for its type check), and only
 * auto-fixes when no comment would be lost. An expression containing an
 * object literal anywhere (`{ … }`, `[{ … }]`, `{ … } as const`) is reported but
 * not fixed: returned directly the literal becomes subject to excess-property
 * checks against the return type, which the variable avoided.
 */
function containsObjectLiteral(
  node: TSESTree.Node,
  visitorKeys: SourceCode["visitorKeys"],
): boolean {
  if (node.type === AST_NODE_TYPES.ObjectExpression) return true;
  return (visitorKeys[node.type] ?? []).some((key) => {
    const child: unknown = node[key as keyof typeof node];
    const children = Array.isArray(child) ? child : [child];
    return children.some(
      (item: unknown) =>
        isNode(item) && containsObjectLiteral(item, visitorKeys),
    );
  });
}

function isNode(value: unknown): value is TSESTree.Node {
  return typeof value === "object" && value !== null && "type" in value;
}

export const noImmediateReturn = createRule({
  name: "no-immediate-return",
  meta: {
    type: "suggestion",
    fixable: "code",
    docs: {
      description:
        "Disallow assigning a variable only to return it on the next line.",
    },
    messages: {
      immediate:
        "`{{name}}` is only returned on the next line. Return the expression directly.",
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;

    function check(statements: TSESTree.Statement[]): void {
      statements.forEach((statement, index) => {
        const next = statements[index + 1];
        if (
          statement.type !== AST_NODE_TYPES.VariableDeclaration ||
          (statement.kind !== "const" && statement.kind !== "let") ||
          statement.declarations.length !== 1 ||
          next?.type !== AST_NODE_TYPES.ReturnStatement
        )
          return;
        const [declarator] = statement.declarations;
        if (
          declarator?.id.type !== AST_NODE_TYPES.Identifier ||
          declarator.id.typeAnnotation !== undefined ||
          declarator.init === null ||
          next.argument?.type !== AST_NODE_TYPES.Identifier ||
          next.argument.name !== declarator.id.name
        )
          return;
        const [variable] = sourceCode.getDeclaredVariables(declarator);
        const reads = variable?.references.filter((ref) => ref.isRead()) ?? [];
        if (reads.length !== 1) return;
        const { init } = declarator;
        const lostComments = sourceCode
          .getCommentsInside(statement)
          .concat(sourceCode.getCommentsInside(next))
          .concat(sourceCode.getCommentsBefore(next))
          .filter(
            (comment) =>
              comment.range[0] < init.range[0] ||
              comment.range[1] > init.range[1],
          );
        context.report({
          node: declarator.id,
          messageId: "immediate",
          data: { name: declarator.id.name },
          fix:
            lostComments.length > 0 ||
            containsObjectLiteral(init, sourceCode.visitorKeys)
              ? undefined
              : (fixer) =>
                  fixer.replaceTextRange(
                    [statement.range[0], next.range[1]],
                    `return ${sourceCode.getText(init)};`,
                  ),
        });
      });
    }

    return {
      BlockStatement(node) {
        check(node.body);
      },
      SwitchCase(node) {
        check(node.consequent);
      },
    };
  },
});
