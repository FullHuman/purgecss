import { execFileSync } from "child_process";
import * as path from "path";
import { pathToFileURL } from "url";
import { PurgeCSS } from "../src/";
import { findInCSS, notFindInCSS, ROOT_TEST_EXAMPLES } from "./utils";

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

  it("finds a css file whose path has characters used by globs", async () => {
    const file = `${ROOT_TEST_EXAMPLES}paths/(app)/style.css`;
    const resultsPurge = await new PurgeCSS().purge({
      content: [{ raw: '<div class="used"></div>', extension: "html" }],
      css: [file],
    });

    expect(resultsPurge.map((result) => result.file)).toEqual([file]);
    findInCSS(expect, [".used"], resultsPurge[0].css);
    notFindInCSS(expect, [".unused"], resultsPurge[0].css);
  });

  // the path has backslashes on Windows
  it("finds a css file given as a path of the operating system", async () => {
    const file = path.resolve(ROOT_TEST_EXAMPLES, "paths/(app)/style.css");
    const resultsPurge = await new PurgeCSS().purge({
      content: [{ raw: '<div class="used"></div>', extension: "html" }],
      css: [file],
    });

    expect(resultsPurge.map((result) => result.file)).toEqual([
      file.split(path.sep).join("/"),
    ]);
    findInCSS(expect, [".used"], resultsPurge[0].css);
    notFindInCSS(expect, [".unused"], resultsPurge[0].css);
  });

  // Uses the built ES module: when Node imports fast-glob, a CommonJS module,
  // from an ES module, `sync` is only a property of its default export. Vitest
  // also makes it a named export, which hides it.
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
