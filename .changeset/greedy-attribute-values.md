---
"purgecss": patch
---

The greedy safelist now also matches the value of attribute selectors, so `[class*="c-card--ghost"]` is kept with `greedy: [/^c-card/]`.
