---
"purgecss": patch
---

Keep the `@keyframes` rules whose name is written as a string with the `keyframes` option. `@keyframes "spin"` used by `animation: spin`, and `@keyframes spin` used by `animation-name: "spin"`, were removed, as was `@keyframes "spin"` safelisted with `spin`. A keyframes name is now compared without its quotes.
