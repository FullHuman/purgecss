import * as path from "path";
import { rolldown } from "rolldown";
import purgecss from "../../src";

type PluginOptions = NonNullable<Parameters<typeof purgecss>[0]>;

/**
 * Bundles a fixture with Rolldown and rollup-plugin-purgecss
 *
 * @param input - entry of the bundle, relative to `__tests__`
 * @param options - options of the plugin. With `captureOutput`, the styles
 * given to the `output` function are returned
 * @returns the code of the chunks, the logs of the build and the styles
 */
export async function buildWithRolldown(
  input: string,
  options: PluginOptions & { captureOutput?: boolean },
): Promise<{ chunks: string[]; logs: string[]; styles?: string[] }> {
  const { captureOutput, ...pluginOptions } = options;
  let styles: string[] | undefined;
  if (captureOutput) {
    pluginOptions.output = (_css: string, purgedStyles: string[]) => {
      styles = purgedStyles;
    };
  }
  const logs: string[] = [];
  const bundle = await rolldown({
    input: path.resolve(__dirname, "..", input),
    plugins: [purgecss(pluginOptions)],
    onLog(level, log) {
      logs.push(`${level}: ${log.message}`);
    },
  });
  const { output } = await bundle.generate({ format: "es" });
  await bundle.close();
  return {
    chunks: output.filter((o) => o.type === "chunk").map((o) => o.code),
    logs,
    styles,
  };
}
