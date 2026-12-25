---
"purgecss": patch
---

Write the CSS files in a parent folder inside the CLI `--output` folder with `--preserve-paths`. The `../` at the start of a `--css` path was kept, so `purgecss --css ../shared/theme.css --content index.html --output build --preserve-paths` wrote `shared/theme.css` next to `build/`, and with `--output ../build` it overwrote `../shared/theme.css` itself with the purged CSS. The leading `../` segments, and the root of an absolute path, are now left out of the path in the output folder: the file is written to `build/shared/theme.css`.
