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
    newlineKind: "lf",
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
 * Makes the declarations of a package match its CommonJS build, the file Node
 * loads for both `require()` and `import`. With `exports: "auto"`, Rollup
 * writes a lone default export as `module.exports = <name>`, declared with
 * `export = <name>` and not with `export default <name>`: TypeScript would
 * otherwise expect the export under `.default` with `"module": "nodenext"`.
 *
 * The exported types move to a namespace merged with the export, so that
 * `import plugin, { type Options }` still works. Without exported types, the
 * empty namespace is what allows `import * as plugin`.
 *
 * Declarations with other exports, e.g. of values, which Rollup writes as
 * `exports.<name> =`, are returned unchanged.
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

    // another exported value: not a `module.exports = <name>` build
    return dtsText;
  }

  if (!defaultExportName) {
    return dtsText;
  }

  let output = dtsText;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    output = output.slice(0, edit.start) + edit.text + output.slice(edit.end);
  }

  const typeExports =
    exportedTypes.length > 0
      ? `\n    export type { ${exportedTypes.join(", ")} };\n`
      : "";
  return `${output.trimEnd()}

declare namespace ${defaultExportName} {${typeExports}}

export = ${defaultExportName};
`;
}

export async function extractAPI(packageFolder: string): Promise<void> {
  const extractorAPIConfig = ExtractorConfig.prepare({
    ...extractorAPIBaseConfig,
    packageJsonFullPath: path.resolve(packageFolder, "package.json"),
    configObject: {
      ...extractorAPIBaseConfig.configObject,
      projectFolder: packageFolder,
    },
  });
  await Extractor.invoke(extractorAPIConfig);

  const dtsPath = extractorAPIConfig.publicTrimmedFilePath;
  const dtsText = await asyncFs.readFile(dtsPath, "utf8");
  await asyncFs.writeFile(dtsPath, toCommonJsDeclaration(dtsText));
}
