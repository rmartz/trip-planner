import { alphabeticalMembers } from "./alphabetical-members.ts";
import { componentPropsInterface } from "./component-props-interface.ts";
import { copyFileExports } from "./copy-file-exports.ts";
import { noImmediateReturn } from "./no-immediate-return.ts";
import { requireRtlCleanup } from "./require-rtl-cleanup.ts";

/** This repository's own ESLint rules, registered as the `local` plugin. */
export const localPlugin = {
  meta: { name: "local" },
  rules: {
    "alphabetical-members": alphabeticalMembers,
    "component-props-interface": componentPropsInterface,
    "copy-file-exports": copyFileExports,
    "no-immediate-return": noImmediateReturn,
    "require-rtl-cleanup": requireRtlCleanup,
  },
};
