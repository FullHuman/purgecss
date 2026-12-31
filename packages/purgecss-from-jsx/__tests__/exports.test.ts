import * as path from "path";
import { testPackageExports } from "../../../scripts/test-exports";

testPackageExports({
  packageName: "@fullhuman/purgecss-from-jsx",
  packageDir: path.resolve(__dirname, ".."),
  importCode: `
    import purgeFromJsx from "@fullhuman/purgecss-from-jsx";
    export const selectors: string[] = purgeFromJsx()("<a />");
  `,
  requireCode: `
    import purgeFromJsx = require("@fullhuman/purgecss-from-jsx");
    const selectors: string[] = purgeFromJsx()("<a />");
    selectors.length;
  `,
  runtimeCheck: `mod()("<a />").includes("a")`,
});
