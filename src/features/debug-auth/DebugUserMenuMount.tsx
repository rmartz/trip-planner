"use client";

import dynamic from "next/dynamic";

// next.config.ts inlines DEBUG_USER_MENU, so other builds drop the import() as
// dead code and never emit the menu's chunk.
const DebugUserMenu =
  process.env["DEBUG_USER_MENU"] === "true"
    ? dynamic(
        async () => {
          const { DebugUserMenu } = await import("./DebugUserMenu");
          return DebugUserMenu;
        },
        { ssr: false },
      )
    : undefined;

/** The "Viewing as…" menu in builds that allow test users, else nothing. */
export function DebugUserMenuMount() {
  return DebugUserMenu && <DebugUserMenu />;
}
