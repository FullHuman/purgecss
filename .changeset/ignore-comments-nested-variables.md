---
"purgecss": patch
---

Keep the CSS variables declared at any depth in a rule or at-rule safelisted by a `purgecss ignore` or `purgecss ignore current` comment, with the `variables` option. Only the ones directly in the rule were kept: `/* purgecss ignore */ .box { @media (...) { --size: 1px; } }` still lost `--size`.
