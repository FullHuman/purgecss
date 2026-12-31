import PluginError from "plugin-error";
import { PurgeCSS, ResultPurge } from "purgecss";
import * as internal from "stream";
import { objectTransform, transform } from "through2";
import VinylFile from "vinyl";
import applySourceMap from "vinyl-sourcemaps-apply";
import { UserDefinedOptions } from "./types";

export { UserDefinedOptions };

const PLUGIN_NAME = "gulp-purgecss";

// generate a separate source map describing only this step, without any
// annotation in the css, so that it can be chained with gulp-sourcemaps
function getSourceMapOptions(file: VinylFile): UserDefinedOptions["sourceMap"] {
  return file.sourceMap
    ? { inline: false, annotation: false, prev: false }
    : false;
}

function applyPurgedSourceMap(file: VinylFile, sourceMap?: string): void {
  if (!file.sourceMap || !sourceMap) return;
  const map = JSON.parse(sourceMap);
  // the css is purged as a raw string, so the source map has no file name
  map.file = file.relative;
  map.sources = map.sources.map(() => file.relative);
  applySourceMap(file, map);
}

function readStream(stream: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve, reject) => {
    let css = "";
    stream
      .on("data", (buffer: string | Buffer) => {
        css += buffer.toString();
      })
      .on("end", () => resolve(css))
      .on("error", reject);
  });
}

function toPluginError(e: unknown): unknown {
  return e instanceof Error ? new PluginError(PLUGIN_NAME, e.message) : e;
}

// with the rejected option, the file lists the removed selectors as empty
// rules instead of the purged css: an empty file when none is removed
function getContents(
  purge: ResultPurge,
  rejected: boolean | undefined,
): string {
  return rejected && purge.rejected
    ? purge.rejected.map((selector) => `${selector} {}`).join("\n")
    : purge.css;
}

/**
 *
 * @param options - options
 * @returns
 *
 * @public
 */
function gulpPurgeCSS(options: UserDefinedOptions): internal.Transform {
  // through2 v5 dispatches on the function kind: an async transform receives
  // no callback, pushes its resolved value and turns a rejection into a
  // stream error
  return objectTransform(async function (file: VinylFile) {
    // empty
    if (file.isNull()) return file;
    // buffer
    if (file.isBuffer()) {
      try {
        // the content globs are resolved by PurgeCSS, which skips the
        // `skippedContentGlobs` and warns when no file matches
        const optionsGulp = {
          ...options,
          css: [
            {
              raw: file.contents.toString(),
            },
          ],
          stdin: true,
          sourceMap: getSourceMapOptions(file),
        };
        const purgedCSSResults = await new PurgeCSS().purge(optionsGulp);
        const purge = purgedCSSResults[0];
        const result = getContents(purge, optionsGulp.rejected);
        file.contents = Buffer.from(result, "utf-8");

        // apply source map to the chain
        applyPurgedSourceMap(file, purge.sourceMap);
        return file;
      } catch (e: unknown) {
        throw toPluginError(e);
      }
    }
    // stream
    if (file.isStream()) {
      try {
        const css = await readStream(file.contents);
        const optionsGulp = {
          ...options,
          css: [
            {
              raw: css,
            },
          ],
          sourceMap: getSourceMapOptions(file),
        };

        const purgedCSSResults = await new PurgeCSS().purge(optionsGulp);
        const purge = purgedCSSResults[0];
        const result = getContents(purge, optionsGulp.rejected);

        // the contents were read to the end: piping them into the new stream
        // would not end it with every kind of stream, e.g. not with the
        // streamx streams of gulp 5 (`buffer: false`)
        const streamResult = transform();
        streamResult.end(Buffer.from(result, "utf-8"));
        file.contents = streamResult;
        // apply source map to the chain
        applyPurgedSourceMap(file, purge.sourceMap);
        return file;
      } catch (e: unknown) {
        throw toPluginError(e);
      }
    }
  });
}

export default gulpPurgeCSS;
