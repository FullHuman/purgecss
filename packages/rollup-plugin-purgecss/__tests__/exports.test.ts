import * as path from "path";
import { testPackageExports } from "../../../scripts/test-exports";

testPackageExports({
  packageName: "rollup-plugin-purgecss",
  packageDir: path.resolve(__dirname, ".."),
  dependencies: ["@rollup/pluginutils", "postcss", "purgecss", "rollup"],
  importCode: `
    import type { Plugin } from "rollup";
    import purgecss, { type OutputFunction, type UserDefinedOptions } from "rollup-plugin-purgecss";
    const output: OutputFunction = () => undefined;
    const options: UserDefinedOptions = { content: [], output };
    export const plugin: Plugin = purgecss(options);
  `,
  requireCode: `
    import purgecss = require("rollup-plugin-purgecss");
    const output: purgecss.OutputFunction = () => undefined;
    const options: purgecss.UserDefinedOptions = { content: [], output };
    purgecss(options);
  `,
  runtimeCheck: `mod({ content: [] }).name === "purgecss"`,
});
