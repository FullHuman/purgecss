---
"purgecss": patch
---

Keep the `@font-face` and `@keyframes` rules named in the fallback of a variable with the `fontFace` and `keyframes` options. A font face or keyframes named last in a `var()` fallback, e.g. `font-family: var(--font, Brand)` or `animation-name: var(--animation, spin)`, was removed, as the closing parenthesis was read as part of its name.
