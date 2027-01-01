---
"purgecss": patch
---

Find the `css` files whose path has backslashes on Windows, such as the ones returned by `path.join` and `path.resolve`, or characters used by globs, such as `(app)/style.css`. They were read as globs that match nothing, so the result was empty. Like in the `content` option, an existing path is no longer read as a glob. PurgeCSS now also warns with `No files found from the passed PurgeCSS option 'css'.` when no file matches the paths and globs of the `css` option, as it does for `content`.
