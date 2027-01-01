import es from "event-stream";
import { once } from "events";
import internal, { PassThrough } from "stream";
import File from "vinyl";
import gulpPurgecss from "../src/";

/** returns the contents of the next file, and rejects if the stream fails */
async function purgeContents(
  stream: internal.Transform,
  file: File,
): Promise<string> {
  const data = once(stream, "data");
  stream.write(file);
  const [purgedFile] = await data;
  return new Promise((resolve) => {
    purgedFile.contents.pipe(
      es.wait((_err: unknown, css: Buffer) => resolve(css.toString())),
    );
  });
}

describe("gulp-purgecss with stream", () => {
  let myGulpPurgecss: internal.Transform;
  let fileTest: File.StreamFile;
  let fakeStream: internal.PassThrough;

  beforeEach(() => {
    fakeStream = new PassThrough();
    fakeStream.write(Buffer.from(".unused, .used,"));
    fakeStream.write(Buffer.from(" a { color:"));
    fakeStream.write(Buffer.from(" blue; }"));
    fakeStream.end();
    fileTest = new File({
      contents: fakeStream,
    });
    myGulpPurgecss = gulpPurgecss({
      content: ["./__tests__/test.html"],
    });
  });

  it("returns a stream", async () => {
    const data = once(myGulpPurgecss, "data");
    myGulpPurgecss.write(fileTest);
    const [file] = await data;
    expect(file.isStream()).toBe(true);
  });

  it("returns a purged css stream", async () => {
    const css = await purgeContents(myGulpPurgecss, fileTest);
    expect(css.includes("used")).toBe(true);
    expect(css.includes("unused")).toBe(false);
    expect(css.includes("a")).toBe(true);
  });
});

/**
 * Contents of a file read by gulp 5 with `buffer: false`: vinyl-fs 4 reads it
 * with a streamx stream, which does not end the destination when it is piped
 * after it has ended
 */
class StreamxLikePassThrough extends PassThrough {
  pipe<T extends NodeJS.WritableStream>(destination: T): T {
    if (this.readableEnded) return destination;
    return super.pipe(destination);
  }
}

describe("gulp-purgecss with a stream that has ended", () => {
  it("ends the purged css stream", async () => {
    const contents = new StreamxLikePassThrough();
    contents.end(
      Buffer.from(".unused { color: red; }\n.used { color: blue; }\n"),
    );
    const myGulpPurgecss = gulpPurgecss({
      content: ["./__tests__/test.html"],
    });

    await expect(
      purgeContents(myGulpPurgecss, new File({ contents })),
    ).resolves.toBe(".used { color: blue; }\n");
  });
});

describe("gulp-purgecss with stream and the rejected option", () => {
  function purgeRejected(css: string): Promise<string> {
    const contents = new PassThrough();
    contents.end(Buffer.from(css));
    const myGulpPurgecss = gulpPurgecss({
      content: ["./__tests__/test.html"],
      rejected: true,
    });
    return purgeContents(myGulpPurgecss, new File({ contents }));
  }

  it("returns the rejected selectors instead of the purified css", async () => {
    await expect(
      purgeRejected(
        ".unused { color: blue; } .used { color: red; } .also-unused { color: green; }",
      ),
    ).resolves.toBe(".unused {}\n.also-unused {}");
  });

  it("returns an empty stream when no selector is rejected", async () => {
    await expect(purgeRejected(".used { color: red; }")).resolves.toBe("");
  });
});
