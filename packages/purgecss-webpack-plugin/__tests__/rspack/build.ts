import * as fs from "fs";
import Module, { createRequire } from "module";
import * as path from "path";
import { rspack, type Configuration, type Stats } from "@rspack/core";
import { PurgeCSSPlugin } from "../../src";

const require = createRequire(__filename);
const fixture = require("../css-modules/webpack.config.js");

export interface Build {
  name: string;
  /**
   * "extract" for CssExtractRspackPlugin, "native" for `css/auto` with
   * readable class names and code, "native-defaults" for `css/auto` with the
   * default options of Rspack (minimized, named exports, hashed class names)
   */
  css: "extract" | "native" | "native-defaults";
  mode: "production" | "development";
  devtool: "source-map" | false;
  /** the TypeScript source of the plugin, its built bundle or no plugin */
  plugin: boolean | "lib";
  /**
   * a content hash in the name of the CSS asset and the `rejected` option of
   * the plugin: the names of the assets and the `purgedStats` of the plugin
   * are written to `purged-stats.json`
   */
  rejected?: boolean;
}

/**
 * Makes `require("webpack")` fail, as in a project with Rspack only: the built
 * plugin must only use what Rspack provides. The test mocks `webpack` for the
 * source of the plugin, which Vitest loads.
 */
function hideWebpack(): void {
  const loader = Module as unknown as {
    _resolveFilename(request: string, ...args: unknown[]): string;
  };
  const resolveFilename = loader._resolveFilename;
  loader._resolveFilename = function (request, ...args) {
    if (request === "webpack" || request.startsWith("webpack/")) {
      throw Object.assign(new Error(`Cannot find module '${request}'`), {
        code: "MODULE_NOT_FOUND",
      });
    }
    return resolveFilename.call(this, request, ...args);
  };
}

function getPlugin({ css, plugin, rejected }: Build) {
  if (!plugin) return undefined;
  const Plugin: typeof PurgeCSSPlugin =
    plugin === "lib"
      ? require("../../lib/purgecss-webpack-plugin.js").PurgeCSSPlugin
      : PurgeCSSPlugin;
  const paths =
    css === "native-defaults"
      ? fixture.namespaceContentPaths
      : fixture.contentPaths;
  return new Plugin({ paths, rejected });
}

function getConfig(
  { name, css, mode, devtool, rejected }: Build,
  plugin: PurgeCSSPlugin | undefined,
): Configuration {
  const config: Configuration = {
    mode,
    devtool,
    context: fixture.context,
    // the default options of Rspack generate named exports only
    entry: css === "native-defaults" ? fixture.namespaceEntry : fixture.entry,
    output: {
      path: path.resolve(__dirname, "..", "js", `rspack-${name}`),
      clean: true,
      ...(rejected && { cssFilename: "[name].[contenthash].css" }),
    },
    // keep the CSS readable, PurgeCSS runs before the minimizers anyway
    optimization: { minimize: false },
    // the types of the plugin are the ones of webpack
    plugins: plugin ? [plugin as never] : [],
  };
  if (css === "native-defaults") {
    delete config.optimization;
    config.module = { rules: [{ test: /\.css$/, type: "css/auto" }] };
  } else if (css === "extract") {
    config.module = {
      rules: fixture.cssRules(rspack.CssExtractRspackPlugin.loader, {
        type: "javascript/auto",
      }),
    };
    config.plugins?.unshift(new rspack.CssExtractRspackPlugin());
  } else {
    config.module = {
      rules: [{ test: /\.css$/, type: "css/auto" }],
      parser: { "css/auto": { namedExports: false } },
      generator: { "css/auto": { localIdentName: "[local]__[hash]" } },
    };
  }
  return config;
}

function run(config: Configuration): Promise<Stats> {
  return new Promise((resolve, reject) => {
    rspack(config, (err, stats) => {
      if (err) reject(err);
      else if (!stats || stats.hasErrors()) reject(new Error(String(stats)));
      else resolve(stats);
    });
  });
}

/** Builds the CSS modules fixture with Rspack, in `js/rspack-<name>` */
export async function buildWithRspack(builds: Build[]): Promise<void> {
  hideWebpack();
  for (const build of builds) {
    const plugin = getPlugin(build);
    const stats = await run(getConfig(build, plugin));
    if (build.rejected) {
      await fs.promises.writeFile(
        path.resolve(
          __dirname,
          "..",
          "js",
          `rspack-${build.name}`,
          "purged-stats.json",
        ),
        JSON.stringify({
          assets: Object.keys(stats.compilation.assets),
          purgedStats: plugin?.purgedStats,
        }),
      );
    }
  }
}
