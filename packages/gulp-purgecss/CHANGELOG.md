# gulp-purgecss

## 9.2.0

### Patch Changes

- 58d8735: Warn when no file matches the `content` option with buffered files (gulp's default), as with streamed files and the other PurgeCSS integrations. The plugin resolved the globs itself and passed PurgeCSS an empty list, so a wrong path silently removed every selector without the `No files found from the passed PurgeCSS option 'content'.` warning. The `content` globs and `skippedContentGlobs` are now resolved by PurgeCSS in both modes.
- bfb774e: Fix stream mode with gulp 5 (`gulp.src(glob, { buffer: false })`). The purged CSS was written, but its stream never ended, so `gulp.dest` never finished and gulp reported "The following tasks did not complete". The plugin piped the contents it had already read into the purged stream, and the streamx streams of gulp 5 do not end the destination when they are piped after they have ended.
- Updated dependencies [bb27dc5]
- Updated dependencies [c36a02a]
- Updated dependencies [72b1697]
- Updated dependencies [0b2df23]
- Updated dependencies [346672b]
- Updated dependencies [346672b]
- Updated dependencies [9468914]
- Updated dependencies [14e2102]
- Updated dependencies [9fa1fbd]
- Updated dependencies [79351fa]
- Updated dependencies [84da309]
- Updated dependencies [fa1fa37]
- Updated dependencies [2cbb236]
- Updated dependencies [da151b7]
- Updated dependencies [ee99627]
- Updated dependencies [eefd746]
  - purgecss@9.2.0

## 9.1.0

### Patch Changes

- Updated dependencies [e0f3dd4]
  - purgecss@9.1.0

## 9.0.0

### Major Changes

- 0497a89: Update through2 to v5. through2 is now an ES module, so the CommonJS build of `gulp-purgecss` requires a Node.js version that supports `require()` of ES modules (20.19, 22.12 or later). A file that fails to purge now ends the stream with a `gulp-purgecss` plugin error, instead of emitting the error and leaving the stream waiting for the file.
- 145e717: Require Node.js 22.12 or later. Every package now declares `"engines": { "node": ">=22.12.0" }`, the version the `purgecss` command line already requires since the update to commander 15.

### Patch Changes

- 35d9802: Fix gulp-sourcemaps support. When a file had a source map, the plugin emitted a `Cannot read properties of undefined (reading 'hasOwnProperty')` error because PurgeCSS generated an inline source map. The plugin now generates a separate source map for the purged CSS and chains it with the source map of the file.
- Updated dependencies [3c14e5f]
- Updated dependencies [75c7e49]
- Updated dependencies [414eafc]
- Updated dependencies [86bfcb7]
- Updated dependencies [04bd732]
- Updated dependencies [51673cf]
- Updated dependencies [ae265ec]
- Updated dependencies [f81eae3]
- Updated dependencies [59d91c3]
- Updated dependencies [ca58bf0]
- Updated dependencies [bc4cf02]
- Updated dependencies [32444a1]
- Updated dependencies [b7c74dc]
- Updated dependencies [cdb1e10]
- Updated dependencies [25c4bea]
- Updated dependencies [2b3fd7b]
- Updated dependencies [9cbf249]
- Updated dependencies [145e717]
- Updated dependencies [8426d2c]
- Updated dependencies [3015636]
- Updated dependencies [e224150]
- Updated dependencies [4a5d71d]
  - purgecss@9.0.0
