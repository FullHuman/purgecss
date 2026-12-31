import { PurgeCSS } from "./../src/index";

import { ROOT_TEST_EXAMPLES, findInCSS, notFindInCSS } from "./utils";

describe("safelist string", () => {
  let purgedCSS = "";
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}safelist/safelist.html`],
      css: [`${ROOT_TEST_EXAMPLES}safelist/safelist.css`],
      safelist: ["random", "h1", "yep", "button"],
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("finds safelisted selectors", () => {
    findInCSS(expect, [".random", "h1", "#yep", "button"], purgedCSS);
  });
});

describe("safelist regular expression", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}safelist/safelist.html`],
      css: [`${ROOT_TEST_EXAMPLES}safelist/safelist.css`],
      safelist: [/nav-/, /data-v-.*/],
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("finds safelisted selectors", () => {
    findInCSS(expect, [".nav-blue", ".nav-red", "[data-v-test]"], purgedCSS);
  });
});

describe("safelist option: standard", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}safelist/safelist.html`],
      css: [`${ROOT_TEST_EXAMPLES}safelist/safelist.css`],
      safelist: {
        standard: ["random", "h1", "yep", "button", /nav-/, /data-v-.*/],
      },
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("finds safelisted selectors", () => {
    findInCSS(
      expect,
      [
        ".random",
        "h1",
        "#yep",
        "button",
        ".nav-blue",
        ".nav-red",
        "[data-v-test]",
      ],
      purgedCSS,
    );
  });
});

describe("safelist option: deep", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        `${ROOT_TEST_EXAMPLES}safelist/safelist_patterns_children.html`,
      ],
      css: [`${ROOT_TEST_EXAMPLES}safelist/safelist_patterns_children.css`],
      safelist: {
        deep: [/^card$/],
      },
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("finds safelisted selectors", () => {
    findInCSS(
      expect,
      [".card", ".card .content", ".btn", ".card .btn .yellow"],
      purgedCSS,
    );
  });

  it("excludes selectors not safelisted", () => {
    notFindInCSS(expect, [".title", ".btn .red", ".btn__green"], purgedCSS);
  });
});

describe("safelist option: greedy", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}safelist/safelist_patterns_greedy.html`],
      css: [`${ROOT_TEST_EXAMPLES}safelist/safelist_patterns_greedy.css`],
      safelist: {
        greedy: [/data-v-.*/],
      },
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("finds safelisted selectors", () => {
    findInCSS(
      expect,
      [
        ".card",
        ".card[data-v-test]",
        ".card[data-v-test].card--large",
        ".card[data-v-test] .card-content",
      ],
      purgedCSS,
    );
  });

  it("excludes selectors not safelisted", () => {
    notFindInCSS(
      expect,
      [".card.card--large", ".card .card-content"],
      purgedCSS,
    );
  });
});

describe("safelist option: keyframes", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}safelist/safelist_keyframes.html`],
      css: [`${ROOT_TEST_EXAMPLES}safelist/safelist_keyframes.css`],
      safelist: {
        keyframes: [/^scale/, "spin"],
      },
      keyframes: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("finds safelisted keyframes", () => {
    findInCSS(
      expect,
      ["@keyframes scale", "@keyframes scale-down", "@keyframes spin"],
      purgedCSS,
    );
  });

  it("excludes non-safelisted keyframes", () => {
    notFindInCSS(expect, ["flash"], purgedCSS);
  });
});

describe("safelist option: variables", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}safelist/safelist_css_variables.html`],
      css: [`${ROOT_TEST_EXAMPLES}safelist/safelist_css_variables.css`],
      safelist: {
        variables: [/^--b/, "--unused-color"],
      },
      variables: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("finds safelisted css variables", () => {
    findInCSS(expect, ["--unused-color", "--button-color"], purgedCSS);
  });

  it("finds the css variables used by safelisted css variables", () => {
    findInCSS(expect, ["--tertiary-color:"], purgedCSS);
  });

  it("excludes non-safelisted css variables", () => {
    notFindInCSS(expect, ["--quaternary-color"], purgedCSS);
  });
});

describe("safelist option: variables used by safelisted variables", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [{ raw: '<div class="used"></div>', extension: "html" }],
      css: [
        {
          raw: `@property --brand { syntax: "<color>"; inherits: true; initial-value: red; }
@property --unused { syntax: "<length>"; inherits: false; initial-value: 0px; }
:root { --theme: var(--accent); --accent: var(--brand); --brand: red; --gap: calc(var(--spacing) * 2); --spacing: 4px; --unused: 1px; }`,
        },
      ],
      variables: true,
      safelist: { variables: ["--theme", /^--gap$/] },
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps the variables used by safelisted variables, through other variables", () => {
    findInCSS(
      expect,
      ["--theme:", "--accent:", "--brand:", "--gap:", "--spacing:"],
      purgedCSS,
    );
  });

  it("keeps the @property rules of the variables used by safelisted variables", () => {
    findInCSS(expect, ["@property --brand"], purgedCSS);
  });

  it("removes the variables that are neither used nor safelisted", () => {
    notFindInCSS(expect, ["--unused"], purgedCSS);
  });
});

describe("blocklist option", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}safelist/blocklist.html`],
      css: [`${ROOT_TEST_EXAMPLES}safelist/blocklist.css`],
      blocklist: ["h1", "yep", "button", /nav-/],
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("excludes blocklisted selectors", () => {
    notFindInCSS(
      expect,
      ["h1", "yep", "button", "nav-blue", "nav-red"],
      purgedCSS,
    );
  });

  it("includes non-blocklisted selectors", () => {
    findInCSS(expect, ["data-v-test", ".random"], purgedCSS);
  });
});

describe("safelist option: greedy matches attribute values", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [{ raw: '<div class="c-card"></div>', extension: "html" }],
      css: [
        {
          raw: `[class*="c-card--ghost"] { color: red; }
[class*="c-card--ghost"]:not(.c-card--horizontal.has-media) { color: pink; }
[class*=" c-card--space"] { color: green; }
[class="box c-card--word"] .unused { color: green; }
[class*="unused-value"] { color: blue; }
[class*="not-c-card"] { color: blue; }`,
        },
      ],
      safelist: {
        greedy: [/^c-card/],
      },
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps attribute selectors whose value matches the greedy pattern", () => {
    findInCSS(
      expect,
      [
        '[class*="c-card--ghost"] {',
        '[class*="c-card--ghost"]:not(.c-card--horizontal.has-media)',
      ],
      purgedCSS,
    );
  });

  it("keeps attribute selectors with a word of the value matching the greedy pattern", () => {
    findInCSS(
      expect,
      ['[class*=" c-card--space"]', '[class="box c-card--word"] .unused'],
      purgedCSS,
    );
  });

  it("removes attribute selectors whose value does not match", () => {
    notFindInCSS(expect, ["unused-value", "not-c-card"], purgedCSS);
  });
});
