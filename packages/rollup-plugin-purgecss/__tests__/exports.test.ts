import * as path from "path";
import { definePluginExportTests } from "../../../scripts/test-exports";

const packageDir = path.resolve(__dirname, "..");

definePluginExportTests({
  packageName: "rollup-plugin-purgecss",
  packageDir,
  peerDeps: [
    {
      name: "rollup",
      target: path.join(packageDir, "node_modules/rollup"),
    },
    {
      name: "postcss",
      target: path.resolve(
        packageDir,
        "../postcss-purgecss/node_modules/postcss",
      ),
    },
    {
      name: "purgecss",
      target: path.resolve(packageDir, "../purgecss"),
    },
    {
      name: "@rollup/pluginutils",
      target: path.join(packageDir, "node_modules/@rollup/pluginutils"),
    },
  ],
  esmCode: [
    'import purgecss, { type OutputFunction, type UserDefinedOptions } from "rollup-plugin-purgecss";',
    "const output: OutputFunction = () => undefined;",
    "const options: UserDefinedOptions = { content: [], output };",
    "purgecss(options);",
  ].join("\n"),
  cjsRequireCode: [
    'import purgecss = require("rollup-plugin-purgecss");',
    "const output: purgecss.OutputFunction = () => undefined;",
    "const options: purgecss.UserDefinedOptions = { content: [], output };",
    "purgecss(options);",
  ].join("\n"),
  runtimeCheckExpr:
    '(mod) => typeof mod === "function" && mod({ content: [] }).name === "purgecss"',
});
