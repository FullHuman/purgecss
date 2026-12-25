---
"@fullhuman/postcss-purgecss": patch
"rollup-plugin-purgecss": patch
---

Emit separate `.d.mts` and `.d.cts` declaration files and add conditional `exports` maps to `@fullhuman/postcss-purgecss` and `rollup-plugin-purgecss` so default imports and type imports match both their ESM and CommonJS builds under TypeScript `nodenext`, `bundler`, and `commonjs` modes.
