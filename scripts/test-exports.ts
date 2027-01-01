/// <reference types="node" />
import { execFileSync, spawnSync } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

export interface PackageExportCase {
  packageName: string;
  packageDir: string;
  /** packages imported by the build and the types, or by the code below */
  dependencies: string[];
  /** code of a consumer using `import ... from` */
  importCode: string;
  /** code of a consumer using `import ... = require()` */
  requireCode: string;
  /** expression checking the export, `mod`, at runtime */
  runtimeCheck: string;
  /**
   * true for a package without a default export: Node's `import` then loads it
   * with `import * as mod`, which only has the exports that Node finds in the
   * CommonJS build
   */
  namedExportsOnly?: boolean;
}

const nodeModules = path.resolve(__dirname, "../node_modules");

/** finds a dependency of the package or, as npm hoists them, of purgecss */
function findDependency(packageDir: string, name: string): string {
  const candidates = [packageDir, path.join(packageDir, "../purgecss")].map(
    (dir) => path.join(dir, "node_modules", name),
  );
  const found = candidates.find((dir) => fs.existsSync(dir));
  if (!found) throw new Error(`${name} is not installed`);
  return fs.realpathSync(found);
}

const nodenext = {
  module: "nodenext",
  moduleResolution: "nodenext",
  // also checks the declarations of the package
  skipLibCheck: false,
};

const commonjs = {
  module: "commonjs",
  moduleResolution: "node",
  ignoreDeprecations: "6.0",
};

const consumers = [
  {
    name: "nodenext, ES module",
    type: "module",
    compilerOptions: nodenext,
    code: "importCode",
  },
  {
    name: "nodenext, CommonJS",
    type: "commonjs",
    compilerOptions: nodenext,
    code: "importCode",
  },
  {
    name: "nodenext, CommonJS with import = require()",
    type: "commonjs",
    compilerOptions: nodenext,
    code: "requireCode",
  },
  {
    name: "bundler",
    type: "module",
    compilerOptions: { module: "esnext", moduleResolution: "bundler" },
    code: "importCode",
  },
  {
    name: "commonjs with esModuleInterop",
    type: "commonjs",
    compilerOptions: { ...commonjs, esModuleInterop: true },
    code: "importCode",
  },
  {
    name: "commonjs without esModuleInterop",
    type: "commonjs",
    compilerOptions: { ...commonjs, esModuleInterop: false },
    code: "requireCode",
  },
] as const;

/**
 * Tests that the built package, in `lib`, can be imported in the module modes
 * of TypeScript and in Node, and that its types match what Node loads
 */
export function testPackageExports(spec: PackageExportCase): void {
  describe(`${spec.packageName} exports`, () => {
    let consumerDir: string;

    beforeAll(() => {
      consumerDir = fs.mkdtempSync(path.join(os.tmpdir(), "purgecss-exports-"));
      const installDir = path.join(consumerDir, "node_modules");
      // copied, as a link would resolve its imports from the repository
      for (const file of ["package.json", "lib"]) {
        fs.cpSync(
          path.join(spec.packageDir, file),
          path.join(installDir, spec.packageName, file),
          { recursive: true },
        );
      }
      for (const name of spec.dependencies) {
        const link = path.join(installDir, name);
        fs.mkdirSync(path.dirname(link), { recursive: true });
        fs.symlinkSync(findDependency(spec.packageDir, name), link, "junction");
      }
    });

    afterAll(() => {
      fs.rmSync(consumerDir, { recursive: true, force: true });
    });

    it.each(consumers)(
      "has types for $name",
      ({ name, type, compilerOptions, code }) => {
        const dir = path.join(consumerDir, name.replace(/\W+/g, "-"));
        fs.mkdirSync(dir);
        fs.writeFileSync(
          path.join(dir, "package.json"),
          JSON.stringify({ type }),
        );
        fs.writeFileSync(path.join(dir, "index.ts"), spec[code]);
        fs.writeFileSync(
          path.join(dir, "tsconfig.json"),
          JSON.stringify({
            compilerOptions: {
              noEmit: true,
              strict: true,
              typeRoots: [path.join(nodeModules, "@types")],
              types: ["node"],
              ...compilerOptions,
            },
          }),
        );

        const { stdout, status } = spawnSync(
          process.execPath,
          [path.join(nodeModules, "typescript/bin/tsc"), "-p", dir],
          { encoding: "utf8" },
        );
        expect({ stdout, status }).toEqual({ stdout: "", status: 0 });
      },
    );

    it.each([
      ["require()", "commonjs", `const mod = require("${spec.packageName}");`],
      [
        "import",
        "module",
        spec.namedExportsOnly
          ? `import * as mod from "${spec.packageName}";`
          : `import mod from "${spec.packageName}";`,
      ],
    ])("is loaded by Node with %s", (_, inputType, load) => {
      const output = execFileSync(
        process.execPath,
        [
          `--input-type=${inputType}`,
          "--eval",
          // a string, as Node colors booleans with FORCE_COLOR, which pnpm sets
          `${load} console.log(String(${spec.runtimeCheck}));`,
        ],
        { cwd: consumerDir, encoding: "utf8" },
      );
      expect(output.trim()).toBe("true");
    });
  });
}
