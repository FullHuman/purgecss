---
"purgecss": patch
---

Keep the CSS variables named in style queries when `variables` is enabled. A container style query such as `@container style(--theme: dark)`, or the style query of `if()`, e.g. `color: if(style(--theme: dark): white; else: black)`, names the custom properties it reads without `var()`: they were removed along with their `@property` rules, so the query no longer matched. The variables of a style query removed along with its rules are still removed.
