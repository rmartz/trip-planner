import { STAGING_PROJECT_ID } from "@/lib/debug-auth/gate";
import { type SeedDoc, tripPath } from "./sample-trip";
import { SEED_USER_LIST } from "./seed-users";

/**
 * The documents the staging seed owns, each with everything beneath it: the
 * sample trip and the test users. A reset deletes these and nothing else.
 */
export const STAGING_OWNED_ROOTS: readonly string[] = [
  tripPath,
  ...SEED_USER_LIST.map((user) => `users/${user.uid}`),
];

/** Throws unless the project is exactly the staging project. */
export function assertStagingProject(projectId: string | undefined): void {
  if (projectId !== STAGING_PROJECT_ID) {
    throw new Error(
      `Refusing to seed: FIREBASE_PROJECT_ID is ${projectId ?? "not set"}, and this command only runs against ${STAGING_PROJECT_ID}.`,
    );
  }
}

/** Throws if a seed document falls outside the owned fixtures. */
export function assertOwnedDocs(docs: readonly SeedDoc[]): void {
  const strays = docs
    .map(({ path }) => path)
    .filter(
      (path) =>
        !STAGING_OWNED_ROOTS.some(
          (root) => path === root || path.startsWith(`${root}/`),
        ),
    );
  if (strays.length > 0) {
    throw new Error(
      `Refusing to seed documents outside the owned fixtures: ${strays.join(", ")}`,
    );
  }
}
