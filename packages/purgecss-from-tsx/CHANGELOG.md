# @fullhuman/purgecss-from-tsx

## 9.2.0

### Patch Changes

- 32a9016: Keep the attribute selectors and the classes of the `class` attribute. Only the element names and the values of `className` and `id` were extracted, so PurgeCSS removed every attribute selector, e.g. `[data-state="open"]`, `input[type="checkbox"]`, `a[target="_blank"]` or `[class^="icon-"]`, and the classes of `<div class="card">` (Preact, Solid). The names of the attributes and their string and number values are now extracted, the name also as it is in the HTML: in lower case (`tabIndex`), with dashes (`strokeWidth`), `class` for `className` and `for` for `htmlFor`. An expression, e.g. `aria-expanded={isOpen}`, also gives `true` and `false`. The classes of `class` and `classList` (Solid) are extracted like the ones of `className`. Each selector is returned once.
- 34ea798: Parse the JSX files that have `import` or `export` statements with the default options. `purgeFromJsx()` parsed the code as a script, so a file with `import React from "react"` threw `'import' and 'export' may appear only with 'sourceType: module'` and PurgeCSS failed. The code is now parsed as a script that can have the syntax of ES modules (`import`, `export`, `import.meta` and top-level `await`), so both ES modules and scripts are parsed. The same goes for `purgeFromTsx()` when the `module` option of TypeScript keeps the ES modules, e.g. `ESNext`. Options passed to the extractor still replace the defaults.
- Updated dependencies [32a9016]
- Updated dependencies [34ea798]
  - @fullhuman/purgecss-from-jsx@9.2.0

## 9.1.0

### Patch Changes

- @fullhuman/purgecss-from-jsx@9.1.0

## 9.0.0

### Major Changes

- 145e717: Require Node.js 22.12 or later. Every package now declares `"engines": { "node": ">=22.12.0" }`, the version the `purgecss` command line already requires since the update to commander 15.

### Patch Changes

- 2a2a13b: Find more of the class names used in TSX, through the updated JSX extractor, so that their CSS is no longer removed. Class names on several lines (`className="flex\n  items-center"`) or separated by tabs are now split correctly, every string of a `className` or `id` expression is extracted (both `"on"` and `"off"` in `className={active ? "on" : "off"}`, not only the last one), along with the static parts of template literals. JSX elements inside the value of another attribute, such as `icon={<Icon className="icon-star" />}` or a render prop, are no longer skipped.
- 5aa284a: Extract the keys of the object literals in a `className` or `id` expression, through the updated JSX extractor, so that the CSS of class names toggled with the object syntax of `clsx` or `classnames`, such as `active` in `className={clsx({ active: isActive })}`, is no longer removed.
- Updated dependencies [e8d1ffc]
- Updated dependencies [5aa284a]
- Updated dependencies [145e717]
  - @fullhuman/purgecss-from-jsx@9.0.0
