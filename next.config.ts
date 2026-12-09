import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { getSentryBuildOptions } from "@/lib/sentry/build-config";

const nextConfig: NextConfig = {
  // `next dev` would otherwise write version-specific managed blocks into the
  // tracked AGENTS.md on every run, dirtying every worktree. AGENTS.md carries
  // a hand-written pointer to the bundled docs instead (see "Framework").
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  reactCompiler: true,
};

export default withSentryConfig(nextConfig, getSentryBuildOptions());
