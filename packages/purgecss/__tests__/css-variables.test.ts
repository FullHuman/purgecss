import { PurgeCSS } from "./../src/index";
import { ROOT_TEST_EXAMPLES } from "./utils";

describe.each([
  {
    content: [`${ROOT_TEST_EXAMPLES}css-variables/variables.html`],
    css: [`${ROOT_TEST_EXAMPLES}css-variables/variables.css`],
    variables: true,
  },
  {
    content: [`${ROOT_TEST_EXAMPLES}css-variables/variables-with-spaces.html`],
    css: [`${ROOT_TEST_EXAMPLES}css-variables/variables-with-spaces.css`],
    variables: true,
  },
])("purge unused css variables", (options) => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultPurge = await new PurgeCSS().purge(options);
    purgedCSS = resultPurge[0].css;
  });
  it("keeps '--primary-color'", () => {
    expect(purgedCSS).toContain("--primary-color:");
  });
  it("keeps '--accent-color', '--used-color'", () => {
    expect(purgedCSS).toContain("--accent-color:");
    expect(purgedCSS).toContain("--used-color:");
  });
  it("removes '--tertiary-color', '--unused-color' and '--button-color'", () => {
    expect(purgedCSS).not.toContain("--tertiary-color");
    expect(purgedCSS).not.toContain("--unused-color");
    expect(purgedCSS).not.toContain("--button-color");
  });
  it("keeps '--color-first:', '--wrong-order'", () => {
    expect(purgedCSS).toContain("--color-first:");
    expect(purgedCSS).toContain("--wrong-order:");
  });
  it("keeps '--outline-color'", () => {
    expect(purgedCSS).toContain("--outline-color:");
  });
});

