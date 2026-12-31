import * as path from "path";
import { testPackageExports } from "../../../scripts/test-exports";

testPackageExports({
  packageName: "gulp-purgecss",
  packageDir: path.resolve(__dirname, ".."),
  importCode: `
    import purgecss, { type UserDefinedOptions } from "gulp-purgecss";
    const options: UserDefinedOptions = { content: [] };
    purgecss(options).on("data", () => undefined);
  `,
  requireCode: `
    import purgecss = require("gulp-purgecss");
    const options: purgecss.UserDefinedOptions = { content: [] };
    purgecss(options).on("data", () => undefined);
  `,
  runtimeCheck: `typeof mod({ content: [] }).pipe === "function"`,
});
