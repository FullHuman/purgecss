import * as path from "path";
import { testPackageExports } from "../../../scripts/test-exports";

testPackageExports({
  packageName: "@fullhuman/postcss-purgecss",
  packageDir: path.resolve(__dirname, ".."),
  dependencies: ["fast-glob", "postcss", "purgecss"],
  importCode: `
    import postcss from "postcss";
    import purgecss, { type DependenciesOptions, type UserDefinedOptions } from "@fullhuman/postcss-purgecss";
    const dependencies: DependenciesOptions = { root: "." };
    const options: UserDefinedOptions = { content: [], dependencies };
    postcss([purgecss(options)]);
  `,
  requireCode: `
    import purgecss = require("@fullhuman/postcss-purgecss");
    const dependencies: purgecss.DependenciesOptions = { root: "." };
    const options: purgecss.UserDefinedOptions = { content: [], dependencies };
    purgecss(options);
  `,
  runtimeCheck: `mod.postcss === true && mod({ content: [] }).postcssPlugin === "postcss-purgecss"`,
});
