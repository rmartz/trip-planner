"use client";

import { AppHeader } from "./AppHeader";
import { AppShellHomeHeader } from "./AppShellHomeHeader";

interface AppShellHomeProps {
  variant: "home";
  title: string;
  subtitle?: string;
}

interface AppShellDrilledProps {
  variant: "drilled";
  title: React.ReactNode;
  subtitle?: string;
  backHref: string;
  backLabel: string;
  rightSlot?: React.ReactNode;
}

type AppShellHeaderProps = AppShellHomeProps | AppShellDrilledProps;

export interface AppShellProps {
  children: React.ReactNode;
  header: AppShellHeaderProps;
}

export function AppShell({ children, header }: AppShellProps) {
  return (
    <div className="flex min-h-full flex-col">
      {header.variant === "home" ? (
        <AppShellHomeHeader title={header.title} subtitle={header.subtitle} />
      ) : (
        <AppHeader {...header} />
      )}
      <div className="flex-1">{children}</div>
    </div>
  );
}
