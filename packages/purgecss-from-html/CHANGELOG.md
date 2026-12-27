# purgecss-from-html

## 9.2.0

### Minor Changes

- a5f31cc: Rework static HTML extraction to retain selectors from documents, fragments, parser-discarded source tags, script/style elements, nested templates, SVG, MathML, and both noscript interpretations. Extract embedded HTML from HTML-namespace iframe srcdoc attributes and scripts with a text/html or text/x-template MIME essence.

  The default export and result shape are unchanged. Returned arrays now contain unique values in deterministic first-discovery order: each parsing pass collects source tokens before additional parsed-tree values, and embedded documents follow in discovery order. IDs and attribute values are complete decoded strings; only classes are split on HTML ASCII whitespace. Standalone consumers relying on duplicate entries, word-split attribute values or IDs, or the previous order must update their handling. These corrections can also remove CSS rules that were previously retained by partial-value matches.

  Use the native parse5 tree to preserve namespaced attributes, and pin parse5 to 8.1.1 for the isolated internal parser hook. parse5 8.1.1 fixes a crash on content with two consecutive lone low surrogates, and parse times that grew quadratically with deep nesting or many formatting tags. Runtime-generated selectors and core selector-matching limitations still require the existing PurgeCSS configuration mechanisms.

### Patch Changes

- 5b8a29b: Keep attribute selectors that match a value of several words, e.g. `[title="hello world"]`, `[title^="hello wo"]` or `[class="card active"]`. Only the words of a value were extracted, never the value itself, so PurgeCSS removed these rules although the HTML has `title="hello world"`.
- 5b8a29b: Split class lists on any HTML whitespace, not only spaces. A class next to a new line or a tab, e.g. in a class list written over several lines, was extracted with that new line or tab, so PurgeCSS removed its rules.

## 9.1.0

No changes in this release.

## 9.0.0

### Major Changes

- 145e717: Require Node.js 22.12 or later. Every package now declares `"engines": { "node": ">=22.12.0" }`, the version the `purgecss` command line already requires since the update to commander 15.
