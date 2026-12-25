import { rollup, RollupOptions } from "rollup";
import {
  Extractor,
  ExtractorConfig,
  ExtractorLogLevel,
  IExtractorConfigPrepareOptions,
} from "@microsoft/api-extractor";
import typescript from "@rollup/plugin-typescript";
import { promises as asyncFs } from "fs";
import * as path from "path";
import * as ts from "typescript";

const rollupBaseConfig: RollupOptions = {
  input: "./src/index.ts",
  plugins: [
    typescript({
      tsconfig: "./tsconfig.json",
      sourceMap: false,
      compilerOptions: {
        declaration: true,
        declarationDir: "./lib/.temp",
        outDir: "./lib",
      },
    }),
  ],
};

export function createRollupConfig(
  packageName: string,
  external: RollupOptions["external"],
): RollupOptions {
  return {
    ...rollupBaseConfig,
    external,
    output: [
      {
        file: `./lib/${packageName}.esm.js`,
        format: "esm",
      },
      {
        exports: "auto",
        file: `./lib/${packageName}.js`,
        format: "cjs",
      },
    ],
  };
}

export async function buildRollup(rollupOptions: RollupOptions): Promise<void> {
  const bundle = await rollup(rollupOptions);
  if (rollupOptions.output) {
    if (Array.isArray(rollupOptions.output)) {
      for (const output of rollupOptions.output) {
        await bundle.write(output);
      }
    } else {
      await bundle.write(rollupOptions.output);
    }
  }
}

const extractorAPIBaseConfig: IExtractorConfigPrepareOptions = {
  configObjectFullPath: undefined,
  packageJsonFullPath: undefined,
  configObject: {
    projectFolder: "",
    compiler: {
      tsconfigFilePath: "tsconfig.json",
    },
    mainEntryPointFilePath:
      "<projectFolder>/lib/.temp/packages/<unscopedPackageName>/src/index.d.ts",
    apiReport: {
      enabled: false,
      reportFileName: "<unscopedPackageName>.api.md",
    },
    docModel: {
      enabled: true,
      apiJsonFilePath:
        "<projectFolder>/../../docs/.vuepress/.temp/api-reference/<unscopedPackageName>.api.json",
    },
    dtsRollup: {
      enabled: true,
      untrimmedFilePath: "",
      publicTrimmedFilePath: "<projectFolder>/lib/<unscopedPackageName>.d.ts",
    },
    tsdocMetadata: {
      enabled: false,
    },
    messages: {
      compilerMessageReporting: {
        default: {
          logLevel: ExtractorLogLevel.Warning,
        },
      },
      extractorMessageReporting: {
        default: {
          logLevel: ExtractorLogLevel.Warning,
        },
        "ae-internal-missing-underscore": {
          logLevel: ExtractorLogLevel.None,
        },
      },
      tsdocMessageReporting: {
        default: {
          logLevel: ExtractorLogLevel.Warning,
        },
      },
    },
  },
};

/**
 * Rewrites an API Extractor `.d.ts` with a single `export default <ident>` to a
 * CommonJS `.d.cts` matching Rollup's `exports: "auto"` (`module.exports =`),
 * moving exported types into `declare namespace <ident>` so both `import =`
 * and `import default, { type ... }` work under `nodenext` and `commonjs`.
 */
export function toCommonJsDeclaration(dtsText: string): string {
  const sourceFile = ts.createSourceFile(
    "index.d.ts",
    dtsText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const exportedTypes: string[] = [];
  const edits: Array<{ start: number; end: number; text: string }> = [];
  let defaultExportName: string | undefined;

  for (const statement of sourceFile.statements) {
    if (ts.isExportAssignment(statement)) {
      if (
        statement.isExportEquals ||
        !ts.isIdentifier(statement.expression) ||
        defaultExportName !== undefined
      ) {
        return dtsText;
      }
      defaultExportName = statement.expression.text;
      edits.push({
        start: statement.getStart(sourceFile),
        end: statement.end,
        text: "",
      });
      continue;
    }

    if (ts.isExportDeclaration(statement)) {
      if (
        statement.moduleSpecifier ||
        !statement.exportClause ||
        !ts.isNamedExports(statement.exportClause)
      ) {
        return dtsText;
      }
      if (statement.exportClause.elements.length > 0) {
        if (!statement.isTypeOnly) {
          return dtsText;
        }
        for (const element of statement.exportClause.elements) {
          exportedTypes.push(
            element.propertyName
              ? `${element.propertyName.text} as ${element.name.text}`
              : element.name.text,
          );
        }
      }
      edits.push({
        start: statement.getStart(sourceFile),
        end: statement.end,
        text: "",
      });
      continue;
    }

    const modifiers = ts.canHaveModifiers(statement)
      ? ts.getModifiers(statement)
      : undefined;
    const exportModifier = modifiers?.find(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    );
    if (!exportModifier) {
      continue;
    }

    if (
      ts.isTypeAliasDeclaration(statement) ||
      ts.isInterfaceDeclaration(statement)
    ) {
      exportedTypes.push(statement.name.text);
      const start = exportModifier.getStart(sourceFile);
      const trailingSpace = dtsText[exportModifier.end] === " " ? 1 : 0;
      edits.push({
        start,
        end: exportModifier.end + trailingSpace,
        text: "",
      });
      continue;
    }

    // Any other exported value declaration prevents `exports: "auto"` from
    // emitting `module.exports = <default>`.
    return dtsText;
  }

  if (!defaultExportName) {
    return dtsText;
  }

  let output = dtsText;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    output = output.slice(0, edit.start) + edit.text + output.slice(edit.end);
  }

  output = output.trimEnd();
  if (exportedTypes.length > 0) {
    output += `\n\ndeclare namespace ${defaultExportName} {\n    export type { ${exportedTypes.join(", ")} };\n}`;
  }
  return `${output}\n\nexport = ${defaultExportName};\n`;
}

export async function extractAPI(packageFolder: string): Promise<void> {
  const packageJsonPath = path.resolve(packageFolder, "package.json");
  const extractorAPIConfig = ExtractorConfig.prepare({
    ...extractorAPIBaseConfig,
    packageJsonFullPath: packageJsonPath,
    configObject: {
      ...extractorAPIBaseConfig.configObject,
      projectFolder: packageFolder,
    },
  });
  await Extractor.invoke(extractorAPIConfig);

  const packageJson = JSON.parse(
    await asyncFs.readFile(packageJsonPath, "utf8"),
  ) as { name: string };
  const unscopedName = packageJson.name.replace(/^@[^/]+\//, "");
  const dtsPath = path.resolve(packageFolder, "lib", `${unscopedName}.d.ts`);
  const dtsText = await asyncFs.readFile(dtsPath, "utf8");
  await asyncFs.writeFile(
    path.resolve(packageFolder, "lib", `${unscopedName}.d.mts`),
    dtsText,
  );
  await asyncFs.writeFile(
    path.resolve(packageFolder, "lib", `${unscopedName}.d.cts`),
    toCommonJsDeclaration(dtsText),
  );
}
