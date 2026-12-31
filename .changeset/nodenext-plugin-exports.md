---
"@fullhuman/postcss-purgecss": patch
"rollup-plugin-purgecss": patch
"gulp-purgecss": patch
"purgecss-from-html": patch
"@fullhuman/purgecss-from-jsx": patch
"@fullhuman/purgecss-from-tsx": patch
---

Fix the types of the default import with `"module": "nodenext"` and `"node16"`, which failed with `TS2349: This expression is not callable`, and of `import purgecss = require("...")`. The declarations now use `export =`, as the CommonJS builds do. Without `esModuleInterop`, use `import purgecss = require("...")` with CommonJS, or turn on `allowSyntheticDefaultImports` with ES modules. To re-export the types, name them instead of using `export *`. The type of the `acornOptions` of `@fullhuman/purgecss-from-tsx` no longer relies on a default export that acorn does not have.
