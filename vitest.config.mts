import path from "node:path";
import { defineConfig } from "vitest/config";

// Shared by the packages: the `vitest.config.mts` of each one exports it, and
// the tests run with the package as root and working directory
export default defineConfig({
  resolve: {
    alias: {
      "purgecss-from-html": path.join(
        import.meta.dirname,
        "packages/purgecss-from-html/src",
      ),
    },
  },
  test: {
    // `describe`, `it`, `expect` and `vi` without imports
    globals: true,
    include: ["__tests__/**/*test.ts"],
    // the tests of the exports run `tsc`, which takes seconds on a busy machine
    testTimeout: 30_000,
    coverage: {
      include: ["src/**/*.ts"],
      // `projectRoot` writes the lcov `SF:` paths relative to the repository
      // root (packages/<name>/src/...) instead of relative to each package
      // (src/...), so that Coveralls attributes the coverage to the files of
      // each package
      reporter: [
        "html",
        ["lcov", { projectRoot: import.meta.dirname }],
        "text",
      ],
    },
  },
});
