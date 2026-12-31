---
"purgecss": patch
---

Match the patterns of `safelist.greedy` against the value of attribute selectors, and against each word of the value. With `greedy: [/^c-card/]`, `[class*="c-card--ghost"]` and `[class*=" c-card"]` were removed, as only the name of the attribute (`class`) was tested.
