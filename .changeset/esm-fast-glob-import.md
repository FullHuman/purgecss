---
"purgecss": patch
---

Resolve the `css` paths and the `content` globs with the ES module build. Run as an ES module, e.g. imported directly by Node, `lib/purgecss.esm.js` (the `module` field) failed with `TypeError: glob.sync is not a function`, as it imported fast-glob, a CommonJS module, as a namespace instead of its default export.
