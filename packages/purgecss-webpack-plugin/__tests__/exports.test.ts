import * as path from "path";
import { testPackageExports } from "../../../scripts/test-exports";

testPackageExports({
  packageName: "purgecss-webpack-plugin",
  packageDir: path.resolve(__dirname, ".."),
  dependencies: ["@rspack/core", "postcss", "purgecss", "webpack"],
  importCode: `
    import type { Configuration as RspackConfiguration } from "@rspack/core";
    import type { Configuration } from "webpack";
    import { PurgeCSSPlugin, type UserDefinedOptions } from "purgecss-webpack-plugin";
    const options: UserDefinedOptions = { paths: [] };
    export const config: Configuration = { plugins: [new PurgeCSSPlugin(options)] };
    export const rspackConfig: RspackConfiguration = { plugins: [new PurgeCSSPlugin(options)] };
  `,
  requireCode: `
    import purgecss = require("purgecss-webpack-plugin");
    const options: purgecss.UserDefinedOptions = { paths: [] };
    new purgecss.PurgeCSSPlugin(options).apply;
  `,
  runtimeCheck: `typeof new mod.PurgeCSSPlugin({ paths: [] }).apply === "function"`,
  namedExportsOnly: true,
});
