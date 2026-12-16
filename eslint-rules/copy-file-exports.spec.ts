import { copyFileExports } from "./copy-file-exports.ts";
import { ruleTester } from "./rule-tester.ts";

ruleTester.run("copy-file-exports", copyFileExports, {
  valid: [
    "export const TRIP_CARD_COPY = { title: 'Row' } as const;",
    "export const A_COPY = { a: 'a' } as const; export const B_COPY = { b: 'b' } as const;",
    "const shared = 'x'; export const A_COPY = { a: shared } as const;",
    "export const A_COPY = { a: 'a' } as const; export type AKey = keyof typeof A_COPY;",
    "type Kind = 'a' | 'b'; export const KIND_COPY = { a: 'A', b: 'B' } as const satisfies Record<Kind, string>;",
  ],
  invalid: [
    {
      code: "export const TripCardCopy = { title: 'Row' } as const;",
      errors: [{ messageId: "shape" }],
    },
    {
      code: "export const TRIP_CARD_COPY = { title: 'Row' };",
      errors: [{ messageId: "shape" }],
    },
    {
      code: "export function label() { return 'Row'; }",
      errors: [{ messageId: "shape" }],
    },
    {
      code: "const TRIP_CARD_COPY = { title: 'Row' } as const; export default TRIP_CARD_COPY;",
      errors: [{ messageId: "shape" }],
    },
  ],
});
