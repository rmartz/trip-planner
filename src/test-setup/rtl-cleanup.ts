import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest runs without globals, so Testing Library cannot register its own
// unmount hook. Unmount every render after each test here, for every spec in
// the projects that render (see vitest.config.mts), so leftover DOM never
// leaks into the next test.
//
// Vitest runs after-hooks in stack order, so this hook (registered first) runs
// after a spec's own `afterEach`. Specs that restore mocks or real timers in
// their `afterEach` and still call `cleanup()` there unmount before that
// restore today; when those per-spec calls are removed, check each one for
// unmount effects that depend on the mocks or fake timers.
afterEach(cleanup);
