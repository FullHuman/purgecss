import { Command } from "commander";
import { promises as asyncFs } from "fs";
import * as path from "path";
import { parseCommandOptions, run } from "../../src/bin";

const CLI_TEST_FOLDER = path.resolve(__dirname, "../test_examples/cli/nested/");

describe("PurgeCSS CLI preserve paths", () => {
  const tempFolder = path.resolve(CLI_TEST_FOLDER, ".temp");

  beforeAll(async () => {
    try {
      await asyncFs.access(tempFolder);
      // Clean up temp folder if it exists
      await asyncFs.rm(tempFolder, { recursive: true });
    } catch {
      // Folder doesn't exist, that's fine
    }
    await asyncFs.mkdir(tempFolder, { recursive: true });
  });

  afterAll(async () => {
    try {
      await asyncFs.rm(tempFolder, { recursive: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  it("should flatten folder hierarchy by default", async () => {
    const program = parseCommandOptions(new Command());
    program.parse([
      "purgecss",
      "",
      "--content",
      `${CLI_TEST_FOLDER}/src/content.html`,
      "--css",
      `${CLI_TEST_FOLDER}/src/root.css`,
      `${CLI_TEST_FOLDER}/src/level1/middle.css`,
      `${CLI_TEST_FOLDER}/src/level1/level2/nested.css`,
      "--output",
      `${tempFolder}/flattened`,
    ]);
    await run(program);

    // All files should be in the same directory (flattened)
    const rootCss = (
      await asyncFs.readFile(`${tempFolder}/flattened/root.css`)
    ).toString();
    const middleCss = (
      await asyncFs.readFile(`${tempFolder}/flattened/middle.css`)
    ).toString();
    const nestedCss = (
      await asyncFs.readFile(`${tempFolder}/flattened/nested.css`)
    ).toString();

    expect(rootCss).toContain(".root-class");
    expect(rootCss).not.toContain(".unused-root");
    expect(middleCss).toContain(".middle-class");
    expect(middleCss).not.toContain(".unused-middle");
    expect(nestedCss).toContain(".nested-class");
    expect(nestedCss).not.toContain(".unused-nested");
  });

  it("should preserve folder hierarchy when --preserve-paths is used", async () => {
    const program = parseCommandOptions(new Command());
    program.parse([
      "purgecss",
      "",
      "--content",
      `${CLI_TEST_FOLDER}/src/content.html`,
      "--css",
      `${CLI_TEST_FOLDER}/src/root.css`,
      `${CLI_TEST_FOLDER}/src/level1/middle.css`,
      `${CLI_TEST_FOLDER}/src/level1/level2/nested.css`,
      "--output",
      `${tempFolder}/preserved`,
      "--preserve-paths",
    ]);
    await run(program);

    // Files should preserve their original path structure
    const rootCss = (
      await asyncFs.readFile(
        `${tempFolder}/preserved/${CLI_TEST_FOLDER}/src/root.css`,
      )
    ).toString();
    const middleCss = (
      await asyncFs.readFile(
        `${tempFolder}/preserved/${CLI_TEST_FOLDER}/src/level1/middle.css`,
      )
    ).toString();
    const nestedCss = (
      await asyncFs.readFile(
        `${tempFolder}/preserved/${CLI_TEST_FOLDER}/src/level1/level2/nested.css`,
      )
    ).toString();

    expect(rootCss).toContain(".root-class");
    expect(rootCss).not.toContain(".unused-root");
    expect(middleCss).toContain(".middle-class");
    expect(middleCss).not.toContain(".unused-middle");
    expect(nestedCss).toContain(".nested-class");
    expect(nestedCss).not.toContain(".unused-nested");
  });

  describe("css files in a parent folder", () => {
    const cwd = process.cwd();
    const parentFolder = path.resolve(tempFolder, "parent");
    const sharedCss = path.resolve(parentFolder, "shared/style.css");

    beforeEach(async () => {
      await asyncFs.rm(parentFolder, { recursive: true, force: true });
      await asyncFs.mkdir(path.resolve(parentFolder, "project"), {
        recursive: true,
      });
      await asyncFs.mkdir(path.dirname(sharedCss), { recursive: true });
      await asyncFs.copyFile(`${CLI_TEST_FOLDER}/src/root.css`, sharedCss);
      process.chdir(path.resolve(parentFolder, "project"));
    });

    afterEach(() => {
      process.chdir(cwd);
    });

    it("should write them inside the output folder", async () => {
      const program = parseCommandOptions(new Command());
      program.parse([
        "purgecss",
        "",
        "--content",
        `${CLI_TEST_FOLDER}/src/content.html`,
        "--css",
        "../shared/style.css",
        "--output",
        "out",
        "--preserve-paths",
      ]);
      await run(program);

      const css = (
        await asyncFs.readFile(
          path.resolve(parentFolder, "project/out/shared/style.css"),
        )
      ).toString();
      expect(css).toContain(".root-class");
      expect(css).not.toContain(".unused-root");
      await expect(
        asyncFs.access(path.resolve(parentFolder, "project/shared")),
      ).rejects.toThrow();
    });

    it("should not overwrite them with an output folder in a parent folder", async () => {
      const program = parseCommandOptions(new Command());
      program.parse([
        "purgecss",
        "",
        "--content",
        `${CLI_TEST_FOLDER}/src/content.html`,
        "--css",
        "../shared/style.css",
        "--output",
        "../out",
        "--preserve-paths",
      ]);
      await run(program);

      const css = (
        await asyncFs.readFile(
          path.resolve(parentFolder, "out/shared/style.css"),
        )
      ).toString();
      expect(css).toContain(".root-class");
      expect(css).not.toContain(".unused-root");
      // the css file it was read from is unchanged
      expect((await asyncFs.readFile(sharedCss)).toString()).toContain(
        ".unused-root",
      );
    });
  });
});
