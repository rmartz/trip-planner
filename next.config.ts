import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { getSentryBuildOptions } from "@/lib/sentry/build-config";

const nextConfig: NextConfig = {
  // `next dev` would otherwise write version-specific managed blocks into the
  // tracked AGENTS.md on every run, dirtying every worktree. AGENTS.md carries
  // a hand-written pointer to the bundled docs instead (see "Framework").
  // agentUpgrade: false also turns off Next's security-advisory upgrade
  // reminders in next dev/build and DevTools' Vulnerability Insight;
  // Dependabot covers Next.js security bumps.
  agentRules: false,
  // The idle dev badge covers app controls in its corner. It still appears for
  // compile errors, runtime errors and Insights.
  devIndicators: false,
  experimental: {
    agentUpgrade: false,
  },
  reactCompiler: true,
};

export default withSentryConfig(nextConfig, getSentryBuildOptions());
