import * as path from "path";
import { testPackageExports } from "../../../scripts/test-exports";

testPackageExports({
  packageName: "purgecss-from-pug",
  packageDir: path.resolve(__dirname, ".."),
  dependencies: ["acorn", "acorn-walk", "pug-lexer", "purgecss"],
  importCode: `
    import type { ExtractorResultDetailed } from "purgecss";
    import { purgeCSSFromPug } from "purgecss-from-pug";
    export const result: ExtractorResultDetailed = purgeCSSFromPug("a.btn");
  `,
  requireCode: `
    import purgecssFromPug = require("purgecss-from-pug");
    const result = purgecssFromPug.purgeCSSFromPug("a.btn");
    result.classes;
  `,
  runtimeCheck: `mod.purgeCSSFromPug("a.btn").classes.includes("btn")`,
  namedExportsOnly: true,
});