describe("purge CSS variables used in keyframes correctly", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}css-variables/keyframes.html`],
      css: [`${ROOT_TEST_EXAMPLES}css-variables/keyframes.css`],
      variables: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps `--used-color`", () => {
    expect(purgedCSS.includes("--used-color:")).toBe(true);
    expect(purgedCSS.includes("var(--used-color)")).toBe(true);
  });

  it("removes `--unused-color`", () => {
    expect(purgedCSS.includes("--unused-color")).toBe(false);
  });
});

describe("purge CSS variables declared in keyframes", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        `${ROOT_TEST_EXAMPLES}css-variables/keyframes-custom-properties.html`,
      ],
      css: [
        `${ROOT_TEST_EXAMPLES}css-variables/keyframes-custom-properties.css`,
      ],
      variables: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps `--angle` animated inside keyframes", () => {
    expect(purgedCSS).toContain("--angle: 360deg");
  });

  it("removes `--unused-angle`", () => {
    expect(purgedCSS).not.toContain("--unused-angle");
  });
});

describe("rules left empty by removed CSS variables", () => {
  async function purge(css: string): Promise<string> {
    const [result] = await new PurgeCSS().purge({
      content: [{ raw: '<div class="used"></div>', extension: "html" }],
      css: [{ raw: css }],
      variables: true,
    });
    return result.css;
  }

  it("removes a rule left empty", async () => {
    expect(
      await purge(
        ":root { --unused: red; }\n.used { color: var(--used, blue); }",
      ),
    ).toBe(".used { color: var(--used, blue); }");
  });

  it("removes a rule left with only a comment", async () => {
    expect(
      await purge(":root {\n  /* colors */\n  --unused: red;\n}\n.used { }"),
    ).toBe(".used { }");
  });

  it("keeps a rule with declarations left", async () => {
    expect(
      await purge(":root { --unused: red; color: blue; }\n.used { }"),
    ).toBe(":root { color: blue; }\n.used { }");
  });

  it("keeps a rule with used variables left", async () => {
    expect(
      await purge(
        ":root { --used: red; --unused: red; }\n.used { color: var(--used); }",
      ),
    ).toBe(":root { --used: red; }\n.used { color: var(--used); }");
  });

  it("removes the at-rules left empty", async () => {
    expect(
      await purge(
        "@media print { @supports (color: red) { :root { --unused: red; } } }\n" +
          "@media screen { .used { --unused: red; } }\n" +
          ".used { }",
      ),
    ).toBe(".used { }");
  });

  it("removes the nested rules left empty", async () => {
    expect(
      await purge(
        ".used { .used { --unused: red; } }\n" +
          ".used { @media print { --unused: red; } }\n" +
          ".used { color: red; .used { --unused: red; } }",
      ),
    ).toBe(".used { color: red }");
  });

  it("keeps a named layer left empty", async () => {
    expect(await purge("@layer base { :root { --unused: red; } }")).toBe(
      "@layer base { }",
    );
  });

  it("keeps the empty rules that had no variable removed", async () => {
    expect(await purge(".used { }\n:root { --unused: red; }")).toBe(
      ".used { }",
    );
  });

  it("keeps the keyframes left empty", async () => {
    expect(
      await purge(
        "@keyframes spin { from { --unused: 0; } to { --unused: 1; } }\n" +
          ".used { animation: spin 1s; }",
      ),
    ).toBe(
      "@keyframes spin { from { } to { } }\n.used { animation: spin 1s; }",
    );
  });

  it("keeps the keyframes left empty of an at-rule written in another case", async () => {
    expect(
      await purge(
        "@KEYFRAMES spin { from { --unused: 0; } }\n.used { animation: spin 1s; }",
      ),
    ).toBe("@KEYFRAMES spin { from { } }\n.used { animation: spin 1s; }");
  });

  it("keeps the rules left empty when a rule composes others", async () => {
    expect(
      await purge(
        ".used { --unused: red; }\n.used { composes: used; color: red; }",
      ),
    ).toBe(".used { }\n.used { composes: used; color: red; }");
  });

  it("keeps the rules left empty of the CSS modules files", async () => {
    const [result] = await new PurgeCSS().purge({
      content: [{ raw: '<div class="used"></div>', extension: "html" }],
      css: [{ raw: ".used { --unused: red; }", name: "card.module.css" }],
      variables: true,
    });
    expect(result.css).toBe(".used { }");
  });

  it("keeps the rules whose variables are kept by an ignore comment", async () => {
    expect(
      await purge(
        ":root {\n  /* purgecss ignore current */\n  --unused: red;\n}\n" +
          "/* purgecss ignore */\n:root { --unused: red; }",
      ),
    ).toBe(":root {\n  --unused: red;\n}\n:root { --unused: red; }");
  });

  it("removes the rules left empty by removed @property rules and variables", async () => {
    expect(
      await purge(
        '@supports (color: red) { @property --unused { syntax: "<color>"; inherits: false; initial-value: red; } :root { --unused: red; } }\n' +
          ".used { }",
      ),
    ).toBe(".used { }");
  });
});

describe("VariablesStructure", () => {
  it("marks the variables used through other variables, without dependencies between declarations", async () => {
    const purgeCSS = new PurgeCSS();
    await purgeCSS.purge({
      content: [{ raw: '<div class="a"></div>', extension: "html" }],
      css: [{ raw: ".a { --a: 1px; --b: var(--a); color: var(--b); }" }],
      variables: true,
    });
    const { nodes } = purgeCSS.variablesStructure;
    const [a] = nodes.get("--a") ?? [];
    const [b] = nodes.get("--b") ?? [];
    expect(a.isUsed).toBe(true);
    expect(b.isUsed).toBe(true);

    // deprecated, it no longer records anything
    purgeCSS.variablesStructure.addVariableUsage(
      b.value,
      b.value.value.matchAll(/var\((.+?)\)/g),
    );
    expect(b.nodes).toEqual([]);
  });
});

describe("keep CSS variables used by var() written in another case", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [{ raw: '<div class="a"></div>', extension: "html" }],
      css: [
        {
          raw: `
            :root {
              --brand: red;
              --accent: VAR(--base);
              --base: blue;
              --Brand: green;
              --unused: black;
            }
            .a { color: VAR(--brand); background: Var(--accent, white); }
          `,
        },
      ],
      variables: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps the variables used by VAR() and Var()", () => {
    expect(purgedCSS).toContain("--brand: red");
    expect(purgedCSS).toContain("--accent: VAR(--base)");
  });

  it("keeps the variable used by another variable with VAR()", () => {
    expect(purgedCSS).toContain("--base: blue");
  });

  it("removes the variable whose name only differs by its case", () => {
    expect(purgedCSS).not.toContain("--Brand");
  });

  it("removes the unused variable", () => {
    expect(purgedCSS).not.toContain("--unused");
  });
});

describe("keep CSS variables used by style queries", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [{ raw: '<div class="a b"></div>', extension: "html" }],
      css: [
        {
          raw: `
            @property --theme {
              syntax: "*";
              inherits: true;
              initial-value: light;
            }
            :root {
              --theme: dark;
              --size: large;
              --rounded: yes;
              --accent: blue;
              --brand: blue;
              --scheme: dark;
              --contrast: more;
              --unused: black;
            }
            .b { --fg: if(style(--contrast: more): black; else: gray); }
            @container style(--theme: dark) { .a { color: white; } }
            @container card STYLE((--size: large) and (--rounded)) {
              .a { padding: 2rem; }
            }
            @container style(--accent: var(--brand)) { .a { color: blue; } }
            .a { color: if(style(--scheme: dark): white; else: black); }
            .b { background: var(--fg); }
          `,
        },
      ],
      variables: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  // the declarations end with a semicolon, unlike the queries of the same
  // variables, e.g. `style(--theme: dark)`
  it("keeps the variables of the style queries of @container", () => {
    expect(purgedCSS).toContain("--theme: dark;");
    expect(purgedCSS).toContain("--size: large;");
    expect(purgedCSS).toContain("--rounded: yes;");
  });

  it("keeps the @property of a variable used by a style query", () => {
    expect(purgedCSS).toContain("@property --theme");
  });

  it("keeps the variables used by var() in a style query", () => {
    expect(purgedCSS).toContain("--accent: blue;");
    expect(purgedCSS).toContain("--brand: blue;");
  });

  it("keeps the variables of the style queries of if()", () => {
    expect(purgedCSS).toContain("--scheme: dark;");
  });

  it("keeps the variables of if() in a used variable", () => {
    expect(purgedCSS).toContain("--fg: if(style(--contrast: more)");
    expect(purgedCSS).toContain("--contrast: more;");
  });

  it("removes the unused variable", () => {
    expect(purgedCSS).not.toContain("--unused");
  });

  it("removes the variables of the style queries removed with their rules", async () => {
    const [result] = await new PurgeCSS().purge({
      content: [{ raw: '<div class="a"></div>', extension: "html" }],
      css: [
        {
          raw: `
            :root {
              --emptied: 1;
              --nested: 1;
              --in-variable: 1;
              --in-removed-rule: 1;
            }
            @container style(--emptied: 1) { .unused { color: red; } }
            .unused { @container style(--nested: 1) { color: red; } }
            :root { --unused: if(style(--in-variable: 1): red); }
            .unused { color: if(style(--in-removed-rule: 1): red); }
            .a { color: red; }
          `,
        },
      ],
      variables: true,
    });
    expect(result.css).not.toContain("--emptied");
    expect(result.css).not.toContain("--nested");
    expect(result.css).not.toContain("--in-variable");
    expect(result.css).not.toContain("--in-removed-rule");
    expect(result.css).not.toContain("@container");
  });

  it("keeps the variables of a style query in an ignored range", async () => {
    const [result] = await new PurgeCSS().purge({
      content: [{ raw: '<div class="a"></div>', extension: "html" }],
      css: [
        {
          raw: `
            :root { --theme: dark; }
            /* purgecss start ignore */
            @container style(--theme: dark) { .unused { color: red; } }
            /* purgecss end ignore */
          `,
        },
      ],
      variables: true,
    });
    expect(result.css).toContain("--theme: dark;");
    expect(result.css).toContain("@container style(--theme: dark)");
  });

  it("keeps the variables of a style query in another css file", async () => {
    const [variables] = await new PurgeCSS().purge({
      content: [{ raw: '<div class="a"></div>', extension: "html" }],
      css: [
        { raw: ":root { --theme: dark; --unused: black; }" },
        { raw: "@container style(--theme: dark) { .a { color: red; } }" },
      ],
      variables: true,
    });
    expect(variables.css).toContain("--theme: dark;");
    expect(variables.css).not.toContain("--unused");
  });
});
