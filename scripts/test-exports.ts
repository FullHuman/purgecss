import { execFileSync } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

export interface PluginExportCase {
  packageName: string;
  packageDir: string;
  peerDeps: Array<{ name: string; target: string }>;
  esmCode: string;
  cjsRequireCode: string;
  runtimeCheckExpr: string;
}

const repoRoot = path.resolve(__dirname, "..");
const tscBin = path.join(repoRoot, "node_modules/.bin/tsc");

const consumerModes = [
  {
    name: "esm nodenext",
    pkgType: "module",
    compilerOptions: {
      module: "nodenext",
      moduleResolution: "nodenext",
      skipLibCheck: false,
    },
    useRequireSyntax: false,
  },
  {
    name: "cjs nodenext import",
    pkgType: "commonjs",
    compilerOptions: {
      module: "nodenext",
      moduleResolution: "nodenext",
      skipLibCheck: false,
    },
    useRequireSyntax: false,
  },
  {
    name: "cjs nodenext require",
    pkgType: "commonjs",
    compilerOptions: {
      module: "nodenext",
      moduleResolution: "nodenext",
      skipLibCheck: false,
    },
    useRequireSyntax: true,
  },
  {
    name: "bundler",
    pkgType: "module",
    compilerOptions: {
      module: "esnext",
      moduleResolution: "bundler",
    },
    useRequireSyntax: false,
  },
  {
    name: "commonjs esModuleInterop",
    pkgType: "commonjs",
    compilerOptions: {
      module: "commonjs",
      moduleResolution: "node",
      esModuleInterop: true,
      ignoreDeprecations: "6.0",
    },
    useRequireSyntax: false,
  },
  {
    name: "commonjs require",
    pkgType: "commonjs",
    compilerOptions: {
      module: "commonjs",
      moduleResolution: "node",
      esModuleInterop: false,
      ignoreDeprecations: "6.0",
    },
    useRequireSyntax: true,
  },
];

function linkPackage(
  nodeModulesDir: string,
  name: string,
  target: string,
): void {
  const dest = path.join(nodeModulesDir, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.symlinkSync(target, dest);
}

function copyPublishedPackage(
  nodeModulesDir: string,
  name: string,
  packageDir: string,
): void {
  const dest = path.join(nodeModulesDir, name);
  fs.mkdirSync(dest, { recursive: true });
  fs.copyFileSync(
    path.join(packageDir, "package.json"),
    path.join(dest, "package.json"),
  );
  fs.cpSync(path.join(packageDir, "lib"), path.join(dest, "lib"), {
    recursive: true,
  });
}

export function definePluginExportTests(spec: PluginExportCase): void {
  describe(`${spec.packageName} package exports and types`, () => {
    let tempDir: string;

    beforeAll(() => {
      tempDir = fs.realpathSync(
        fs.mkdtempSync(path.join(os.tmpdir(), "purgecss-exports-")),
      );
      const nodeModules = path.join(tempDir, "node_modules");
      copyPublishedPackage(nodeModules, spec.packageName, spec.packageDir);
      for (const dep of spec.peerDeps) {
        linkPackage(nodeModules, dep.name, dep.target);
      }
    });

    afterAll(() => {
      fs.rmSync(tempDir, { recursive: true, force: true });
    });

    it.each(consumerModes)(
      "type-checks under $name",
      ({ name, pkgType, compilerOptions, useRequireSyntax }) => {
        const caseDir = path.join(tempDir, name.replace(/[^a-z0-9]+/gi, "-"));
        fs.mkdirSync(caseDir, { recursive: true });
        fs.writeFileSync(
          path.join(caseDir, "package.json"),
          JSON.stringify({ name: "consumer", private: true, type: pkgType }),
        );
        fs.writeFileSync(
          path.join(caseDir, "tsconfig.json"),
          JSON.stringify({
            compilerOptions: {
              noEmit: true,
              strict: true,
              lib: ["esnext", "dom"],
              ...compilerOptions,
            },
          }),
        );
        fs.writeFileSync(
          path.join(caseDir, "index.ts"),
          useRequireSyntax ? spec.cjsRequireCode : spec.esmCode,
        );

        execFileSync(tscBin, ["-p", path.join(caseDir, "tsconfig.json")], {
          encoding: "utf8",
        });
      },
    );

    it("loads callable plugin via both CJS require and ESM import", () => {
      const cjsOut = execFileSync(
        process.execPath,
        [
          "-e",
          `const mod = require(${JSON.stringify(spec.packageName)}); const check = ${spec.runtimeCheckExpr}; console.log(JSON.stringify(check(mod)));`,
        ],
        { cwd: tempDir, encoding: "utf8" },
      ).trim();
      expect(JSON.parse(cjsOut)).toBe(true);

      const esmOut = execFileSync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `import mod from ${JSON.stringify(spec.packageName)}; const check = ${spec.runtimeCheckExpr}; console.log(JSON.stringify(check(mod)));`,
        ],
        { cwd: tempDir, encoding: "utf8" },
      ).trim();
      expect(JSON.parse(esmOut)).toBe(true);
    });
  });
}
