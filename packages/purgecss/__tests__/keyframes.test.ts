import { PurgeCSS } from "./../src/index";

import { ROOT_TEST_EXAMPLES } from "./utils";

describe("keyframes", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}keyframes/keyframes.html`],
      css: [`${ROOT_TEST_EXAMPLES}keyframes/keyframes.css`],
      keyframes: true,
    });
    purgedCSS = resultsPurge[0].css;
  });
  it("finds bounce", () => {
    expect(purgedCSS.includes("bounce")).toBe(true);
  });
  it("removes flash", () => {
    expect(purgedCSS.includes("@keyframes flash")).toBe(false);
  });
  it("keeps keyframes from animations with multiple keyframes", () => {
    expect(purgedCSS.includes("@keyframes scale")).toBe(true);
    expect(purgedCSS.includes("@keyframes spin")).toBe(true);
  });
});

describe("purge unused keyframe animations", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}keyframes/index.html`],
      css: [`${ROOT_TEST_EXAMPLES}keyframes/index.css`],
      keyframes: true,
    });
    purgedCSS = resultsPurge[0].css;
  });
  it("removes `@keyframes flashAni`", () => {
    expect(purgedCSS.includes("@keyframes flashAni")).toBe(false);
  });
  it("keeps `@keyframes rotateAni`", () => {
    expect(purgedCSS.includes("@keyframes rotateAni")).toBe(true);
  });
});

describe("do not purge keyframes if option set to false", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [`${ROOT_TEST_EXAMPLES}keyframes/index.html`],
      css: [`${ROOT_TEST_EXAMPLES}keyframes/index.css`],
      keyframes: false,
    });
    purgedCSS = resultsPurge[0].css;
  });
  it("keeps `@keyframes flashAni`", () => {
    expect(purgedCSS.includes("@keyframes flashAni")).toBe(true);
  });
  it("keeps `@keyframes rotateAni`", () => {
    expect(purgedCSS.includes("@keyframes rotateAni")).toBe(true);
  });
});

describe("keep keyframe decimals", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        {
          raw: '<div class="xx"></div>',
          extension: "html",
        },
      ],
      css: [
        {
          raw: `
              @keyframes xxx {
                  0% {opacity: 0;}
                  99.9% {opacity: 1;}
              }
              .xx { animation: xxx 200ms linear both }
              `,
        },
      ],
      keyframes: false,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps `99.9%`", () => {
    expect(purgedCSS.includes("99.9%")).toBe(true);
  });
});

describe("keep webkit keyframe decimals", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        {
          raw: '<div class="xx"></div>',
          extension: "html",
        },
      ],
      css: [
        {
          raw: `
              @-webkit-keyframes xxx {
                  0% {opacity: 0;}
                  99.9% {opacity: 1;}
              }
              .xx { animation: xxx 200ms linear both }
              `,
        },
      ],
      keyframes: false,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps `99.9%`", () => {
    expect(purgedCSS.includes("99.9%")).toBe(true);
  });
});

describe("keep keyframes referenced via CSS variables", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        {
          raw: '<div class="component component--animated"></div>',
          extension: "html",
        },
      ],
      css: [
        {
          raw: `
            .component {
              animation: var(--component-animation);
            }
            .component--animated {
              --component-animation: fadeIn 0.4s;
            }
            @keyframes fadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }
            @keyframes unused {
              from { opacity: 1; }
              to { opacity: 0; }
            }
          `,
        },
      ],
      keyframes: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps `@keyframes fadeIn` referenced via CSS variable", () => {
    expect(purgedCSS.includes("@keyframes fadeIn")).toBe(true);
  });

  it("removes `@keyframes unused`", () => {
    expect(purgedCSS.includes("@keyframes unused")).toBe(false);
  });
});

describe("keyframes names written as strings", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        {
          raw: '<div class="spinner fader pulse"></div>',
          extension: "html",
        },
      ],
      css: [
        {
          raw: `
            @keyframes "spin" { to { transform: rotate(360deg); } }
            @-webkit-keyframes 'fade' { to { opacity: 0; } }
            @keyframes pulse { to { opacity: 0.5; } }
            @keyframes "safelisted" { to { opacity: 0; } }
            @keyframes "safelisted-quoted" { to { opacity: 0; } }
            @keyframes "unused" { to { opacity: 0; } }
            .spinner { animation: spin 1s linear infinite; }
            .fader { -webkit-animation-name: fade; }
            .pulse { animation: 2s "pulse"; }
          `,
        },
      ],
      keyframes: true,
      safelist: {
        keyframes: ["safelisted", '"safelisted-quoted"'],
      },
    });
    purgedCSS = resultsPurge[0].css;
  });

  it('keeps `@keyframes "spin"` used by `animation: spin`', () => {
    expect(purgedCSS.includes('@keyframes "spin"')).toBe(true);
  });

  it("keeps `@-webkit-keyframes 'fade'` used by `-webkit-animation-name: fade`", () => {
    expect(purgedCSS.includes("@-webkit-keyframes 'fade'")).toBe(true);
  });

  it('keeps `@keyframes pulse` used by `animation: 2s "pulse"`', () => {
    expect(purgedCSS.includes("@keyframes pulse")).toBe(true);
  });

  it("keeps the keyframes safelisted without the quotes", () => {
    expect(purgedCSS.includes('@keyframes "safelisted"')).toBe(true);
  });

  it("keeps the keyframes safelisted with the quotes", () => {
    expect(purgedCSS.includes('@keyframes "safelisted-quoted"')).toBe(true);
  });

  it('removes `@keyframes "unused"`', () => {
    expect(purgedCSS.includes('@keyframes "unused"')).toBe(false);
  });
});

