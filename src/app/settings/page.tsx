"use client";

import { UnavailableRangeManager } from "@/features/unavailability";
import { AppShell } from "@/features/nav";
import { SETTINGS_PAGE_COPY } from "./settings.copy";

export default function SettingsPage() {
  return (
    <AppShell header={{ variant: "home", title: SETTINGS_PAGE_COPY.title }}>
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        <UnavailableRangeManager />
      </main>
    </AppShell>
  );
}
