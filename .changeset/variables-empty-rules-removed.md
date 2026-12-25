---
"purgecss": patch
---

Remove the rules left empty by the removal of unused CSS variables when `variables` is enabled, along with the at-rules left empty around them. A rule whose variables were all unused, such as `:root { --unused: red; }`, used to stay in the output as an empty block, `:root { }`, also inside `@media`, `@supports` and nested rules. The keyframes left empty, e.g. `from { }`, the named cascade layers left empty, and the rules left empty in CSS modules (`*.module.*` files, or css with `composes`), whose class names are exported, are kept.
