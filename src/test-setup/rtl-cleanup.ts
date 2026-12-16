import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest runs without globals, so Testing Library cannot register its own
// unmount hook. Unmount every render after each test here, for every spec in
// the projects that render (see vitest.config.mts), so leftover DOM never
// leaks into the next test.
afterEach(cleanup);
