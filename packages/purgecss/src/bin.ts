import { Command } from "commander";
import * as fs from "fs";
import * as path from "path";
import packageJson from "./../package.json";
import {
  defaultOptions,
  PurgeCSS,
  setOptions,
  standardizeSafelist,
} from "./index";
import { Options } from "./types";

async function read(stream: NodeJS.ReadStream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

type CommandOptions = {
  config?: string;
  css?: string[];
  content?: string[];
  output?: string;
  fontFace?: boolean;
  keyframes?: boolean;
  variables?: boolean;
  rejected?: boolean;
  rejectedCss?: boolean;
  safelist?: string[];
  blocklist?: string[];
  skippedContentGlobs: string[];
  preservePaths?: boolean;
};

export function parseCommandOptions(program: Command): Command {
  program
    .description(packageJson.description)
    .version(packageJson.version)
    .usage("--css <css...> --content <content...> [options]");

  program
    .option("--content <files...>", "glob of content files")
    .option("--css <files...>", "glob of css files")
    .option("-c, --config <path>", "path to the configuration file")
    .option(
      "-o, --output <path>",
      "file path directory to write purged css files to",
    )
    .option("-f, --font-face", "option to remove unused font-faces")
    .option("-K, --keyframes", "option to remove unused keyframes")
    .option("-v, --variables", "option to remove unused variables")
    .option("-r, --rejected", "option to output rejected selectors")
    .option("-R, --rejected-css", "option to output rejected css")
    .option(
      "-s, --safelist <list...>",
      "list of classes that should not be removed",
    )
    .option(
      "-b, --blocklist <list...>",
      "list of selectors that should be removed",
    )
    .option(
      "-k, --skippedContentGlobs <list...>",
      "list of glob patterns for folders/files that should not be scanned",
    )
    .option("-p, --preserve-paths", "preserve folder hierarchy in the output");

  return program;
}

export async function getOptions(
  program: Command,
): Promise<Options & { preservePaths?: boolean }> {
  const {
    config,
    css,
    content,
    output,
    fontFace,
    keyframes,
    variables,
    rejected,
    rejectedCss,
    safelist,
    blocklist,
    skippedContentGlobs,
    preservePaths,
  } = program.opts<CommandOptions>();
  // config file is not specified or the content and css are not,
  // PurgeCSS will not run
  if (!config && !(content && css)) {
    program.help();
  }

  // if the config file is present, use it
  // other options specified will override
  // copy the default options, PurgeCSS uses them for every purge
  let options: Options = { ...defaultOptions };
  if (config) {
    options = await setOptions(config);
  }
  if (content) {
    if (content.length === 1 && content[0] === "-") {
      options.content = [
        {
          raw: await read(process.stdin),
          extension: "",
        },
      ];
    } else {
      options.content = content;
    }
  }
  if (css) {
    if (css.length === 1 && css[0] === "-") {
      options.css = [
        {
          raw: await read(process.stdin),
        },
      ];
    } else {
      options.css = css;
    }
  }
  if (fontFace) options.fontFace = fontFace;
  if (keyframes) options.keyframes = keyframes;
  if (rejected) options.rejected = rejected;
  if (rejectedCss) options.rejectedCss = rejectedCss;
  if (variables) options.variables = variables;
  if (safelist) options.safelist = standardizeSafelist(safelist);
  if (blocklist) options.blocklist = blocklist;
  if (skippedContentGlobs) options.skippedContentGlobs = skippedContentGlobs;
  if (output) options.output = output;
  return { ...options, preservePaths };
}

/**
 * Returns the path of a css file relative to the output folder, with its
 * folder hierarchy. The root of an absolute path and the leading `..`
 * segments are removed, so that the file is always written inside the output
 * folder, and never over the css file it was read from
 *
 * @param file - path of the css file
 */
function getPathInOutputFolder(file: string): string {
  const normalizedPath = path.normalize(file);
  const segments = normalizedPath
    .slice(path.parse(normalizedPath).root.length)
    .split(path.sep);
  // a normalized path only has `..` segments at its start
  while (segments[0] === "..") segments.shift();
  return segments.join(path.sep);
}

export async function run(program: Command) {
  const options = await getOptions(program);
  const { preservePaths, ...purgeOptions } = options;
  const purged = await new PurgeCSS().purge(purgeOptions);

  // output results in specified directory
  if (options.output) {
    if (purged.length === 1 && options.output.endsWith(".css")) {
      // Ensure the directory exists
      await fs.promises.mkdir(path.dirname(options.output), {
        recursive: true,
      });
      await fs.promises.writeFile(options.output, purged[0].css);
      return;
    }

    // the css read from stdin, or a raw css without a name, has no file name
    // to use in the output folder. Check every result before writing any file
    if (purged.some((purgedResult) => !purgedResult.file)) {
      // an output path ending with .css only receives a single result, and
      // the css read from stdin is always the only one
      const reason =
        purged.length === 1
          ? "the CSS read from stdin, or a raw CSS without a name, has no file name. Use an --output path ending with .css, or give the raw CSS a name."
          : "a raw CSS without a name has no file name. Give every raw CSS a name.";
      throw new Error(
        `Cannot write the purged CSS to the folder "${options.output}": ${reason}`,
      );
    }

    for (const purgedResult of purged) {
      let outputPath: string;
      if (preservePaths && purgedResult?.file) {
        // Preserve the folder hierarchy
        outputPath = path.join(
          options.output,
          getPathInOutputFolder(purgedResult.file),
        );
      } else {
        // Default behavior: flatten to just the filename
        const fileName = purgedResult?.file?.split("/").pop();
        outputPath = `${options.output}/${fileName}`;
      }
      // Ensure the directory exists
      await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });
      await fs.promises.writeFile(outputPath, purgedResult.css);
    }
  } else {
    console.log(JSON.stringify(purged));
  }
}

export async function main() {
  try {
    const program = parseCommandOptions(new Command());
    program.parse(process.argv);
    await run(program);
  } catch (error: unknown) {
    // a config file or an extractor can throw any value, e.g. `throw "error"`
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
