---
"purgecss": patch
---

Keep the `@font-face` and `@keyframes` rules and the CSS variables used by property names or `var()` written in another case, as browsers read them in any case. With the `fontFace`, `keyframes` and `variables` options, the font face used by `FONT-FAMILY: Brand`, the keyframes used by `ANIMATION: spin 1s`, and the variable used by `color: VAR(--brand)` were removed. `@KEYFRAMES` rules, which were always removed, are now handled like `@keyframes`. Custom property names (`--brand`) and keyframes names are still matched case-sensitively.
