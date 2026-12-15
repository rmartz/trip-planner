import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { isDebugUserMenuInBuild } from "@/lib/debug-auth/gate";
import { getSentryBuildOptions } from "@/lib/sentry/build-config";

const nextConfig: NextConfig = {
  // `next dev` would otherwise write version-specific managed blocks into the
  // tracked AGENTS.md on every run, dirtying every worktree. AGENTS.md carries
  // a hand-written pointer to the bundled docs instead (see "Framework").
  // agentUpgrade: false also turns off Next's security-advisory upgrade
  // reminders in next dev/build and DevTools' Vulnerability Insight;
  // Dependabot covers Next.js security bumps.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Always inlined (see isDebugUserMenuInBuild), so production builds drop the
  // test-user menu as dead code.
  env: { DEBUG_USER_MENU: String(isDebugUserMenuInBuild()) },
  reactCompiler: true,
  // The trip Availability page is hidden for the MVP; member arrival and
  // departure dates replace it. Its code and data stay for the date poll in
  // the Group Decisions epic, so this redirect is temporary (not 308).
  // See docs/systems/trip-availability.md.
  redirects: () =>
    Promise.resolve([
      {
        source: "/trips/:tripId/availability",
        destination: "/trips/:tripId",
        permanent: false,
      },
    ]),
};

export default withSentryConfig(nextConfig, getSentryBuildOptions());
