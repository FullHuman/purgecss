---
"@fullhuman/purgecss-from-jsx": patch
"@fullhuman/purgecss-from-tsx": patch
---

Keep the attribute selectors and the classes of the `class` attribute. Only the element names and the values of `className` and `id` were extracted, so PurgeCSS removed every attribute selector, e.g. `[data-state="open"]`, `input[type="checkbox"]`, `a[target="_blank"]` or `[class^="icon-"]`, and the classes of `<div class="card">` (Preact, Solid). The names of the attributes and their string and number values are now extracted, the name also as it is in the HTML: in lower case (`tabIndex`), with dashes (`strokeWidth`), `class` for `className` and `for` for `htmlFor`. An expression, e.g. `aria-expanded={isOpen}`, also gives `true` and `false`. The classes of `class` and `classList` (Solid) are extracted like the ones of `className`. Each selector is returned once.
