import * as path from "path";
import { definePluginExportTests } from "../../../scripts/test-exports";

const packageDir = path.resolve(__dirname, "..");

definePluginExportTests({
  packageName: "@fullhuman/postcss-purgecss",
  packageDir,
  peerDeps: [
    {
      name: "postcss",
      target: path.join(packageDir, "node_modules/postcss"),
    },
    {
      name: "purgecss",
      target: path.resolve(packageDir, "../purgecss"),
    },
    {
      name: "fast-glob",
      target: path.join(packageDir, "node_modules/fast-glob"),
    },
  ],
  esmCode: [
    'import postcss from "postcss";',
    'import purgecss, { type DependenciesOptions, type UserDefinedOptions } from "@fullhuman/postcss-purgecss";',
    'const dependencies: DependenciesOptions = { root: "." };',
    "const options: UserDefinedOptions = { content: [], dependencies };",
    "postcss([purgecss(options)]);",
  ].join("\n"),
  cjsRequireCode: [
    'import purgecss = require("@fullhuman/postcss-purgecss");',
    'const dependencies: purgecss.DependenciesOptions = { root: "." };',
    "const options: purgecss.UserDefinedOptions = { content: [], dependencies };",
    "purgecss(options);",
  ].join("\n"),
  runtimeCheckExpr:
    '(mod) => typeof mod === "function" && mod.postcss === true && mod({ content: [] }).postcssPlugin === "postcss-purgecss"',
});
