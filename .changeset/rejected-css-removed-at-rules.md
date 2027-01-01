---
"purgecss": patch
---

Add the `@font-face` and `@keyframes` rules and the CSS variables removed by the `fontFace`, `keyframes` and `variables` options to `rejectedCss`. With `.modal { animation: fade 1s; }` rejected, `rejectedCss` contained the rule but not the `@keyframes fade` it uses, which was in neither output, and the same went for the font faces, the variables and their `@property` rules. They are now added to the rejected CSS of their file, in copies of the at-rules and rules they were in, such as `@media` or the `:root` rule of the variables, in the order of the CSS.
