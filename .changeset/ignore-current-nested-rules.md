---
"purgecss": patch
---

Apply the `purgecss ignore current` comment to the nested rule it is written in. It was applied to the outermost rule instead: in `.a { .b { /* purgecss ignore current */ color: red; } }`, `.b` was removed when unused. The rules around it are kept too.