describe("keep keyframes used by prefixed animation properties", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        {
          raw: '<div class="spinner pulse"></div>',
          extension: "html",
        },
      ],
      css: [
        {
          raw: `
            @-webkit-keyframes spin { to { -webkit-transform: rotate(360deg); } }
            @-webkit-keyframes pulse { to { opacity: 0.5; } }
            @-webkit-keyframes unused { to { opacity: 0; } }
            .spinner { -webkit-animation: spin 1s linear infinite; }
            .pulse { -webkit-animation-name: pulse; }
          `,
        },
      ],
      keyframes: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps `@-webkit-keyframes spin` used by -webkit-animation", () => {
    expect(purgedCSS.includes("@-webkit-keyframes spin")).toBe(true);
  });

  it("keeps `@-webkit-keyframes pulse` used by -webkit-animation-name", () => {
    expect(purgedCSS.includes("@-webkit-keyframes pulse")).toBe(true);
  });

  it("removes `@-webkit-keyframes unused`", () => {
    expect(purgedCSS.includes("@-webkit-keyframes unused")).toBe(false);
  });
});

describe("keep keyframes used by animation properties written in another case", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        {
          raw: '<div class="spinner pulse fade"></div>',
          extension: "html",
        },
      ],
      css: [
        {
          raw: `
            @keyframes spin { to { transform: rotate(360deg); } }
            @keyframes pulse { to { opacity: 0.5; } }
            @-webkit-keyframes fade { to { opacity: 0; } }
            @keyframes unused { to { opacity: 0; } }
            .spinner { ANIMATION: spin 1s linear infinite; }
            .pulse { Animation-Name: pulse; }
            .fade { -WEBKIT-ANIMATION: fade 1s; }
          `,
        },
      ],
      keyframes: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps `@keyframes spin` used by ANIMATION", () => {
    expect(purgedCSS.includes("@keyframes spin")).toBe(true);
  });

  it("keeps `@keyframes pulse` used by Animation-Name", () => {
    expect(purgedCSS.includes("@keyframes pulse")).toBe(true);
  });

  it("keeps `@-webkit-keyframes fade` used by -WEBKIT-ANIMATION", () => {
    expect(purgedCSS.includes("@-webkit-keyframes fade")).toBe(true);
  });

  it("removes `@keyframes unused`", () => {
    expect(purgedCSS.includes("@keyframes unused")).toBe(false);
  });
});

describe("keyframes at-rules written in another case", () => {
  const css = `
    @KEYFRAMES spin { from { top: 1px; } 50% { top: 2px; } to { top: 0; } }
    @-webkit-KeyFrames spin { from { top: 1px; } to { top: 0; } }
    @KEYFRAMES unused { from { top: 1px; } to { top: 0; } }
    .spinner { animation: spin 1s; }
  `;

  async function purge(keyframes: boolean): Promise<string> {
    const [result] = await new PurgeCSS().purge({
      content: [{ raw: '<div class="spinner"></div>', extension: "html" }],
      css: [{ raw: css }],
      keyframes,
    });
    return result.css;
  }

  it("keeps them, with all their keyframes", async () => {
    expect(await purge(false)).toBe(css);
  });

  it("only removes the unused ones with the keyframes option", async () => {
    const purgedCSS = await purge(true);
    expect(purgedCSS).toContain(
      "@KEYFRAMES spin { from { top: 1px; } 50% { top: 2px; } to { top: 0; } }",
    );
    expect(purgedCSS).toContain("@-webkit-KeyFrames spin");
    expect(purgedCSS).not.toContain("unused");
  });
});

describe("keep keyframes named in the fallback of a variable", () => {
  let purgedCSS: string;
  beforeAll(async () => {
    const resultsPurge = await new PurgeCSS().purge({
      content: [
        {
          raw: '<div class="spinner pulse fader bouncer"></div>',
          extension: "html",
        },
      ],
      css: [
        {
          raw: `
            @keyframes spin { to { transform: rotate(360deg); } }
            @keyframes pulse { to { opacity: 0.5; } }
            @keyframes fade { to { opacity: 0; } }
            @keyframes bounce { to { top: 0; } }
            @keyframes unused { to { opacity: 0; } }
            .spinner { animation-name: var(--spinner-animation, spin); }
            .pulse { animation: var(--pulse-animation,pulse) 1s; }
            .fader { animation: var(--animation, var(--fade-animation, fade)); }
            .bouncer { --bouncer-animation: var(--animation, bounce); }
          `,
        },
      ],
      keyframes: true,
    });
    purgedCSS = resultsPurge[0].css;
  });

  it("keeps `@keyframes spin` used by `animation-name: var(--spinner-animation, spin)`", () => {
    expect(purgedCSS.includes("@keyframes spin")).toBe(true);
  });

  it("keeps `@keyframes pulse` used by `animation: var(--pulse-animation,pulse) 1s`", () => {
    expect(purgedCSS.includes("@keyframes pulse")).toBe(true);
  });

  it("keeps `@keyframes fade` used by the fallback of a nested variable", () => {
    expect(purgedCSS.includes("@keyframes fade")).toBe(true);
  });

  it("keeps `@keyframes bounce` used by the fallback in a custom property", () => {
    expect(purgedCSS.includes("@keyframes bounce")).toBe(true);
  });

  it("removes `@keyframes unused`", () => {
    expect(purgedCSS.includes("@keyframes unused")).toBe(false);
  });
});
