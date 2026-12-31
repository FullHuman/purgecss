import { PurgeCSS } from "./../src/index";
import { findInCSS, ROOT_TEST_EXAMPLES } from "./utils";

describe("ignore comment", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}comments/ignore_comment.html`],
      css: [`${ROOT_TEST_EXAMPLES}comments/ignore_comment.css`],
    });
    purgedCSS = resultsPurge[0].css;
  });
  it("ignores h1 h2", () => {
    expect(purgedCSS.includes("h1")).toBe(true);
    expect(purgedCSS.includes("h3")).toBe(true);
  });

  it("removes the comment", () => {
    expect(purgedCSS.includes("/* purgecss ignore */")).toBe(false);
    expect(purgedCSS.includes("/* purgecss ignore current */")).toBe(false);
  });
});

describe("ignore comment range", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}comments/ignore_comment_range.html`],
      css: [`${ROOT_TEST_EXAMPLES}comments/ignore_comment_range.css`],
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("ignores h1, h3, h5, h6", () => {
    findInCSS(expect, ["h1", "h3", "h5", "h6"], purgedCSS);
  });

  it("removes h4", () => {
    expect(purgedCSS.includes("h4")).toBe(false);
  });

  it("removes the comments", () => {
    expect(purgedCSS.includes("/* purgecss start ignore */")).toBe(false);
    expect(purgedCSS.includes("/* purgecss end ignore */")).toBe(false);
  });
});

describe("ignore comment with at-rules", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        `${ROOT_TEST_EXAMPLES}comments-at-rules/ignore_comment_at_rules.html`,
      ],
      css: [
        `${ROOT_TEST_EXAMPLES}comments-at-rules/ignore_comment_at_rules.css`,
      ],
      variables: true,
      keyframes: true,
      fontFace: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps the at-rules inside an ignore range", () => {
    expect(purgedCSS).toContain("@property --range-property");
    expect(purgedCSS).toContain("@keyframes range-keyframes");
    expect(purgedCSS).toContain('src: url("range.woff2")');
  });

  it("keeps the at-rules after an ignore comment", () => {
    expect(purgedCSS).toContain("@property --next-property");
    expect(purgedCSS).toContain("@keyframes next-keyframes");
  });

  it("keeps the at-rules used by ignored rules", () => {
    findInCSS(
      expect,
      [
        "@property --range-used",
        "@property --next-used",
        "@property --current-used",
        "@keyframes range-animation",
        "@keyframes current-animation",
        'src: url("range-used.woff2")',
      ],
      purgedCSS,
    );
  });

  it("keeps the variables declared and used by ignored rules", () => {
    expect(purgedCSS).toContain("--range-declared: var(--range-chained)");
    expect(purgedCSS).toContain("--range-chained: 2px");
  });

  it("removes the unused at-rules", () => {
    expect(purgedCSS).not.toContain("--unused-property");
    expect(purgedCSS).not.toContain("unused-keyframes");
    expect(purgedCSS).not.toContain("unused.woff2");
  });

  it("removes the comments", () => {
    expect(purgedCSS).not.toContain("purgecss");
  });
});

describe("ignore comment range starting in a purged media query", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [{ raw: "<div></div>", extension: "html" }],
      css: [
        {
          raw: `@media (max-width: 600px) {
  .unused { color: black; }
  /* purgecss start ignore */
}
.ignored { color: black; }
/* purgecss end ignore */`,
        },
      ],
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("still applies the ignore comment", () => {
    expect(purgedCSS.includes(".ignored")).toBe(true);
    expect(purgedCSS.includes(".unused")).toBe(false);
  });
});

describe("ignore comments in one of several css files", () => {
  let purgedCSS: string[];
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [{ raw: "<div></div>", extension: "html" }],
      css: [
        { raw: ".unused-first { color: black; }" },
        {
          raw: `@media print {
  /* purgecss ignore */
  .ignored-next { color: black; }
  .unused-second { color: black; }
}
@supports (display: grid) {
  .ignored-current { /* purgecss ignore current */ color: black; }
}`,
        },
        { raw: ".unused-third { color: black; }" },
      ],
    });
    purgedCSS = resultsPurge.map((result) => result.css);
  });

  it("applies the comments of the css file that has them", () => {
    expect(purgedCSS[1]).toContain(".ignored-next");
    expect(purgedCSS[1]).toContain(".ignored-current");
    expect(purgedCSS[1]).not.toContain(".unused-second");
    expect(purgedCSS[1]).not.toContain("purgecss");
  });

  it("removes the unused selectors of the other css files", () => {
    expect(purgedCSS[0]).toBe("");
    expect(purgedCSS[2]).toBe("");
  });
});

