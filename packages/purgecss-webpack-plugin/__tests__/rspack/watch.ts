import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { rspack } from "@rspack/core";
import { PurgeCSSPlugin } from "../../src";

/**
 * Builds the content fixture with Rspack in watch mode, and changes the content
 * file once built
 *
 * @returns the purged CSS of both builds
 */
export async function watchWithRspack(): Promise<string[]> {
  const contentDirectory = await fs.promises.mkdtemp(
    path.join(os.tmpdir(), "purgecss-webpack-plugin-rspack-watch-"),
  );
  const contentFile = path.join(contentDirectory, "index.html");
  await fs.promises.writeFile(contentFile, '<div class="kept"></div>\n');
  const outputDirectory = path.resolve(__dirname, "..", "js", "rspack-watch");
  const compiler = rspack({
    mode: "development",
    devtool: false,
    context: path.resolve(__dirname, "..", "content"),
    entry: { a: "./src/a.js" },
    output: { path: outputDirectory, clean: true },
    module: {
      rules: [
        {
          test: /\.css$/,
          use: [rspack.CssExtractRspackPlugin.loader, "css-loader"],
          type: "javascript/auto",
        },
      ],
    },
    plugins: [
      new rspack.CssExtractRspackPlugin(),
      // the types of the plugin are the ones of webpack
      new PurgeCSSPlugin({ paths: [contentFile] }) as never,
    ],
  });

  const builds: string[] = [];
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error(`${builds.length} build(s) in 20 s`)),
      20_000,
    );
    const watching = compiler.watch({ aggregateTimeout: 50 }, (err, stats) => {
      if (err || !stats || stats.hasErrors()) {
        clearTimeout(timeout);
        watching.close(() => reject(err ?? new Error(String(stats))));
        return;
      }
      builds.push(
        fs.readFileSync(path.join(outputDirectory, "a.css"), "utf-8"),
      );
      if (builds.length === 1) {
        // the content file is not part of the module graph
        fs.writeFileSync(contentFile, '<div class="kept removed-a"></div>\n');
      } else {
        clearTimeout(timeout);
        watching.close(() => resolve());
      }
    });
  });
  await fs.promises.rm(contentDirectory, { recursive: true, force: true });
  return builds;
}
