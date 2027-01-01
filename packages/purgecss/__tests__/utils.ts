import * as path from "path";
import type { ExpectStatic } from "vitest";

export const ROOT_TEST_EXAMPLES = "./__tests__/test_examples/";
export const CLI_TEST_FOLDER = path.resolve(
  __dirname,
  "./test_examples/cli/simple/",
);

export function findInCSS(
  expect: ExpectStatic,
  selectors: string[],
  css: string,
): void {
  selectors.forEach((selector) => {
    expect(css.includes(selector)).toBe(true);
  });
}

export function notFindInCSS(
  expect: ExpectStatic,
  selectors: string[],
  css: string,
): void {
  selectors.forEach((selector) => {
    expect(css.includes(selector)).toBe(false);
  });
}
