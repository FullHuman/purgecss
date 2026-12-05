import { execFileSync } from "child_process";
import * as path from "path";
import { pathToFileURL } from "url";
import { PurgeCSS } from "../src/";
import { ROOT_TEST_EXAMPLES } from "./utils";

describe("Glob", () => {
  it("glob expressions in content/css work", async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}comments/**/*.{js,html,json,svg}`],
      css: [`${ROOT_TEST_EXAMPLES}comments/**/*.css`],
    });

    expect(resultsPurge[0].file).toBe(
      `${ROOT_TEST_EXAMPLES}comments/ignore_comment.css`,
    );
    expect(resultsPurge[0].css.includes("/* purgecss ignore */")).toBe(false);
    expect(resultsPurge[0].css.includes("/* purgecss ignore current */")).toBe(
      false,
    );

    expect(resultsPurge[1].file).toBe(
      `${ROOT_TEST_EXAMPLES}comments/ignore_comment_range.css`,
    );
    expect(resultsPurge[1].css.includes("h4")).toBe(false);
  });

  // Uses the built ES module: Node, and the bundlers that read the `module`
  // field, import fast-glob, a CommonJS module, from it as an ES module, where
  // `sync` is only a property of the default export. ts-jest compiles the
  // imports to `require()`, which hides it.
  it("glob expressions in content/css work with the ES module build", () => {
    const esmBuild = pathToFileURL(
      path.join(__dirname, "../lib/purgecss.esm.js"),
    ).href;
    const output = execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "--eval",
        `import { PurgeCSS } from ${JSON.stringify(esmBuild)};
        const resultsPurge = await new PurgeCSS().purge({
          content: ["${ROOT_TEST_EXAMPLES}comments/**/*.{js,html,json,svg}"],
          css: ["${ROOT_TEST_EXAMPLES}comments/**/*.css"],
        });
        console.log(JSON.stringify(resultsPurge.map(({ file }) => file)));`,
      ],
      { cwd: path.join(__dirname, ".."), encoding: "utf8", stdio: "pipe" },
    );

    expect(JSON.parse(output)).toEqual([
      `${ROOT_TEST_EXAMPLES}comments/ignore_comment.css`,
      `${ROOT_TEST_EXAMPLES}comments/ignore_comment_range.css`,
    ]);
  });
});
