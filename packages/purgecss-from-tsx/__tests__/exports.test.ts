import * as path from "path";
import { testPackageExports } from "../../../scripts/test-exports";

testPackageExports({
  packageName: "@fullhuman/purgecss-from-tsx",
  packageDir: path.resolve(__dirname, ".."),
  dependencies: ["@fullhuman/purgecss-from-jsx", "acorn", "typescript"],
  importCode: `
    import purgeFromTsx from "@fullhuman/purgecss-from-tsx";
    export const selectors: string[] = purgeFromTsx()("<a />");
  `,
  requireCode: `
    import purgeFromTsx = require("@fullhuman/purgecss-from-tsx");
    const selectors: string[] = purgeFromTsx()("<a />");
    selectors.length;
  `,
  runtimeCheck: `mod()("<a />").includes("a")`,
});
