import gulpPurgecss from "../src/";
import File from "vinyl";
import { once } from "events";
import internal from "stream";
import type { MockInstance } from "vitest";

/** returns the next file of the stream, and rejects if the stream fails */
async function purgeFile(
  stream: internal.Transform,
  file: File,
): Promise<File.BufferFile> {
  const data = once(stream, "data");
  stream.write(file);
  const [purgedFile] = await data;
  return purgedFile;
}

describe("gulp-purgecss with buffer", () => {
  let myGulpPurgecss: internal.Transform;
  let fileTest: File.BufferFile;
  beforeEach(() => {
    fileTest = new File({
      contents: Buffer.from(".unused, .used, a { color: blue; }", "utf-8"),
    });

    myGulpPurgecss = gulpPurgecss({
      content: ["./__tests__/test.html"],
    });
  });

  it("returns a buffer", async () => {
    const file = await purgeFile(myGulpPurgecss, fileTest);
    expect(file.isBuffer()).toBe(true);
  });

  it("returns a purified css buffer", async () => {
    const file = await purgeFile(myGulpPurgecss, fileTest);
    const result = file.contents.toString("utf8");
    expect(result.includes("used")).toBe(true);
    expect(result.includes("unused")).toBe(false);
    expect(result.includes("a")).toBe(true);
  });
});

describe("gulp-purgecss with buffer and the rejected option", () => {
  it("returns the rejected selectors instead of the purified css", async () => {
    const fileTest = new File({
      contents: Buffer.from(
        ".unused { color: blue; } .used { color: red; } .also-unused { color: green; }",
        "utf-8",
      ),
    });
    const myGulpPurgecss = gulpPurgecss({
      content: ["./__tests__/test.html"],
      rejected: true,
    });

    const file = await purgeFile(myGulpPurgecss, fileTest);
    const result = file.contents.toString("utf8");
    expect(result).toBe(".unused {}\n.also-unused {}");
  });

  it("returns an empty file when no selector is rejected", async () => {
    const fileTest = new File({
      contents: Buffer.from(".used { color: red; }", "utf-8"),
    });
    const myGulpPurgecss = gulpPurgecss({
      content: ["./__tests__/test.html"],
      rejected: true,
    });

    const file = await purgeFile(myGulpPurgecss, fileTest);
    expect(file.contents.toString("utf8")).toBe("");
  });
});

describe("gulp-purgecss with buffer and the content files", () => {
  let warn: MockInstance;
  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    warn.mockRestore();
  });

  async function purge(
    options: Parameters<typeof gulpPurgecss>[0],
  ): Promise<string> {
    const fileTest = new File({
      contents: Buffer.from(".unused { color: blue; } .used { color: red; }"),
    });
    const file = await purgeFile(gulpPurgecss(options), fileTest);
    return file.contents.toString("utf8");
  }

  it("warns when no content file matches", async () => {
    const css = await purge({ content: ["./__tests__/missing/**/*.html"] });
    expect(css).toBe("");
    expect(warn).toHaveBeenCalledWith(
      "No files found from the passed PurgeCSS option 'content'.",
    );
  });

  it("does not warn when a content file matches", async () => {
    const css = await purge({ content: ["./__tests__/*.html"] });
    expect(css).toBe(".used { color: red; }");
    expect(warn).not.toHaveBeenCalled();
  });

  it("skips the content files matching skippedContentGlobs", async () => {
    const css = await purge({
      content: ["./__tests__/*.html"],
      skippedContentGlobs: ["./__tests__/test.html"],
    });
    expect(css).toBe("");
  });
});

describe("gulp-purgecss with buffer and invalid css", () => {
  it("emits a gulp-purgecss plugin error", async () => {
    const fileTest = new File({
      contents: Buffer.from(".used { color: blue;", "utf-8"),
    });
    const myGulpPurgecss = gulpPurgecss({
      content: ["./__tests__/test.html"],
    });

    await expect(purgeFile(myGulpPurgecss, fileTest)).rejects.toMatchObject({
      plugin: "gulp-purgecss",
      message: expect.stringContaining("Unclosed block"),
    });
  });
});

describe("gulp-purgecss with buffer and source maps", () => {
  const css = ".unused { color: blue; }\n.used { color: red; }\n";

  function createFile(sourceMap: object): File.BufferFile {
    const fileTest = new File({
      cwd: "/project",
      base: "/project/src",
      path: "/project/src/css/style.css",
      contents: Buffer.from(css, "utf-8"),
    }) as File.BufferFile;
    fileTest.sourceMap = sourceMap;
    return fileTest;
  }

  it("applies the source map of the purged css", async () => {
    // source map as initialized by gulp-sourcemaps
    const fileTest = createFile({
      version: 3,
      file: "css/style.css",
      names: [],
      mappings: "",
      sources: ["css/style.css"],
      sourcesContent: [css],
    });
    const myGulpPurgecss = gulpPurgecss({
      content: ["./__tests__/test.html"],
    });

    const file = await purgeFile(myGulpPurgecss, fileTest);
    expect(file.contents.toString("utf8")).toBe(".used { color: red; }\n");
    expect(file.sourceMap.file).toBe("css/style.css");
    expect(file.sourceMap.sources).toEqual(["css/style.css"]);
    // the first line of the purged css comes from the second line
    expect(file.sourceMap.mappings).toMatch(/^AACA/);
  });

  it("chains the source map with the previous one", async () => {
    // previous step mapped the second line of the css to the fifth line of
    // the scss file
    const fileTest = createFile({
      version: 3,
      file: "css/style.css",
      names: [],
      mappings: "AAAA;AAIA",
      sources: ["scss/style.scss"],
    });
    const myGulpPurgecss = gulpPurgecss({
      content: ["./__tests__/test.html"],
    });

    const file = await purgeFile(myGulpPurgecss, fileTest);
    expect(file.sourceMap.sources).toEqual(["scss/style.scss"]);
    // the first line of the purged css comes from the fifth line of the scss
    expect(file.sourceMap.mappings).toMatch(/^AAIA/);
  });
});
