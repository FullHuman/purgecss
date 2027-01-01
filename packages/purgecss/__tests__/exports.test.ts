import * as path from "path";
import { testPackageExports } from "../../../scripts/test-exports";

testPackageExports({
  packageName: "purgecss",
  packageDir: path.resolve(__dirname, ".."),
  dependencies: ["fast-glob", "postcss", "postcss-selector-parser"],
  importCode: `
    import { PurgeCSS, type ResultPurge, type UserDefinedOptions } from "purgecss";
    const options: UserDefinedOptions = { content: [], css: [] };
    export const results: Promise<ResultPurge[]> = new PurgeCSS().purge(options);
  `,
  requireCode: `
    import purgecss = require("purgecss");
    const options: purgecss.UserDefinedOptions = { content: [], css: [] };
    const results: Promise<purgecss.ResultPurge[]> = new purgecss.PurgeCSS().purge(options);
    results.then(() => undefined);
  `,
  runtimeCheck: `typeof new mod.PurgeCSS().purge === "function" && mod.standardizeSafelist(["btn"]).standard[0] === "btn"`,
  namedExportsOnly: true,
});
