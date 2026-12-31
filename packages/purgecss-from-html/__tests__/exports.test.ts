import * as path from "path";
import { testPackageExports } from "../../../scripts/test-exports";

testPackageExports({
  packageName: "purgecss-from-html",
  packageDir: path.resolve(__dirname, ".."),
  dependencies: ["parse5"],
  importCode: `
    import purgecssFromHtml, { type ExtractorResultDetailed } from "purgecss-from-html";
    export const result: ExtractorResultDetailed = purgecssFromHtml("<a></a>");
  `,
  requireCode: `
    import purgecssFromHtml = require("purgecss-from-html");
    const result: purgecssFromHtml.ExtractorResultDetailed = purgecssFromHtml("<a></a>");
    result.tags;
  `,
  runtimeCheck: `mod("<a></a>").tags.includes("a")`,
});
