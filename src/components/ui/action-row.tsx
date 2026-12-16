import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface ActionRowProps {
  /** The row's primary action. It always renders last (#750). */
  primary: ReactNode;
  /** Secondary actions such as Cancel, rendered before the primary one. */
  children?: ReactNode;
  className?: string;
}

/**
 * A component's row of action buttons, aligned to the end of the line
 * (right in left-to-right locales; `justify-end` follows the writing
 * direction) with the primary action last.
 */
export function ActionRow({ children, className, primary }: ActionRowProps) {
  return (
    <div
      data-slot="action-row"
      className={cn("flex flex-wrap items-center justify-end gap-2", className)}
    >
      {children}
      {primary}
    </div>
  );
}
