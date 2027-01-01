import { build, createLogger, type BuildOptions, type Rolldown } from "vite";
import purgecss from "../../src";

type PluginOptions = NonNullable<Parameters<typeof purgecss>[0]>;

/** where the plugin is in the config of Vite */
type Placement =
  | "plugins"
  | "rolldownOptions"
  // a copy of the plugin in `build.rolldownOptions.plugins`
  | "rolldownOptionsCopy"
  // in `plugins`, with `enforce: "post"`
  | "post";

interface ViteResult {
  css?: string[];
  cssMaps?: string[];
  assets?: string[];
  chunks?: string[];
  warnings: string[];
  styles?: string[];
  error?: string;
}

/**
 * Builds a small Vite app with rollup-plugin-purgecss
 *
 * @param root - root of the app
 * @param options - options of the plugin. With `captureOutput`, the styles
 * given to the `output` function are returned
 * @param placement - where the plugin is in the config of Vite
 * @param viteBuild - merged into the `build` options of Vite
 * @param base - public base path of Vite
 * @returns the emitted CSS files, the code of the chunks, the warnings of the
 * build, the styles and, if the build failed, its error message
 */
export async function buildWithVite(
  root: string,
  options: PluginOptions & { captureOutput?: boolean },
  placement: Placement = "plugins",
  viteBuild: BuildOptions = {},
  base?: string,
): Promise<ViteResult> {
  const { captureOutput, ...pluginOptions } = options;
  let styles: string[] | undefined;
  if (captureOutput) {
    pluginOptions.output = (_css: string, purgedStyles: string[]) => {
      styles = purgedStyles;
    };
  }
  const warnings: string[] = [];
  const logger = createLogger("warn", { allowClearScreen: false });
  logger.warn = (message) => warnings.push(message);
  logger.warnOnce = (message) => warnings.push(message);
  logger.info = () => {};
  // the error is returned below, not printed
  logger.error = () => {};

  const plugin = purgecss(pluginOptions);
  const plugins = {
    plugins: [plugin],
    rolldownOptions: [],
    rolldownOptionsCopy: [],
    post: [{ ...plugin, enforce: "post" as const }],
  }[placement];
  const rolldownPlugins = {
    plugins: undefined,
    rolldownOptions: [plugin],
    rolldownOptionsCopy: [{ ...plugin }],
    post: undefined,
  }[placement];
  let result;
  try {
    result = await build({
      root,
      base,
      configFile: false,
      logLevel: "warn",
      customLogger: logger,
      plugins,
      build: {
        write: false,
        minify: false,
        rolldownOptions: rolldownPlugins
          ? { plugins: rolldownPlugins }
          : undefined,
        ...viteBuild,
      },
    });
  } catch (error) {
    return { error: String(error instanceof Error && error.message), warnings };
  }
  const outputs = (
    Array.isArray(result) ? result : [result as Rolldown.RolldownOutput]
  ).flatMap((r) => r.output);
  const assets = outputs.filter((o) => o.type === "asset");
  return {
    css: assets
      .filter((o) => o.fileName.endsWith(".css"))
      .map((o) => String(o.source)),
    cssMaps: assets
      .filter((o) => o.fileName.endsWith(".css.map"))
      .map((o) => String(o.source)),
    assets: assets.map((o) => o.fileName),
    chunks: outputs.filter((o) => o.type === "chunk").map((o) => o.code),
    warnings,
    styles,
  };
}