describe("ignore comments with nested variables", () => {
  const purge = async (css: string): Promise<string> => {
    const [result] = await new PurgeCSS().purge({
      content: [{ raw: '<div class="used"></div>', extension: "html" }],
      css: [{ raw: css }],
      variables: true,
    });
    return result.css;
  };

  it.each([
    ".unused { @media (width > 1px) { --kept: 1; } color: red; }",
    ".unused { @supports (color: red) { @media print { --kept: 1; } } color: red; }",
    ".unused { &:hover { --kept: 1; } color: red; }",
    ".unused { .used { @media print { --kept: 1; } } color: red; }",
    "@media print { .used { --kept: 1; } }",
    '@media print { @property --kept { syntax: "*"; inherits: false; } .used { --kept: 1; } }',
    "@keyframes spin { to { --kept: 1; } }",
  ])("keeps the variables nested in the next rule: %s", async (css) => {
    expect(await purge(`/* purgecss ignore */\n${css}`)).toBe(css);
  });

  it.each([
    ["@media (width > 1px) { --kept: 1; }"],
    ["&:hover { --kept: 1; }"],
    ["@supports (color: red) { @media print { --kept: 1; } }"],
  ])("keeps the variables nested in the current rule: %s", async (nested) => {
    expect(
      await purge(
        `.unused { /* purgecss ignore current */ color: red; ${nested} }`,
      ),
    ).toBe(`.unused { color: red; ${nested} }`);
  });

  it("keeps the variables used by the nested ones", async () => {
    const css =
      ":root { --base: 1; }\n.unused { @media print { --kept: var(--base); } }";
    expect(
      await purge(css.replace(".unused", "/* purgecss ignore */\n.unused")),
    ).toBe(css);
  });

  it("still removes the variables of the rules around the ignored one", async () => {
    expect(
      await purge(
        ".used { @media print { --before: 1; } color: red; }\n" +
          "/* purgecss ignore */\n.unused { @media print { --kept: 1; } }\n" +
          ".used { @media print { --after: 1; } color: blue; }",
      ),
    ).toBe(
      ".used { color: red; }\n.unused { @media print { --kept: 1; } }\n.used { color: blue; }",
    );
  });

  it("still removes the unused selectors nested in an ignored rule", async () => {
    expect(
      await purge(
        "/* purgecss ignore */\n.unused { color: red; .other { --removed: 1; } }",
      ),
    ).toBe(".unused { color: red }");
  });
});

describe("ignore current comment in a nested rule", () => {
  const COMMENT = "/* purgecss ignore current */ ";
  const purge = async (
    css: string,
  ): Promise<{ css: string; rejected?: string[] }> => {
    const [result] = await new PurgeCSS().purge({
      content: [{ raw: '<div class="used"></div>', extension: "html" }],
      css: [{ raw: css }],
      variables: true,
      rejected: true,
    });
    return { css: result.css, rejected: result.rejected };
  };

  it.each([
    `.used { .kept { ${COMMENT}color: red; } }`,
    `.around { .kept { ${COMMENT}color: red; } }`,
    `.around { .between { .kept { ${COMMENT}color: red; } } }`,
    `.around { @media print { .kept { ${COMMENT}color: red; } } }`,
    `.around { .kept { ${COMMENT}--kept: 1; } }`,
    `.around { .kept { ${COMMENT}@media print { --kept: 1; } } }`,
    `.around { .kept-1 { ${COMMENT}color: red; } .kept-2 { ${COMMENT}color: red; } }`,
    `@media print { .around { .kept { ${COMMENT}color: red; } } }`,
    `.around { --kept-1: 1; @media print { --kept-2: 1; .kept { ${COMMENT}color: red; } } }`,
    `.around { @keyframes spin { to { ${COMMENT}--kept: 1; } } }`,
  ])("keeps the rule and the ones around it: %s", async (css) => {
    expect(await purge(css)).toEqual({
      css: css.replaceAll(COMMENT, ""),
      rejected: [],
    });
  });

  it("applies to the rule around the at-rule it is written in", async () => {
    expect(
      (await purge(`.kept { @media print { ${COMMENT}--kept: 1; } }`)).css,
    ).toBe(".kept { @media print { --kept: 1; } }");
  });

  it("still removes the other unused nested rules", async () => {
    expect(
      await purge(
        `.around { .unused-1 { color: red; } .kept { ${COMMENT}color: red; .unused-2 { color: red; } } }\n` +
          ".used { .kept { color: red; } color: red; }",
      ),
    ).toEqual({
      css: ".around { .kept { color: red } }\n.used { color: red; }",
      rejected: [".unused-1", ".unused-2", ".kept"],
    });
  });

  it("still removes the unused variables of the at-rules next to the rule", async () => {
    expect(
      (
        await purge(
          `.around { @media print { --unused: 1; } .kept { ${COMMENT}--kept: 1; } }`,
        )
      ).css,
    ).toBe(".around { .kept { --kept: 1; } }");
  });
});
